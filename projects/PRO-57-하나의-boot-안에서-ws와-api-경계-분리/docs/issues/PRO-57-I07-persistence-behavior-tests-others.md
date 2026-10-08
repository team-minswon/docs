---
draftId: PRO-57-I07
title: 영속 동작 고정 테스트 — 아웃박스 · 임대 · 채팅 턴
repository: heymoa-server
dependsOn: [PRO-57-I01]
---

# PRO-57-I07 — 영속 동작 고정 테스트 — 아웃박스 · 임대 · 채팅 턴

## 배경

아웃박스의 잠금 건너뛰기, 화자 분리 잡 임대, 채팅 턴과 도구 승인의 조건부 갱신이 영속 의미를 코드 밖에 가진다. 이미 있는 테스트가 이를 어디까지 고정하는지 기록돼 있지 않다.

## 하는 것

- [ ] 먼저 이미 있는 영속 통합 테스트가 고정한 동작을 동작×테스트 표로 계획 폴더에 남기고 빈 칸만 새 테스트로 채운다
- [ ] 아웃박스의 잠금 건너뛰기 집기와 트랜잭션 필수 저장, 화자 분리 잡의 임대와 잠금 건너뛰기, 채팅 턴·도구 승인의 상태 조건 UPDATE 를 통합 테스트로 고정한다

## 안 하는 것

- 엔티티 분리
- 규칙 이동

## 완료 기준

- [ ] 동작×테스트 표의 모든 칸이 기존 또는 신규 테스트 이름으로 채워져 있다
- [ ] 신규 테스트마다 대응 조건(잠금 건너뛰기, 상태 조건 등)을 일부러 지우면 실패함을 확인한 결과가 계획 폴더에 있다
- [ ] 기준선 대조(`docs/qa.md`)를 통과한다

## 관련 문서

- PRD: `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/prd.md`
- 프로젝트 문서: `docs/architecture.md`, `docs/qa.md`

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-10-07, 250건 한도 정리). 날짜는 모두 2026-10-07 이다.

### APP-975

- PR: heymoa-server#378(프로젝트 브랜치 커밋 `f582f74e`). 프로덕션 코드·기존 테스트 변경 없이 새 테스트 파일 3개와 plan 만 더했다. 동작×테스트 표는 heymoa-server `docs/issues/APP-975-persistence-behavior-tests/plan.md` 에 있고 모든 칸이 채워져 있다.
- 빈 칸만 새 통합 테스트 12건으로 채웠다(`AbstractIntegrationTest` 한 벌, 새 컨텍스트 없음). 도메인별로 3개 파일로 나눴다(영속 분리 때 도메인째 옮기기 쉽게. 선행 APP-971 은 한 파일).
  - `OutboxPersistenceBehaviorIT` 3건: id 로 집는 길의 잠금 건너뛰기, 트랜잭션 필수, `PENDING`·차례 조건. 아웃박스 `save` 가 트랜잭션을 요구하지 않아 「트랜잭션 필수 저장」은 `claimPending`·`claimPendingById` 의 `MANDATORY` 로 읽었다.
  - `DiarizationJobPersistenceBehaviorIT` 4건: 잡 둘일 때 잠긴 잡 건너뛰기, `created_at` 순서, 합본 기록의 단계 조건, 제출 기록의 `provider_job_id` 비어 있음 조건.
  - `AgentChatPersistenceBehaviorIT` 5건: 재개·되돌리기의 상태 조건, 타임아웃 굳히기의 시각·토큰 각각, 토큰 null 분기, 도구 승인 claim·release 조건.
- 일부러 지워 보기: 대응 조건 15개를 하나씩 지워 돌렸고 매번 의도한 신규 테스트만 실패했다(결과 표는 plan).
- 기존 시험의 빈틈: `DiarizationJobStateHandlerIT` 의 「두 스레드가 같은 잡을 안 집는다」는 잡이 하나뿐이라 `SKIP LOCKED` 가 없어도 통과한다. 잡 둘을 쓰는 새 테스트로 메웠다.
- 검증: rebase 후 `./gradlew spotlessCheck build` 통과(6분 10초). 계약 해시 동일, 테스트 감소·FAILED 0. 리스너·인벤토리 대조 차이는 이 이슈가 아니라 기준선 이후 병합된 이슈(APP-966 `@Order`, Properties 이동 등) 때문이다.
- 남은 위험: 잠금 건너뛰기 테스트 두 건은 5초 시한이 있어 아주 느린 CI 에서 거짓 실패가 날 수 있다.
