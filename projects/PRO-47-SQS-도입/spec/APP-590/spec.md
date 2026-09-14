# APP-590 — 초대 메일 발송을 SQS 로 옮긴다 (heymoa-server)

저장소 `heymoa-server` · [prd](../../prd.md) · [아웃박스](../../docs/아웃박스.md) · [큐 규격](../../docs/큐-규격.md)
선행 [APP-587](../APP-587/spec.md) · [APP-596](../APP-596/spec.md)

---

## 0. 한 줄

`InvitationEmailDispatcher` 가 SES 를 직접 부르는 대신 `heymoa-outbound` 로 보내고, 리스너가 받아 같은 핸들러를 부른다. **제품 동작은 안 바뀐다.**

## 1. 왜 하나

**배선을 증명하는 자리다.** 「아웃박스 행 → 발행 → 수신 → 처리」 한 바퀴를 가장 안전한 기능으로 실제로 돌려 본다 — 실패해도 인앱 알림이 남고 재초대가 복구 경로다.

이 이슈가 초대 메일을 **고치는 것은 아니다.** 고치는 것은 APP-587 에서 이미 끝났다.

## 2. 하는 것

- [ ] 디스패처가 `MessageProducer.send(destination = "heymoa-outbound", body = {invitationId}, groupKey = null, deduplicationKey = 아웃박스 행 id)` 를 부른다
- [ ] `@SqsListener` 가 받아 `invitationId` 로 초대를 읽고 `SendInvitationEmailHandler` 를 부른다
- [ ] **토큰 발급이 리스너로 내려간다.** 발송 직전 발급이라는 성질은 그대로고 자리만 옮긴다
- [ ] 수신 쪽이 `PENDING` 가드와 조건부 UPDATE 를 통과한다 — 중복 수신은 Standard 큐에서 정상이다

## 3. 안 하는 것

- 아웃박스 스키마 변경. APP-587 이 정한 그대로다
- `SendInvitationEmailHandler` 안쪽 변경
- FIFO. 초대 메일은 순서도 그룹도 필요 없다
- **백스톱 제거.** 아웃박스 poller 는 그대로 남는다 — 큐가 사는 것은 「즉시」이지 「확실히」가 아니다

## 4. 지연이 어떻게 바뀌나

| | 발송까지 |
|---|---|
| PRO-47 이전 | 즉시 (AFTER_COMMIT executor) |
| APP-587 뒤 | 최대 10초 (poller 주기) |
| **APP-590 뒤** | 최대 10초 + 큐 왕복 |

**줄지 않는다.** 커밋 직후 깨우는 경로를 안 두기로 한 결과이고, 큐로 옮기는 것이 그것을 되돌리지 않는다. 줄이려면 발행 kick 을 다시 꺼내야 하는데 그때는 발행이 SES 왕복이 아니라 SQS 호출(수십 ms)이라 **요청 스레드에서 해도 된다** — 필요해지면 그때 판단한다.

## 5. 완료 기준

- [ ] 초대 하나가 **아웃박스 행 → 큐 메시지 → 메일 한 통**으로 끝까지 간다
- [ ] 리스너를 내린 채 초대를 만들면 메시지가 큐에 쌓이고, 올리면 나간다
- [ ] 같은 메시지를 두 번 넣어도 **메일이 한 통만** 나간다
- [ ] 큐 발행이 실패하면 아웃박스 행이 미발행으로 남아 다음 tick 에 다시 나간다
- [ ] `./gradlew spotlessCheck build` 초록
