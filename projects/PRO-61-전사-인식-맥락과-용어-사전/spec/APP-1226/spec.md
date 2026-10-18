# 프로젝트 용어 사전을 없애고 워크스페이스 용어를 한 번에 여러 개 추가한다

- 이슈: [APP-1226](https://linear.app/minswon/issue/APP-1226)
- 프로젝트: [PRO-61 전사 인식 맥락과 용어 사전](../../prd.md)
- 영향받는 서비스: heymoa-server (web 은 [APP-1227](../APP-1227/spec.md))
- 계약 변경: 있음 — 프로젝트 용어 경로 2개 제거, `POST /v1/workspaces/{workspaceId}/terms/batch` 추가. 스키마는 `openapi3-server.yml` 이 정본
- 선행: APP-1187

## 무엇이 문제인가

- 사용자 결정(2026-10-18): 용어 사전은 워크스페이스 하나만 둔다. 프로젝트 단계는 관리 화면이 둘이 되고 겹침 처리가 필요해 불편하다. 운영에 프로젝트 용어를 쓰는 사용자는 아직 없다.
- 항목 POST 는 용어 하나씩이라 수십~수백 개를 등록하려면 요청을 그만큼 직렬로 보내야 한다.

## 이렇게 만든다

### 프로젝트 용어 사전 제거

- 지운다: `GET/POST/DELETE /v1/workspaces/{w}/projects/{p}/terms[/{termId}]`, 서비스 3개, `ProjectTerm` 도메인·엔티티·저장소, `TermInWorkspaceException` 과 `TERM_IN_WORKSPACE`(409), 프로젝트 조회의 `inWorkspace`.
- 연결 맥락 조립(`BuildTranscriptionContextHandler`)의 `terms` 는 **참석자 이름 → 워크스페이스 용어** 순이다. 같은 용어는 앞의 것 하나만 남고, 글자 합계 상한은 업체에 보내는 자리가 뒤에서부터 자른다(그대로).
- 마이그레이션 `V20261018_2030__drop_project_terms.sql` 이 `project_terms` 를 DROP 한다. 버리는 데이터는 그 표의 모든 행이고 **되돌릴 수 없다**(SQL 주석에 적었다). `workspace_terms` 는 건드리지 않는다. 먼저 적용된 `V20261018_1704` 는 이름을 옮기지 않았다.

### 일괄 추가

`POST /v1/workspaces/{workspaceId}/terms/batch` 본문 `{ "terms": ["…", …] }`(1~100개), 항상 200.

```json
{ "added":    [{ "termId": "…", "term": "k8s" }],
  "existing": [{ "termId": "…", "term": "Kafka" }],
  "rejected": [{ "term": "Redis", "reason": "LIMIT" }] }
```

- **부분 성공이다.** 항목 POST 와 같은 규칙(앞뒤 공백·제어문자 정리, 대소문자 무시, 멱등)을 목록에 적용하되 **한도를 넘어도 409 로 전체를 막지 않는다.** 일괄 입력은 「들어갈 만큼 넣고 나머지를 알려 주는」 쪽이 맞다 — 200개 가운데 3개가 넘쳤다고 197개를 버리면 사용자가 다시 골라야 한다. 항목 POST 의 409 `TERM_LIMIT_EXCEEDED` 는 그대로다.
- 분류는 입력 순서대로 한다(순수 규칙 `TermBatch`): 빈 항목 → `BLANK`, 40자 초과 → `TOO_LONG`(응답에는 앞 40자만), 입력 안에서 앞에 같은 용어가 있으면 조용히 건너뜀(응답에 싣지 않는다), 이미 사전에 있으면 `existing`(한도를 쓰지 않는다), 새 용어는 남은 자리까지 `added`, 넘치면 `LIMIT`. 사유 enum 은 `LIMIT · TOO_LONG · BLANK` 이고 `ExposedEnumContractTest` 가 값을 지킨다.
- 길이·빈 항목은 요청 전체를 400 으로 막지 않는다 — 요청 크기(1~100개)만 400 이다.
- **동시성**: 워크스페이스 행을 잠근 뒤(`findByIdForUpdate`) 멤버를 확인하고 센다. 한도 직전에 일괄 둘이 동시에 와도 한도를 못 넘고 넘친 쪽은 `LIMIT` 으로 돌려받는다(IT 로 고정).
- 로그는 개수만 남긴다(`requested · added · existing · rejected`). 용어 원문은 남기지 않는다.
- 멤버 전원이 쓴다.

## 시험

- 순수 규칙 `TermBatchTest`(정규화·입력 내 중복·길이 경계·한도), `AddWorkspaceTermsServiceTest`, IT(`AddWorkspaceTermsServiceIT`: 건너뛰기 혼합, 한도 직전 동시 일괄, 멤버 아님), 문서화 시험(`WorkspaceTermBatchDocsTest`), `BuildTranscriptionContextHandlerTest`(워크스페이스 용어만), `ExposedEnumContractTest`.
- `clean openapi3` 경로 수 132 → 131(프로젝트 용어 2 제거, batch 1 추가).

## 완료 기준

- 프로젝트 용어 API·표가 없고, 일괄 추가가 한 요청으로 들어갈 만큼 넣고 나머지를 사유와 함께 돌려준다.
