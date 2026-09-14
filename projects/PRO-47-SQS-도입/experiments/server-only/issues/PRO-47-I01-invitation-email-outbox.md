---
draftId: PRO-47-I01
title: 초대 메일 발송을 아웃박스로 옮긴다
repository: heymoa-server
dependsOn: []
---

# PRO-47-I01 — 초대 메일 발송을 아웃박스로 옮긴다

갱신: 2026-09-14

## 제품 결과

초대를 보낸 뒤 서버를 재배포해도, SES 가 일시적으로 실패해도 메일이 결국 나간다.

## 왜 필요한가

지금 발송 대기가 `invitationEmailExecutor`(core 1 · max 2 · queue 100 · 기본 거부)의 **JVM 힙**에 있다. 종료 시 10초 안에 못 비우면 버리고, 실패하면 WARN 한 줄뿐이다. 코드에 `// ponytail: 재시도 없음 — 가입자는 인앱 알림이 남고, 재초대가 복구 경로` 라고 적혀 있다.

**큐가 아니라 행이 없어서 새는 것이다.** SQS 는 여기에 순수하게 더하는 값이 거의 없다(SES 왕복이 수백 ms 이고 배압도 워커 분리도 필요 없다). 아웃박스 행 하나로 셋이 다 막히고, 그 스키마를 큐 없이 검증할 수 있다.

## 하는 것

- [ ] `outbox_messages` 표를 만든다 — `id` · `event_type` · `group_key`(nullable) · `aggregate_id` · `attempts` · `last_error` · `published_at`. **본문 열을 두지 않는다**
- [ ] `(created_at, id) WHERE published_at IS NULL` partial index 를 건다
- [ ] `claimPending` 을 native `FOR UPDATE SKIP LOCKED` 로 쓰고 `@Transactional(propagation = MANDATORY)` 로 강제한다
- [ ] 발행 poller 하나를 만든다 — **10초 주기 · 한 트랜잭션에 한 건 · tick 당 최대 100건 · 전용 스케줄러 풀**
- [ ] 브로커로 나가는 것들이 지날 `MessageProducer` 포트를 연다 (구현은 I03)
- [ ] 정리 잡 하나 — `published_at IS NOT NULL AND created_at < now - 30d`, 하루 한 번
- [ ] 초대 생성 트랜잭션에서 `MEMBER_INVITED` 행을 같이 넣는다
- [ ] **토큰 발급을 발송 직전으로 옮긴다** — 지금은 생성 시 발급해 digest 만 저장하는데, 평문 토큰은 행에도 큐에도 실을 수 없다
- [ ] `InvitationEmailListener` 와 `invitationEmailExecutor` 를 지운다

## 안 하는 것

- **SQS 를 쓰지 않는다.** poller 가 `SendInvitationEmailHandler` 를 직접 부른다. 큐로 옮기는 것은 I04 다
- job 표를 만들지 않는다. 초대 메일은 한 번 보내면 끝이라 상태를 들 것이 없다
- `workspace_invitations` 스키마를 바꾸지 않는다
- 발행 실패에 상한을 두지 않는다. 멈추면 복구 뒤 사람이 깨워야 한다

## 완료 기준

- [ ] 발송 직전에 프로세스를 내려도 다시 뜬 뒤 그 메일이 나간다
- [ ] SES 가 던지면 `attempts` 가 오르고 다음 tick 에 다시 시도한다
- [ ] 인스턴스 둘이 동시에 집어도 같은 행을 두 번 안 보낸다 — `SKIP LOCKED` 를 빼면 이 검사가 깨진다
- [ ] 트랜잭션 밖에서 `claimPending` 을 부르면 터진다
- [ ] 유예(30초) 안쪽에 만들어진 행은 poller 가 안 집는다
- [ ] `invitationEmailExecutor` 를 쓰는 코드가 0

## 구현하며 갈린 것 넷

| | 초안 | 실제 | 왜 |
|---|---|---|---|
| 커밋 직후 kick | 있음 | **없음. 주기 10초** | kick 은 executor 하나이거나 요청 스레드에서 외부 왕복을 기다리는 것 둘 중 하나다. 주기를 짧게 잡으면 둘 다 없이 끝나고, 주기가 곧 발송 지연의 상한이 된다 |
| 유예 | 30초 | **0** | 즉시 경로가 없으니 겹칠 것이 없다. 파라미터는 남겨 뒀다 |
| 배치 | 100건을 한 번에 | **한 트랜잭션에 한 건, 최대 100회** | 집기와 내보내기가 같은 트랜잭션이어야 `SKIP LOCKED` 의 잠금이 내보내는 동안 유지된다. 그렇다고 100건을 한 트랜잭션에 묶으면 외부 왕복 100번 동안 DB 커넥션 하나를 붙잡는다 |
| 토큰 | 발송 직전 발급 | 같음. 다만 **`tokenDigest` 가 `val` · `updatable = false` 였다** | 열어서 `var` 로 바꿨다. 「토큰은 안 바뀐다」는 불변식을 이번에 약하게 만든 것이고, **이 이슈에서 가장 무거운 변경**이다. 생성 시 발급하는 토큰은 `NOT NULL` 을 채우려는 것뿐이라 그대로 버려진다 |

## 감수하는 것

지금은 재시도가 없어 **중복도 없다.** 재시도를 넣으면 「SES 성공 → 표시 전 사망 → 재발송」 창이 생긴다. 유실을 중복으로 바꾸는 거래다.

## 관련 문서

- PRD: [projects/PRO-47-SQS-도입/prd.md](../../../prd.md)
- 스파이크: `heymoa-server` 브랜치 `spike/pro-47-outbox` — 표·엔티티·리포지토리·검사 다섯
