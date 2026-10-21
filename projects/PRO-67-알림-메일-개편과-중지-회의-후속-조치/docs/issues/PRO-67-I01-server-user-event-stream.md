---
draftId: PRO-67-I01
title: 서버에서 바뀐 사실이 열려 있는 화면에 닿지 않아 화면마다 폴링한다
repository: heymoa-server
milestone: "A · 이벤트 스트림"
dependsOn: []
---

# PRO-67-I01 — 서버에서 바뀐 사실이 열려 있는 화면에 닿지 않아 화면마다 폴링한다

## 배경

서버는 분석 변경, 회의 상태 변경 같은 사실을 이벤트로 내지만 열려 있는 web 화면에는 닿지 않는다. 노트 토픽(STOMP)에 `meeting-analysis.changed`를 발행해도 web에는 그 이벤트를 처리하는 코드가 없고, 종료 뒤에 연 노트에는 소켓이 없다. 그래서 web이 분석 흐름(3~15초), 채팅 목록(5초), 노트 목록(10/30초)을 폴링하고 알림 개수는 폴링도 푸시도 없다. 또 힌트로 쓸 이벤트가 비어 있는 곳이 많다. 분석 변경 이벤트는 네 곳(요청 보관, 콜백 저장, 거절, 만료)에서만 나가고, 화자 분리 실패와 검토 확정은 이벤트가 없다. 이 이슈가 끝나면 서버가 사용자 단위로 「무엇이 바뀌었는지」만 알리는 스트림을 열고, 분석 흐름과 회의 상태(`note.changed`)의 원천이 모두 채워져 web이 그 쿼리의 폴링을 줄일 수 있다.

## 하는 것

- [ ] 인증된 사용자 단위 SSE `GET /v1/events`를 연다. 연결 직후 구독 등록이 끝난 뒤 `ready`를 보내고, 하트비트(주석 행)를 15초 안팎으로 보낸다. `id:`와 `Last-Event-ID`는 쓰지 않는다. 응답에 `X-Accel-Buffering: no`를 둔다(채팅 SSE의 `disableProxyBuffering()` 재사용)
- [ ] 연결에 최대 수명(약 25분 ± 지터, `ready`에 `maxAgeSec`)을 두고 서버가 정상 종료한다. 배포 드레인(`LoadBalancerDrainingEvent`, 폴백으로 `ContextClosedEvent`)에서는 연결마다 0~10초(SIGTERM 쪽 0~2초) 난수 뒤 스스로 종료한다
- [ ] 힌트 발행기를 `core` 포트와 `infra` 어댑터로 둔다. 커밋 뒤에 유한 큐에 넣기만 하고 별도 스레드가 Valkey에 publish한다. 큐가 가득 차면 버리고 센다. 요청 스레드가 Valkey를 기다리지 않는다
- [ ] `api`에 인스턴스당 구독자 하나(`heymoa:hint:` 접두의 워크스페이스 채널·사용자 채널)와 연결 레지스트리를 둔다. 연결마다 dirty 집합과 가상 스레드 하나가 대기 큐에서 잠들고, 같은 `(종류, noteId)`는 합쳐지며 집합이 상한을 넘으면 `resync` 한 건으로 대체한다. 연결마다 Valkey를 읽는 폴링 루프를 돌리지 않는다
- [ ] 사용자당·인스턴스당 연결 상한을 둔다. 인스턴스 상한 초과는 `503` + `Retry-After`, 사용자당 상한 초과는 가장 오래된 연결을 의도된 종료로 밀어낸다. 값은 부하 시험 뒤에 정한다
- [ ] `note.changed {workspaceId, noteId, aspects}`의 원천을 채운다. `meeting`: 회의 시작·종료, 녹음 시작·중지(기존 이벤트를 커밋 뒤에 받는다). `analysis`: 분석 변경 이벤트 네 곳, 회의 종료 직후(`NoteMeetingEndedEvent`), 오디오 봉인, 화자 분리 완료, **새 원천**으로 화자 분리 실패와 검토 확정(흐름이 `CONFIRMED`가 되는 순간)
- [ ] 노트 이벤트에서 워크스페이스를 구하는 방식을 정한다(이벤트에 필드를 더하거나 조회한다)
- [ ] `notifications.changed`를 낼 수 있는 발행 포트를 열어 둔다. 실제 발행은 I06·I07이 한다
- [ ] 지표를 `Metrics.globalRegistry`에 둔다: 연결 수 게이지, 닫힘 사유, 힌트 종류별 발행·배달·실패·버림, `resync` 사유. 라벨 조합마다 0을 먼저 더한다
- [ ] 리스너를 더하는 만큼 `EventListenerTimingBaselineTest`의 기준(`baseline/event-listener-timing.txt`)을 같은 PR에서 고친다

