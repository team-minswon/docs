---
draftId: PRO-57-I05
title: 이벤트 처리 시점 기준선 테스트 — 동기 · 커밋 뒤 · 비동기 · 직접 afterCommit
repository: heymoa-server
dependsOn: [PRO-57-I01, PRO-57-I02]
---

# PRO-57-I05 — 이벤트 처리 시점 기준선 테스트 — 동기 · 커밋 뒤 · 비동기 · 직접 afterCommit

## 배경

리스너 중 일부는 같은 트랜잭션에서 도는 것을 전제로 한다(커밋 뒤로 바꾸면 정합성이 깨진다). 어노테이션 종류만으로는 트랜잭션 없는 발행 경로, `fallbackExecution`, `@Async`, 직접 `afterCommit` 호출 같은 경로의 변화를 알 수 없다.

## 하는 것

- [ ] I01 이 정한 리스너 목록을 테스트로 승격한다. 리스너마다 처리 시점(동기, 커밋 뒤, 커밋 뒤 + `fallbackExecution`, `@Async`, 직접 `afterCommit`, 실패 시 재시도 경로)을 선언과 비교한다. 직접 `afterCommit` 은 트랜잭션이 없으면 즉시 실행되므로 그 경우도 분류하고, 트랜잭션 없는 곳의 발행은 발행 위치(`publishEvent` 호출처)와 함께 적는다
- [ ] 목록의 키는 리스너와 이벤트의 단순 이름이고 패키지나 `src/main/kotlin` 상대 경로에 의존하지 않는다. 소스는 I02 의 helper 나 클래스패스로 읽어, 이벤트 타입 이동(I09)과 모듈 이동(I21~)이 있어도 같은 목록이 나온다
- [ ] 리스너가 둘 이상인 이벤트는 실행 순서도 목록에 적는다(`@Order` 가 있으면 그 값, 없으면 빈 등록 순서에 기댄다고 표시). 순서가 결과에 영향을 주는지 한 줄로 판단해 적고, 영향이 있으면 순서를 고정하는 이슈(I16 의 종료 리스너 등)를 적는다. 빈 등록 순서는 모듈 컷이 바꿀 수 있다
- [ ] 이미 통합 테스트가 있는 동기 리스너는 그 테스트와 목록을 표로 대조하고, 롤백 시 함께 사라지는지 검증하지 않는 동기 리스너에만 통합 테스트를 더한다

## 안 하는 것

- 이벤트 타입 이동
- 처리 시점 변경과 아웃박스 도입(프로젝트 범위 밖)

## 완료 기준

- [ ] 목록과 실제 선언이 다르면 테스트가 리스너 이름, 기준 처리 시점, 실제 처리 시점을 출력하며 실패한다(`@EventListener` 를 `@TransactionalEventListener` 로 일부러 바꿔 확인)
- [ ] 동기 리스너마다 같은 트랜잭션이 롤백되면 그 결과도 함께 사라짐을 확인하는 통합 테스트가 있고, 기존·신규 테스트의 대응표가 계획 폴더에 있다
- [ ] 리스너가 둘 이상인 이벤트마다 실행 순서와 순서 영향 판단이 목록에 있다
- [ ] 기준선 대조(`docs/qa.md`)를 통과한다

## 관련 문서

- PRD: `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/prd.md`
- 프로젝트 문서: `docs/architecture.md`, `docs/qa.md`

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-10-08, 250건 한도 정리). 아래 SHA 는 프로젝트 브랜치 위의 커밋이며, 프로젝트 브랜치는 heymoa-server PR #423(`42fdb7d3d`)으로 `dev` 에 squash 병합됐다.

APP-969, heymoa-server PR #365, 프로젝트 브랜치 squash `16f31ae2`.

- 기준 목록 `src/test/resources/baseline/event-listener-timing.txt`(리스너 22줄, 발행 지점·직접 `afterCommit`·`@EnableAsync` 53줄, 이벤트별 실행 순서 8줄, 커밋 뒤·비동기 리스너 재시도 줄)를 소스 스캐너가 읽어 맞대는 `EventListenerTimingBaselineTest`(8건)를 만들었다. 키는 리스너·이벤트 단순 이름이라 패키지와 경로에 의존하지 않는다. `src/main` 은 바꾸지 않았다.
- `@EventListener` 를 `@TransactionalEventListener` 로 일부러 바꿔 확인했다: `리스너 RevokeToolConnectionsOnMembershipEnded (이벤트 WorkspaceMembershipEndedEvent): 기준 처리 시점=SYNC, 실제 처리 시점=AFTER_COMMIT` 로 실패했고 되돌렸다.
- 롤백 통합 시험: 동기 도메인 리스너 4개 클래스(`CreateDiarizationJobOnMeetingEnd`·`RevokeToolConnectionsOnMembershipEnded`·`RevokeAgentDelegationsOnMembershipEnded`·`ApplyLateMeetingRelationsHandler`)가 같은 트랜잭션 안에서 효과가 보이고 롤백 뒤 사라짐을 단언한다(기존 IT 3개에 4건, 새 IT 2건, 새 컨텍스트 없음). 기존·신규 대응표는 계획 문서에 있다.
- 리스너가 둘 이상인 이벤트 8개에 실행 순서와 영향 판단을 적었다. `@Order` 는 어디에도 없고 영향이 있는 것은 `ContextClosedEvent` 하나다(드레인이 최대 25초 막으므로 채팅 펌프가 먼저 돌아야 하는데 지금 순서는 빈 등록 순서의 우연). 고정은 APP-966(I16)이 맡았다.
- 기준선 대조: 계약 해시·인벤토리 동일, `listeners.sh` 차이 없음, 테스트는 새 시험만 증가. `./gradlew spotlessCheck build` 통과(2945건 실패 0), APP-964 위에서 다시 맞춘 뒤 관련 시험 재통과.
- 초안과 달라진 점은 없다.
- 남은 일: APP-944 의 `listeners.sh` 는 `fun x() = afterCommit { … }` 처럼 `fun` 과 같은 줄의 `afterCommit {` 를 세지 못해 `baseline/listeners.txt` 에 그 줄이 빠져 있다(이 이슈의 기준 목록은 포함). 고치려면 `listeners.sh` 와 `listeners.txt` 를 함께 갱신하는 후속이 필요하다. 정적 분석이라 빈 등록 순서(런타임)는 못 보고, 변수·메서드 참조로 발행하는 이벤트는 `(변수)`·`(메서드 참조)` 로 나온다(현재 한 곳).
