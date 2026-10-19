# 회의 삭제 영향 연결 판정

> 생존 근거로 모든 기존 연결을 명시적으로 판정하고 불확실한 관계를 완료로 반환하지 않는다.

- 갱신: 2026-10-19
- 이슈: [APP-1255](https://linear.app/minswon/issue/APP-1255)
- 프로젝트: [PRO-48](../../prd.md)
- 영향받는 서비스: heymoa-ai
- 계약 변경: [서버 연계 제안](../APP-1254/docs/reconnection-contract.json)
- 근거 계약: [server-ai](../../../../contracts/server-ai.md)
- 읽은 문서: docs `origin/main @ 043c9c9`

## 문제

실험 v0.1은 관계를 재계산하지만 삭제할 기존 연결을 반환하지 않는다. 복수 충돌 누락, 부분 대체를 전체 SUPERSEDES로 표현하는 문제와 UNKNOWN을 관계 없음 성공으로 반환하는 문제가 확인됐다. 현재 제품 HTTP 삭제·재연결 API는 없다.

## 설계

Server APP-1254의 claim-check 입력과 결과 계약을 사용한다. operationId와 inputVersion을 그대로 반환한다. 기존 연결 각각의 linkRef·expectedFingerprint에 대해 assessments를 정확히 한 번 작성하고 REMOVE와 removeLinks 집합을 일치시킨다. 근거가 없거나 범위가 불명확하면 UNKNOWN을 반환한다. 완전한 기존 연결 판정과 범위 검증이 끝난 때만 COMPLETED를 반환한다. PARTIAL은 부분 적용을 요청하지 않는다.

전체 대상 대체 근거가 없는 SUPERSEDES는 UNKNOWN/PARTIAL_SCOPE다. 생존 회의끼리의 새 관계는 독립된 남은 근거가 있을 때만 제안한다. 실모델 품질 시험과 HTTP 대역 계약 시험을 분리한다. 실험 검증 뒤 제품 큐 소비→claim-check→판정→callback으로 연결하며, 409 결과는 최신 operation으로 재처리한다.

후보 수집은 현재 명제·근거에서 회의 후보와 승계 항목 후보를 모으는 과정이며 삭제 영향 추적과 구분한다. 영향 범위는 서버가 제공한 정확한 근거 역참조만 따른다. 기존 데이터에 근거 provenance가 없으면 supportComplete=false/UNKNOWN을 유지한다. RRF/ANN·그래프 확장 결과로 영향 전체를 찾았다고 선언하지 않는다. 관계 의존 순환은 방문 집합으로 끊고 의미 간선을 추이적으로 합성하지 않는다.

candidateCoverageComplete는 서버 candidateScopes의 scopeRef 전부를 판정한 경우만 참이다. 쌍별 판정은 생존 evidence와 WHOLE_TARGET 근거를 포함하고 upsertLinks는 검토용 제품 JSON Schema의 타입을 따른다. 같은 프로젝트 안의 회의와 승계 항목을 범위로 하며 별도 프로젝트 자동 탐색은 하지 않는다. 실행·오류별 동작은 [소비 정책](../APP-1254/docs/consumer-policy.md)을 따른다.

## 검토한 다른 안

- 재계산 결과만 전달: 기존 연결의 삭제 여부가 암묵적이다.
- 빈 결과를 성공으로 처리: 판단 실패와 관계 없음을 구분하지 못한다.
- 일부 판정만 적용: 누락된 충돌을 정상 완료로 오인한다.

## 범위 밖

APP-1253의 기존 캐시 무효화와 Server의 적용·격리 구현은 수정하지 않는다. 실험 API를 제품 경로로 간주하지 않는다.

## 실패와 되돌리기

실행·모델·callback 실패는 재시도하며 UNKNOWN을 완료로 바꾸지 않는다. 소비자 롤백 시 서버의 격리는 유지한다. 오래된 입력은 새 작업으로 다시 조회한다. 삭제 회의 본문을 재연결 입력으로 재사용하지 않는다.

## 열린 질문

없습니다. 실험과 제품의 직렬화 대조 및 공동 재현은 아래 성공 기준에서 확인한다.

## 성공 기준

- [ ] 복수 충돌 누락·중복 판정·부분 대체가 완료 응답으로 통과하지 않는다.
- [ ] Server와 완료·UNKNOWN·PARTIAL·버전 경합·중복 수신을 공동 재현한다.
