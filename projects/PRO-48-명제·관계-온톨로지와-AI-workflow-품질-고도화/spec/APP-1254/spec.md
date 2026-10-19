# 회의 삭제 후 관계 격리와 재연결 적용

> 삭제한 회의의 근거가 과거 연결을 통해 다시 노출되지 않게 하고 생존 근거로 검증한 관계만 적용한다.

- 갱신: 2026-10-19
- 이슈: [APP-1254](https://linear.app/minswon/issue/APP-1254)
- 프로젝트: [PRO-48](../../prd.md)
- 영향받는 서비스: heymoa-server
- 계약 변경: 내부 claim-check·결과 callback·식별자만 담는 SQS 이벤트 추가. 아래 계약 제안은 구현 전 검토용이다.
- 근거 계약: [server-ai](../../../../contracts/server-ai.md) · [계약 소유권](../../../../contracts/README.md)
- 읽은 문서: docs `origin/main @ 043c9c9`

## 문제

회의 연결은 독립된 edge 행이 아니라 최근 성공한 분석 callback에서 조립한다. 새 분석의 대기·실패 때 과거 성공 결과를 사용한다. 회의 삭제만으로는 생존 회의 사이에 남은 연결의 근거 유효성을 판정할 수 없다. 승인 판만 확인하면 앞선 회의의 안건·명제 변경도 놓친다.

## 설계

삭제 트랜잭션에서 프로젝트를 먼저 잠그고 회의를 잠근다. 삭제 세대를 올리고 영향 연결을 격리하며 재판정 작업과 outbox를 함께 기록한다. 승계된 결정·할 일은 프로젝트 소유로 보존하고 삭제 회의의 출처·발화 인용은 제거한다. 격리는 결과가 성공하기 전까지 과거 callback 대체 조회에도 적용한다.

서버는 생존 명제·안건·승계 항목 revision, 원본 분석 requestId, 삭제 세대를 반영한 inputVersion을 발급한다. 작업 입력 안에서만 유효한 linkRef와 expectedFingerprint를 각 기존 연결에 발급한다. 원본 callback requestId·양끝 참조·revision·kind로 역매핑하며 knowledge_relation.id와 구분한다.

입력 조회는 `GET /internal/v1/note-deletion-operations/{operationId}/input`, 결과 전달은 `POST /internal/v1/note-deletion-operations/{operationId}/result`를 사용한다. 기존 내부 인증을 적용한다. 큐에는 본문 대신 operationId를 보낸다. 기존 NOTE_DELETED와 독립적으로 재시도한다. 입력과 결과의 제안 필드는 [검토용 계약](docs/reconnection-contract.json)에 둔다.

결과는 각 기존 연결을 assessments에서 정확히 한 번 KEEP·REMOVE·UNKNOWN으로 판정한다. reasonCode와 reason은 필수다. removeLinks는 REMOVE 판정과 동일한 집합이다. COMPLETED는 UNKNOWN·미판정이 없고 coverage가 완전하며 영향 범위도 검증된 때만 허용한다. PARTIAL·UNKNOWN은 부분 적용 없이 이력만 보관하고 격리를 유지한다. 전체 대체 근거가 없는 SUPERSEDES는 UNKNOWN/PARTIAL_SCOPE로 보류한다.

적용 트랜잭션에서 프로젝트 잠금 아래 입력 토큰·fingerprint·참조 존재·revision·범위를 다시 검증한다. 불일치는 409이며 최신 입력으로 새 operation을 발급한다. 같은 작업·같은 결과의 재전송은 멱등하고 서로 다른 완료 결과는 거절한다. 서버 outbox가 전송 재시도를, AI 소비자가 실행·callback 재시도를 맡으며 실패를 완료로 처리하지 않는다.

영향 범위는 endpoint/proposal revision·evidence ID·원본 callback requestId 및 보관된 근거 의존 참조의 역참조로 만든다. 관계를 근거로 만든 파생 관계는 dependsOnLinks를 보관한다. 순환은 방문 집합으로 끊는다. RRF/ANN 후보나 의미 그래프 이웃을 영향 완전성의 증명으로 쓰지 않는다. 기존 provenance가 불명확하면 supportComplete=false이며 증명 없는 KEEP를 허용하지 않는다.

candidateScopes는 서버가 명시한 source 회의와 target 회의·승계 항목 및 허용 관계 종류의 유한 범위다. candidateCoverageComplete는 이 범위의 모든 scopeRef를 판정했다는 뜻이다. 프로젝트 전체의 모든 가능한 관계를 ANN top-K로 검토했다는 뜻이 아니다. 기존 연결 판정과 새 후보 판정의 coverage를 따로 검증한다.

KEEP와 새 연결은 생존 발화 evidence와 근거 의존 참조를 반환한다. SUPERSEDES의 WHOLE_TARGET은 rationale과 생존 evidence를 함께 반환해야 하며, 부분 대체는 UNKNOWN/PARTIAL_SCOPE로 보류한다. 승인 항목의 종료 상태는 재연결 결과로 자동 변경하지 않는다. 내부 소비 정책은 [실행 계약](docs/consumer-policy.md), 요청·결과·이벤트 구조는 같은 폴더 JSON Schema로 확인한다.

## 검토한 다른 안

- approvalVersion만 비교: 생존 회의 안건·명제 변경을 잡지 못한다.
- 전역 연결 ID 원장 신설: callback 조립 구조에 불필요한 소유 모델을 추가한다.
- 삭제 전후 회의를 무조건 연결: 남은 근거가 없는 관계를 만든다.
- PARTIAL 부분 적용: 누락된 충돌과 대체 범위의 일관성을 보장할 수 없다.

## 범위 밖

회의 원본 삭제는 APP-1251, 캐시 무효화는 APP-1253, AI 판정과 큐 소비는 APP-1255가 담당한다. 공개 REST의 새 재연결 화면은 추가하지 않는다.

## 실패와 되돌리기

UNKNOWN·PARTIAL·실행 실패는 격리를 유지하며 재시도한다. 세대가 뒤처진 결과는 적용하지 않는다. 격리 이력은 진단과 재판정 입력으로 보관하지만 삭제한 회의 본문은 보관하지 않는다. 코드 롤백이 이미 지운 회의·발화를 복구하지는 않으며 복구에는 백업이 필요하다. AI 소비자를 먼저 배포한 후 서버 이벤트 발행을 활성화한다.

## 열린 질문

없습니다. 실험과 제품의 직렬화 대조 및 공동 재현은 아래 성공 기준에서 확인한다.

## 성공 기준

- [ ] 삭제 직후 조회·검색·답변에서 삭제 회의와 그 근거만으로 만든 연결이 나오지 않는다.
- [ ] 승계 결정·할 일은 같은 식별자로 남고 삭제한 회의 출처는 없다.
- [ ] 기존 연결 누락·중복 판정·잘못된 REMOVE 집합·불완전 coverage를 거절한다.
- [ ] 지연 결과·동시 변경·중복 삭제·부분 실패에도 무효 연결이 재노출되지 않는다.
