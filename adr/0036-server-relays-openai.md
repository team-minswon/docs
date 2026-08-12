- 날짜: 2026-07-15 (근거: 문서 파일명 날짜)
- 상태: 유효
- 영역: contract · server
- 관련 이슈: (번호 이전 시기)

## 요약

브라우저가 OpenAI에 직접 연결하지 않는다. 서버가 두 WebSocket 사이를 중계하고 인증·권한·키·저장을 모두 소유한다. 브라우저가 직접 연결하면 API 키가 클라이언트로 나가고 Note 접근 권한과 세션 상태를 검증할 지점이 사라진다. 계약은 우리가 소유한 Browser↔Heymoa 쪽만 AsyncAPI로 기술하고 OpenAI 프로토콜은 실제로 쓰는 것만 고정한다.

## 맥락

브라우저의 실시간 마이크 오디오를 OpenAI Realtime Transcription으로 보내야 한다. 브라우저가 직접 연결하면 API 키가 클라이언트로 나가고, Note 접근 권한과 세션 상태를 검증할 지점이 사라진다. 그렇다고 OpenAI 프로토콜 전체를 우리 문서로 옮기면 우리가 소유하지 않은 계약을 유지보수하게 된다.

## 결정

연결 구조를 `Browser ↔ raw WebSocket ↔ Heymoa Server ↔ OpenAI WebSocket`으로 고정한다. 브라우저가 OpenAI에 직접 연결하지 않는다. 서버가 access-token 쿠키 인증, Note 접근 권한, 세션 상태, OpenAI API 키, final 저장과 오류 처리를 책임진다.

계약도 둘로 나눠 소유한다.

- **Browser↔Heymoa**: 저장소 루트의 소스 관리 대상 `asyncapi.yml`이 `/ws/transcription-sessions/{sessionId}` 채널을 기술한다. TSID path parameter, 쿠키 security scheme, Origin 검증, binary PCM 메시지와 최대 frame 크기, client command(`commit`/`stop`)와 server event(`connected`/`partial`/`final`/`completed`/`error`), 순서·타임아웃·terminal event·close code까지 들어간다. 문서 자체는 공식 CLI로 검증하고, 실제 직렬화 payload가 문서의 message schema와 맞는지는 Kotlin 테스트가 따로 본다.
- **Heymoa↔OpenAI**: OpenAI가 소유한 전체 protocol을 우리 AsyncAPI 문서로 복제하지 않는다. 실제로 쓰는 outbound 3종·inbound 7종만 Kotlin DTO와 mock WebSocket fixture로 고정한다. 모르는 non-terminal 이벤트는 debug 로그 후 무시하고, 모르는 terminal/error 형태나 필수 필드가 없는 사용 대상 이벤트는 protocol 오류로 세션을 중단한다.

WebSocket 계층 분리도 못박는다. `TranscriptionWebSocketHandler`는 OpenAI protocol을 알지 못한다.

## 대안

- 브라우저가 OpenAI에 직접 연결: 명시적으로 배제(키 노출·권한 검증 지점 부재).
- OpenAI 프로토콜 전체를 우리 문서로 복제: 우리가 소유하지 않은 계약을 유지보수하게 되므로 배제.

## 감수한 것

- 모든 오디오가 서버를 통과한다. 서버가 대역폭과 동시 연결의 병목이 되고, 「한 session에 하나의 browser connection만 허용」·단일 서버 전제와 한 묶음이 됐다.
- 전사 지연에 서버 홉이 하나 더 붙는다. 브라우저가 직접 연결했다면 없었을 구간이다.
- OpenAI 프로토콜을 부분만 고정했으므로, 우리가 쓰지 않는 이벤트가 terminal 성격으로 바뀌면 그것을 모르는 이벤트로 취급해 세션을 중단한다. 상대 프로토콜 변경의 영향이 런타임 중단으로 나타난다.
- 계약이 두 벌(`asyncapi.yml`과 Kotlin DTO)로 갈렸고 둘의 정합은 별도 테스트로만 지켜진다.

## 이후

인증·권한·저장·키가 한 곳에 모였고, 브라우저는 OpenAI의 존재를 몰라도 되는 구조가 됐다.