## 안 하는 것

- web의 연결·무효화·폴링 전환: I02~I04
- `notes.changed`·`chats.changed`·`membership.changed`의 원천과 멤버십 변경에 따른 구독 재계산: I29
- `notifications.changed`의 실제 발행: 생성은 I07, 읽음·초대 처리는 I06
- `transcript`·`agendas`·`review` aspect의 원천(이름만 예약한다)
- 회의 STOMP, 채팅 SSE, 녹음 소켓의 변경. Valkey 인프라 변경
- 로그아웃 때 열린 연결을 끊는 처리(최대 수명에 맡길지 spec에서 정한다)

## 완료 기준

- [ ] 인증된 사용자가 `GET /v1/events`에 연결하면 `ready`를 먼저 받고 하트비트를 받는다. `ready` 이후에 일어난 변경은 반드시 힌트로 온다(통합 테스트)
- [ ] 분석 흐름에 영향을 주는 사실 아홉 가지(분석 요청 보관·콜백 저장·거절·만료, 오디오 봉인, 화자 분리 완료·실패, 검토 확정, 회의 종료)가 각각 같은 워크스페이스 멤버에게 `note.changed{aspects 에 analysis}`를 낸다. 한 가지라도 빠지면 실패하는 원천 목록 테스트가 있다
- [ ] 회의 시작·종료와 녹음 시작·중지가 `note.changed{aspects 에 meeting}`를 낸다. 롤백된 변경은 힌트를 내지 않는다
- [ ] 소속이 아닌 워크스페이스의 변경은 받지 않는다(테스트)
- [ ] Valkey 발행이 느리거나 실패해도 원래 요청의 지연과 성공이 영향을 받지 않고 실패·버림 카운터가 오른다. 큐가 가득 차면 버린다(Valkey 지연을 주입한 테스트)
- [ ] 서로 다른 두 구독자(인스턴스를 흉내 낸 두 컨테이너)가 같은 힌트를 각자 연결에 전달한다(테스트)
- [ ] 최대 수명 설정을 줄여 돌리면 서버가 정상 종료하고, 드레인 이벤트를 주면 연결이 난수 지연 뒤 종료한다(테스트)
- [ ] 연결을 여러 개 열어도 연결마다 Valkey 읽기 루프가 돌지 않음을 스레드 덤프로 확인해 기록한다
- [ ] `./gradlew spotlessCheck build`가 통과한다. 계약 산출물이 바뀌면 `./gradlew clean openapi3` 뒤 계약 미러 커밋 SHA를 남긴다

## 관련 문서

- PRD: `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/prd.md`
- 프로젝트 문서: `docs/architecture.md`(A. 서버 변경이 화면에 닿는 경로), `docs/contract.md`(스트림 `GET /v1/events`), `docs/observability.md`, `docs/security.md`, `docs/risks.md`

## 위험과 열린 질문

- 인스턴스당 감당할 연결 수와 연결당 메모리, ALB의 HTTP/2 사용 여부, `api.heymoa.app` 앞 프록시 유무, Fargate 컨테이너의 열린 파일 한도는 확인하지 못했다(`미확인`). 착수 때 읽기 전용 확인과 부하 시험 방법을 spec에 적는다.
- 힌트 포트·타입이 속할 도메인과 이벤트→힌트 변환 리스너의 모듈은 경계 규칙 테스트의 허용 목록과 맞춰 spec이 정한다.
