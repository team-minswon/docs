- 날짜: 2026-07-17 (근거: heymoa-server 커밋 `9dcff38`, ElevenLabs 교체와 같은 커밋)
- 상태: 유효
- 영역: contract · server · web
- 관련 이슈: (번호 이전 시기 — 커밋 9dcff38, 이슈 번호 없음)

## 요약

브라우저↔서버 실시간 전사 구간을 raw WebSocket 핸들러에서 **STOMP 1.2 over WebSocket**(Spring simple
broker)으로 바꾼다. 나흘 전 전사 MVP 설계가 「세션당 브라우저 WebSocket은 하나뿐이며 STOMP, SockJS,
Socket.IO, broker, viewer broadcast를 추가하지 않는다」로 명시적으로 금지했던 것을 뒤집었다.

## 맥락

원안은 `TranscriptionWebSocketHandler` 하나가 프레임을 직접 받아 메시지 타입(`TranscriptionClientMessageType`)을
손으로 분기하는 구조였다. 라우팅도 구독도 우리가 짠 코드였고, 브로커를 붙이지 않는다는 규칙이 설계에
못박혀 있었다.

**뒤집은 이유는 커밋에 없다.** 메시지는 한 줄이고 설계 문서도 이슈도 붙지 않았다. 확인되는 것은 이
커밋이 전송 계층을 바꾸면서 `asyncapi.yml` 171줄을 함께 고쳤다는 것, 그리고 그 뒤에 붙은 것들이 전부
브로커를 전제한다는 것뿐이다 — 노트 토픽 팬아웃, 구독 인터셉터, 사용자 목적지. raw 핸들러였다면 구독자
관리·팬아웃·순서 보장을 전부 직접 짜야 했을 자리다. 다만 **그것이 이 시점의 동기였는지는 미확인이다**
(노트 토픽은 12일 뒤인 2026-07-29에 들어왔다).

## 결정

전사 구간의 전송을 STOMP로 한다. endpoint는 `/ws/transcriptions` 하나이고 SockJS fallback은 두지 않는다.

- **broker는 Spring simple broker다.** `/queue`·`/topic`을 켜고 application prefix `/app`,
  user destination prefix `/user`. 외부 브로커(Redis·RabbitMQ relay)는 붙이지 않는다 —
  「전사는 단일 서버를 전제한다」와 같은 전제 위에 선다.
- 순서를 프로토콜이 지키게 한다. `setPreservePublishOrder(true)` + `setPreserveReceiveOrder(true)`.
  final segment의 `sequence`는 서버가 매기지만, 전송 순서까지 뒤집히면 화면이 그것을 되돌릴 수 없다.
- heartbeat 10s/10s를 전용 단일 스레드 스케줄러가 돌린다. 유휴 연결을 중간 장비가 조용히 버리는 것을
  프로토콜 층에서 막는다.
- 인증은 `access_token` 쿠키 + `Origin` 검증을 그대로 쓴다. STOMP CONNECT 프레임에 토큰을 싣지 않는다
  — 「전사 WebSocket 인증을 단일 사용 ticket에서 access_token 쿠키 + Origin 검증으로 바꾼다」의 연장이다.
- 프레임 상한을 명시한다 — binary 1MB(PCM 업로드), text 16KB, send buffer 4MB, send time limit 10s.
- 계약은 AsyncAPI가 소유하고 `*WebSocketDocsTest`가 실제 DTO 직렬화로 검증한다.

## 대안

- **raw WebSocket 유지** — 설계가 명시적으로 정한 원안이었다. 메시지 타입 분기와 라우팅을 계속 손으로
  들고 가야 하고, 구독 개념이 생기는 순간 브로커를 다시 만들게 된다.
- SockJS·Socket.IO — 원안이 함께 금지했고 되살리지 않았다. 브라우저가 최신 WebSocket을 지원하는데
  fallback 계층을 유지할 이유가 없다.
- 외부 broker relay(Redis·RabbitMQ) — 단일 서버 전제에서 운영 컴포넌트만 하나 는다. 설정에 "다중
  인스턴스에서는 broker relay로 교체해야 한다"는 주석으로 조건만 남겼다.

## 감수한 것

- **simple broker는 JVM 하나 안에서만 산다.** 서버를 두 대로 늘리는 순간 구독자가 인스턴스별로 갈리고
  팬아웃이 깨진다. 전사가 단일 서버를 전제하는 제약이 이제 전송 계층에도 박혔다.
- 프로토콜이 하나 늘었다. 브라우저와 서버 양쪽이 STOMP 프레이밍을 알아야 하고, 계약 문서도 STOMP
  destination 단위로 쓰인다. 디버깅할 때 소켓 프레임과 STOMP 프레임 두 층을 본다.
- Spring 메시징 스택에 묶였다. 채널 인터셉터·목적지 규칙·executor가 전부 Spring 것이고, 이 층을
  떠나려면 계약부터 다시 쓴다.
- 실시간 경로가 결국 둘이 됐다 — 전사는 STOMP, agent 채팅은 SSE. 재연결·하트비트·백프레셔를 두 번 푼다.
- heartbeat·outbound executor·구독 상한 같은 손잡이가 늘었고, 이후 실제로 그 자리에서 사고가 났다
  (DISCONNECT 리스너 예외가 구독 맵을 영구 오염, APP-406).

## 이후

「진행 중인 회의를 여러 사람이 함께 보려면 노트 단위 실시간 채널이 필요했는데, 그때까지 STOMP는 녹음자
전용 `/queue`만 열려 있었다」가 이 브로커 위에 노트 토픽을 얹으면서 기본 거부 구독 인터셉터를 세웠고,
outbound executor와 구독자 상한(노트당 100)도 그때 붙었다. AsyncAPI 계약은 전사 STOMP 구간과 agent
채팅 SSE 구간을 한 파일에 프로토콜·수명이 다른 둘로 나란히 적는 형태로 굳었다.
