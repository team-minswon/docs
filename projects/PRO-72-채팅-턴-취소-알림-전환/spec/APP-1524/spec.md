# APP-1524 채팅 턴 취소 키를 남긴 뒤 Pub/Sub 으로 턴 ID 알림

PRD: `../../prd.md` · 계약: `contracts/specs/asyncapi-server-ai.yml` 「취소」, 채널 `agentChatTurnCancel`

## 결정

1. **한 자리에서만 보낸다.** 취소 키를 세우는 곳은 `AgentChatStreamWriter.markCancelled` 하나이고 호출처
   다섯 곳(사용자 중지·채팅 삭제·보내기 시간 초과·워치독 둘)이 모두 이것을 탄다. 알림도 여기서만 보낸다.
2. **키 먼저, 알림 나중, 따로 보낸다.** 파이프라인으로 묶으면 알림만 실패해도 부른 쪽 로그가
   「취소 키 설정 실패」가 되어 원인이 흐려진다. `SET` 이 예외를 내면 지금처럼 그대로 올리고 알림은 보내지 않는다.
3. **알림 실패는 삼킨다.** `PUBLISH` 예외는 경고 한 줄(예외 종류만)로 남기고 반환한다. 키가 있으니 ai 의
   주기 확인이 줍는다. 부르는 스레드가 기다리는 시간은 왕복 하나가 더해질 뿐이다(Lettuce 명령 상한 2초).
4. **키 값은 server 시각(epoch ms).** 알림 본문 `cancelledAt` 과 같은 값이다. ai 는 존재만 판정에 쓴다.
5. 채널 이름은 `AgentChatStreamKeys.CANCEL_CHANNEL` 상수다.

## 검증

- `AgentChatStreamWriterIT`: 구독자를 붙이고 `markCancelled` → 받은 본문의 `turnId`·`cancelledAt` 이 맞고,
  받은 순간 키가 이미 있다. 키의 값이 `cancelledAt` 과 같고 TTL 이 600 이하다.
- 알림 실패 단위 시험: `convertAndSend` 가 던져도 `markCancelled` 가 예외를 올리지 않고 `SET` 은 불렸다.
