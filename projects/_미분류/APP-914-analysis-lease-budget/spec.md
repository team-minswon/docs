# 분석 임대 갱신의 DB 단절 여유 확대

> 회의·프로젝트 분석의 공통 임대 정책을 조정해 갱신 확인 불가 상태의 중단 여유를 늘립니다.

- 이슈: [APP-914](https://linear.app/minswon/issue/APP-914)
- 영향받는 서비스: heymoa-ai
- 계약 변경: 없음
- 근거 ADR: heymoa-ai `docs/decisions/2026-10-05-analysis-run-lease-renewal.md`
- 읽은 문서: docs `origin/main @ 3a276cf`

## 문제

DB 단절과 복구 대기가 겹치면 갱신 확인 불가 경계에 접근할 수 있습니다. 장애 지속 시간은 정책 선택을 위한 가정이며, 운영 장애 내성을 실측한 결과가 아닙니다.

## 설계

공통 정책 정본은 heymoa-ai `src/heymoa/infrastructure/policies/heymoa.yml`의 `analysis_queue.lease_renewal.ttl_seconds`와 `analysis_queue.lease_renewal.every_seconds`입니다. 임대를 늘리고 갱신 주기를 줄이며 `infra/policies/pair.yml`도 같은 값으로 맞춥니다. 두 분석 lane이 같은 정책을 사용합니다.

갱신 확인 불가 중단 경계는 TTL에서 갱신 주기를 뺀 값입니다. TTL은 SQS 최초 visibility에서 생성 후처리 여유를 뺀 값보다 작게 유지합니다. owner 확인과 늦은 결과 처리 알고리즘은 유지합니다.

통합 문서의 시간 제약과 분석 이벤트 도표를 새 정책 기준으로 갱신합니다. SLI는 측정 지표이며, SLO·SLA는 이번 정책 선택의 약속으로 사용하지 않습니다.

## 검토한 다른 안

| 대안 | 제외 이유 |
|---|---|
| 기존 정책 유지 | DB 단절과 복구 대기의 여유가 더 작습니다. |
| SQS visibility 확대 | 최초 재가시와 재처리를 늦추며 이번 임대 여유 조정에 필요하지 않습니다. |

## 범위 밖

SQS 속성, 분석 생성 상한, drain, ECS 종료 유예, 서버 만료와 callback 전송 방식은 변경하지 않습니다. 운영 배포는 코드 병합과 별도입니다.

## 실패와 되돌리기

갱신 횟수가 증가하므로 DB 부하와 lease renewal 지표를 관찰합니다. lost·unconfirmed 증가나 DB 부하 문제가 생기면 정책 및 pair manifest 변경을 함께 되돌립니다. 기존 중단·owner 확인 로직을 유지하며 운영 장애 내성은 별도 실측이 필요합니다.

## 열린 질문

운영 배포 후 실제 갱신 성공률과 이벤트 루프 정지 분포는 아직 측정하지 않았습니다.

## 성공 기준

- [x] 두 분석 lane이 공통 정책을 읽고 pair manifest와 일치합니다.
- [x] 기존 테스트와 정적 검사가 통과합니다.
- [x] 통합 문서와 도표가 새 정책 기준을 표시합니다.

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-10-07, 250건 한도 정리).

- 값: 공통 임대를 TTL 85초 · 갱신 주기 10초로 바꿨다(이전은 APP-873 의 75·15). 사용자가 DB 단절 48초와 복구 대기 여유를 가정해 정한 정책값이다. 갱신 확인 불가 중단 경계(TTL − 주기)는 60초에서 75초가 되고, 첫 SQS 재가시 전에 임대가 끝나는 제약은 유지한다. 실행당 DB 갱신은 분당 4회에서 6회로 늘어난다. DB 단절 지속 시간은 정책 판단을 위한 가정이고 실측치로 취급하지 않는다. 장애 실측 없이 선택한 값이며 운영 내성을 입증한 수치가 아니다.
- 구현: heymoa-ai PR #254, dev `751d93ae`(2026-10-06). `heymoa.yml` 과 짝 manifest `infra/policies/pair.yml` 을 같이 바꿨다. 코드 주석의 「75·15 는 DB 단절 48초(실측)에서 만료 0%」는 「DB 단절과 복구 대기 여유를 둡니다」로 고쳤고, ai 저장소 ADR `docs/decisions/2026-10-05-analysis-run-lease-renewal.md` 에 정정(2026-10-06)과 DB 갱신 부담을 적었다. plan 은 같은 저장소 `docs/issues/APP-914-analysis-lease-budget/plan.md`.
- 운영: 배포했다. 워크플로(운영 설정 검사·마이그레이션·ECS 서비스 안정화·프롬프트 등록)가 모두 통과했고 `heymoa-ai:51` 이 COMPLETED 였다. single 모드(actions run 37390357849).
- 검증: 전체 테스트 4,264 passed · 1 xfailed · 1,685 deselected, Ruff·format·mypy·import-linter 통과, 교차 리뷰 P1·P2 없음. 설계와 달라진 것은 없다.
- 안 한 것: 실제 장애 내성 측정, SQS 속성·생성 상한·drain·서버 만료 변경. 우선순위는 Medium 이었다(운영 장애가 확인된 수정이 아니라 사용자가 정한 복구 여유 조정이다).
- 대체: APP-873 spec 의 TTL 75 · 주기 15 서술을 이 값이 대체한다(그 spec 머리에 정정을 더했다).
