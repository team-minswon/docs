# server 앞 Service Connect 요청 상한 15초 → 1800초

> 긴 채팅 턴의 SSE 가 16초마다 끊겼다 다시 붙던 것을, server 서비스 Service Connect 의 요청당 상한을 올려 없앴다. 코드 변경 없음.

- 이슈: [APP-754](https://linear.app/minswon/issue/APP-754) (관련: [APP-750](../../PRO-51-실시간-전사-끊김-복구/spec/APP-750/spec.md))
- 프로젝트: 없음(미분류)
- 영향받는 서비스: heymoa-server (ECS 서비스 설정)
- 계약 변경: 없음
- 근거: Linear 이슈 본문·댓글. 값과 이유의 정본은 [클라우드 아키텍처](../../../architecture/cloud-architecture/README.md) 「요청 상한 — server 앞 Service Connect」
- 구현: 코드 없음 — `aws ecs update-service --service-connect-configuration` (2026-09-29 18:52 KST)

## 문제

긴 채팅 턴의 SSE 가 연 지 16초에 `ERR_HTTP2_PROTOCOL_ERROR` 로 끊기고 커서로 다시 붙었다(09-29 운영 chatloop 81턴 중 13). server 앞 Service Connect Envoy 의 `perRequestTimeoutSeconds` 기본 15초가 프레임이 흘러도 끊고, ALB 가 브라우저 쪽 HTTP/2 스트림을 `0x2` 로 리셋했다.

- 첫 구독 끊김 15건 모두 연 뒤 16.01~16.04초, 마지막 프레임은 끊기기 약 1초 전
- ALB 로그 `/events` 15.9초 넘은 22건 전부 16.0초 `0x2`
- 09-28 일반 API 504 22건 모두 `target_processing_time` 15.00초 안팎
- 앱(emitter 30분 · 하트비트 10초)·ALB(idle 120초)·web 에는 15초 값이 없다

## 결정

| 항목 | 값 |
|---|---|
| `heymoa-server` 서비스 `timeout.perRequestTimeoutSeconds` | 1800 (emitter 30분에 맞춤). 0(무제한)은 쓰지 않는다 |
| idle | 기본 300 그대로 |
| `heymoa-ai` 서비스 | 기본 15초 그대로 — server→ai 는 202 만 보는 짧은 호출 |

- 곁효과: 상한이 서비스 전체라 15초에 504 로 끊던 느린 일반 API 가 이제 앱 자체 타임아웃·ALB idle 120초까지 기다린다.
- 설정이 콘솔·CLI 로만 있고, 바꾸면 새 배포가 난다.

## 성공 기준

- [x] 운영 chatloop 에서 16초 넘긴 턴이 재연결 없이 끝난다 — 19:00~19:08, 40턴 중 16초 넘은 6턴(최대 20.5초) 전부 `sse=1`
- [x] 적용 뒤 Loki 「클라이언트가 끊었습니다 · Broken pipe」 0 (15분)
- [ ] ALB 로그 `/events` 의 `0x2` 종료 0 — 따로 세지 않았다
- [x] 곁효과를 기록 — 위 결정

## 구현 기록

- 18:52 KST 적용, 18:59 롤아웃 완료.
- docs 반영: docs#123 `769ee61c` — `architecture/cloud-architecture/README.md` 에 값과 이유, `projects/PRO-43-서버-이중화/spec/APP-534/spec.md` 의 「15초 상한은 server→ai 만」에 정정 블록(ALB→server ingress 에도 걸렸다).
