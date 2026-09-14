# APP-X-3 — SQS 큐·DLQ 생성과 발행·수신 배선 (heymoa-server)

저장소 `heymoa-server` + 인프라 · [prd](../../prd.md) · [큐 규격](../../docs/큐-규격.md) · [infra](infra.md) · [통합 테스트](../../docs/통합-테스트.md)

---

## 0. 한 줄

큐 넷과 DLQ 넷을 만들고 `MessageProducer` 의 SQS 구현과 리스너 규약을 낸다. **이 이슈만으로는 제품 동작이 안 바뀐다.**

## 1. 왜 따로 떼나

APP-X-4 부터는 전부 「무엇을 큐로 옮기나」이고, 큐·권한·발행·수신 배선은 그때마다 다시 만들 것이 아니다. 여기가 서면 뒤는 배선만 남는다.

## 2. 하는 것

### 인프라

큐·DLQ 이름과 옵션, 만드는 순서, IAM 은 전부 [infra.md](infra.md) 에 있다.

### 코드

- [ ] `spring-cloud-aws-starter-sqs` 의존성
- [ ] `MessageProducer` 의 SQS 구현 — `MessageGroupId` = `group_key`, `MessageDeduplicationId` = 아웃박스 행 `id`
- [ ] `event_type` → 목적지 매핑. **코드에 둔다** — 열을 만들면 코드와 행이 어긋날 자리가 생긴다
- [ ] 리스너 규약 — 받자마자 전용 executor 로 넘기고 즉시 반환. **리스너 스레드에서 무거운 일을 하면 visibility 가 만료되며 같은 일이 두 번 돈다**
- [ ] 큐 권한이 없어도 앱이 뜨게 한다

### 먼저 닫아야 할 결정

**[통합 테스트 방식](../../docs/통합-테스트.md)이 아직 안 정해졌다.** 후보는 ElasticMQ 를 `GenericContainer` 로 띄우는 쪽이고, 어느 쪽이든 컨테이너는 항상 뜨며 목으로 대신하지 않는다.

## 3. 안 하는 것

- **아무 기능도 큐로 안 옮긴다.** 옮기는 것은 APP-X-4 부터
- 큐 깊이로 오토스케일링
- ai 저장소

## 4. 완료 기준

- [ ] 큐 넷과 DLQ 넷이 실재하고 `RedrivePolicy` 가 붙어 있다
- [ ] 발행 → 수신 → 삭제 한 바퀴가 통합 테스트에서 돈다
- [ ] `maxReceiveCount` 3 을 넘기면 **DLQ 로 간다**
- [ ] 같은 `MessageGroupId` 의 메시지가 **직렬화된다**
- [ ] visibility 만료 뒤 **재배달된다**
- [ ] 큐 권한을 뺀 채 기동해도 앱이 뜬다 — 헬스는 살고 해당 기능만 실패한다
- [ ] `./gradlew spotlessCheck build` 초록

## 5. 검사가 못 보는 것

**IAM.** 로컬 컨테이너는 권한을 안 본다. 권한 오류는 **스테이징 배포**가 잡는 자리다.
