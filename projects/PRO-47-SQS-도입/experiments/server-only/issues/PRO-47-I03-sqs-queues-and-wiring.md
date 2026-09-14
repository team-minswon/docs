---
draftId: PRO-47-I03
title: SQS 큐·DLQ 생성과 발행·수신 배선
repository: heymoa-server
dependsOn: []
---

# PRO-47-I03 — SQS 큐·DLQ 생성과 발행·수신 배선

갱신: 2026-09-14

## 제품 결과

큐로 옮길 일들이 올라탈 바닥이 선다. 이 이슈만으로는 제품 동작이 안 바뀐다.

## 왜 필요한가

I04 부터는 전부 「무엇을 큐로 옮기나」이고, 큐·권한·발행·수신 배선은 그때마다 다시 만들 것이 아니다.

## 하는 것

- [ ] 큐 넷과 DLQ 넷 — `heymoa-ai-task.fifo` · `heymoa-ai-result.fifo` · `heymoa-media.fifo` · `heymoa-outbound`. **DLQ 를 먼저** 만들고 그 ARN 을 `RedrivePolicy` 에 넣는다. FIFO 의 DLQ 는 FIFO 여야 한다
- [ ] 옵션 — 롱 폴링 20초 · `maxReceiveCount` 3 · DLQ 보존 14일 · `ContentBasedDeduplication` 끔 · SSE-SQS
- [ ] ECS 태스크 롤에 큐별 `SendMessage` · `ReceiveMessage` · `DeleteMessage` · `ChangeMessageVisibility`
- [ ] `spring-cloud-aws-starter-sqs` 를 붙이고 발행 포트의 SQS 구현을 만든다. `MessageGroupId` = `group_key`, `MessageDeduplicationId` = 아웃박스 행 `id`
- [ ] 리스너 규약 — 받자마자 전용 executor 로 넘기고 즉시 반환
- [ ] DLQ 알람 — `ApproximateNumberOfMessagesVisible >= 1`
- [ ] **통합 테스트 방식을 정한다** (지금 보류). 후보는 ElasticMQ 를 `GenericContainer` 로

## 안 하는 것

- 아무 기능도 큐로 안 옮긴다. 옮기는 것은 I04 부터
- 큐 깊이로 오토스케일링하지 않는다
- ai 저장소를 안 건드린다

## 완료 기준

- [ ] 큐 넷과 DLQ 넷이 실재하고 `RedrivePolicy` 가 붙어 있다
- [ ] 발행 → 수신 → 삭제 한 바퀴가 통합 테스트에서 돈다
- [ ] `maxReceiveCount` 3 을 넘기면 DLQ 로 간다
- [ ] 같은 `group_key` 의 메시지가 직렬화된다
- [ ] 큐 권한을 뺀 채 기동해도 앱이 뜬다

## 관련 문서

- PRD: [projects/PRO-47-SQS-도입/prd.md](../../../prd.md) 의 「큐 규격」·「통합 테스트」
