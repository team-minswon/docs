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
