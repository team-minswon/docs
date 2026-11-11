# ai 가 회의록에만 남은 결정·할 일을 승인 사건으로 따라잡아 노트 범위로 검색하게 한다

- 이슈: [APP-1462](https://linear.app/minswon/issue/APP-1462) — 부모 [APP-1368](https://linear.app/minswon/issue/APP-1368), 선행 [APP-1459](https://linear.app/minswon/issue/APP-1459)(변경분 경로·승인 사건), 후속 [APP-1463](https://linear.app/minswon/issue/APP-1463)(MCP 검색)
- 프로젝트: [PRO-68 에이전트 검색과 할 일 관리, 데스크톱 CLI](../../prd.md)
- 영향받는 서비스: heymoa-ai
- 계약 변경: `contracts/specs/openapi3-ai.yml` 에 `POST /internal/v1/meeting-records/search` 추가. 검토용 제안은 [docs/openapi.yaml](docs/openapi.yaml). [`contracts/server-ai.md`](../../../../contracts/server-ai.md) §7 `MEETING_REVIEW_APPROVED` 줄(APP-1459 가 더한다)의 「ai 가 하는 일」과 실패 처리
- 근거 문서: [APP-1459 spec](../APP-1459/spec.md)(변경분 경로·사건 모양) · [APP-1367 spec](../APP-1367/spec.md)(내부 검색 경로·인증·424)
- 읽은 문서: docs `origin/main @ 5c044cf` · heymoa-ai `origin/dev @ 67039a4a` · heymoa-server `pro-68/에이전트-검색과-할-일-데스크톱-CLI @ 18ef8f9d`

## 무엇이 문제인가

외부 에이전트가 「회의록에만 남은 결정·할 일」을 검색으로 찾을 길이 없다. 승인한 회의록 항목 가운데 프로젝트에 반영하지 않은 것은 ai 의 어느 색인에도 없다. APP-1459 가 server 쪽에 변경분 경로와 승인 사건을 만들었지만, ai 는 그 사건을 모르는 `eventType` 으로 보고 WARN 후 지운다. 지식 색인도 회의 분석이 돌 때만 따라잡아, 승인과 다음 분석 사이에는 검색이 낡은 판을 읽는다.

### 지금 코드

| 무엇 | 어디 | 사실 |
|---|---|---|
| 지식 색인 | `project_knowledge_index` · `project_knowledge_versions`(마이그레이션 `0016`) | 키는 `(project_id, item_id)`. 보조 인덱스가 없다 — 검색은 `project_id` 로 좁힌 뒤 전부 잰다. 판 표는 `approval_version`(다 쓴 판)과 `replacing_version`(쓰는 중인 판)을 둔다 |
| 지식 따라잡기 | `ProjectIndexSyncService.catch_up` | 색인 판이 기대 판 이상이면 끝. 아니면 `since` 부터 쪽마다 읽어 쓰고, server 가 판 충돌(409)을 내면 같은 `since` 로 다시(최대 `index_conflict_attempts` = 3). 잠금 없이 `replacing_version` 표시와 단조 증가 `advance_version` 으로 동시 실행을 견딘다. 쪽마다 쓰기 트랜잭션 하나, 임베딩은 그 뒤 따로 |
| 따라잡기를 부르는 곳 | `ProjectCandidateService.collect_targets` | 회의 분석에서만 부른다. 다른 호출자는 없다 |
| 임베딩 | `ProjectKnowledgeDao._fill_embeddings` | 빈 행을 64개씩 `aembed_documents` 로 채운다. 같은 판이면 기존 벡터를 둔다. `candidate_index`(회의 명제 색인)에서 벡터를 가져오는 것은 질의 쪽(`_stored_embeddings`, APP-856)에만 있다 |
| ai 큐 처리기 | `container/lanes.py` `queue_consumer` | `NOTE_DELETED` · `PROJECT_DELETED` · `CHAT_DELETED` 셋. 처리기가 없으면 WARN 후 지우고, 처리기가 던지면 남겨 다시 받고 넘치면 DLQ 다. 가시성 연장은 없다. 지금 서명에 server 클라이언트·정책이 없다 |
| 노트 삭제 | `deleted_note_dao._NOTE_RECORDS` | `note_id` 를 가진 표 목록. 넣으면 삭제·24시간 안전망(`delete_recently_marked`)이 함께 돈다 |
| 프로젝트 삭제 | `deleted_scope_dao.delete_project` | 목록이 아니라 문장이 박혀 있다. 지식 판 표에 삭제 표식(`replacing_version` = 2^63-1)을 남겨 늦은 쓰기를 막는다 |
| 내부 검색 | `search_router` · `InternalSearchService` | 경로 넷, 토큰 필수, 400·401·424. 지식 검색은 `find_scores` 의 표면형(`similarity`)·의미(코사인) 두 축을 `fuse_axes` 로 합친다. `limit` 은 `InternalSearchPolicy`(기본 10, 상한 30) |
| server 읽기 | `infrastructure/server/knowledge_request.get_knowledge` | 경로가 `/internal/v1/projects/{id}/knowledge/{suffix}` 로 박혀 있다. 오류 옮김(`to_knowledge_failure`)과 재시도는 그대로 쓸 수 있다 |

**이슈 본문과 다른 사실 하나.** 이슈는 「표면형·벡터 인덱스는 지식 색인과 같은 종류」라고 적었지만 지식 색인에는 그런 인덱스가 없다. 이 spec 은 범위로 좁히는 인덱스 하나만 둔다(2절).

## 이렇게 만든다

```mermaid
sequenceDiagram
    participant Q as SQS heymoa-ai
    participant H as MEETING_REVIEW_APPROVED 처리기
    participant K as 지식 축 따라잡기
    participant R as 회의록 축 따라잡기
    participant S as heymoa-server
    Q->>H: {projectId, workspaceId, noteId, approvalVersion, approvedBy, approvedAt}
    H->>K: catch_up(approvedBy, projectId, approvalVersion)
    K->>S: GET .../knowledge/changes?since=
    H->>R: catch_up(approvedBy, projectId, approvalVersion)
    R->>S: GET .../meeting-records/changes?since=
    Note over H: 두 축을 다 시도한 뒤<br/>일시 실패가 있으면 던져 다시 받는다
```

### 정한 것

| # | 결정 | 버린 안 |
|---|---|---|
| F1 | server 가 「프로젝트 없음」이나 「승인자가 멤버 아님」으로 답하면 기록하고 메시지를 지운다(사용자 결정). 다음 승인 사건이 그 프로젝트를 메운다 | 재시도 뒤 DLQ(APP-1459 spec 의 실패 표): 프로젝트 삭제라는 정상 흐름에서도 DLQ 가 쌓여 경보가 시끄럽다 |
| F2 | 검색 결과 항목에 `rank` 를 싣는다(사용자 결정) | 순서만: APP-1367 의 네 경로와 모양이 갈려 server 가 따로 다뤄야 한다 |
| F3 | 색인은 검색에 필요한 것만 둔다 — 항목 ID·판·노트·내용·벡터 | 지식 색인 칸 전부(담당·기한·근거): 화면에 보일 값은 server 가 정본에서 읽는다. ai 가 담당 이름을 더 들고 있을 이유가 없다 |
| F4 | 축마다 판을 따로 둔다 | 지식 판 표 하나에 축을 섞기: 한 축의 실패가 다른 축의 판을 틀리게 한다(APP-1459 와 같은 이유) |

### 1. 사건 처리기

- `queue_consumer` 처리기 표에 `MEETING_REVIEW_APPROVED` 를 더한다. 처리기 생성에 server 클라이언트·정책·두 축 따라잡기가 필요해 `queue_consumer` 의 서명을 넓힌다.
- **페이로드를 엄격히 읽는다**(`note_deletion._parse` 와 같다). `projectId`·`workspaceId`·`noteId`·`approvedBy` 는 TSID, `approvalVersion` 은 0 이상 정수(`type(v) is int`), `approvedAt` 은 시간대 있는 ISO-8601 이다. 어긋나면 `ValueError` 로 남겨 DLQ 로 보낸다 — 계약 위반은 사람이 봐야 한다.
- 읽기 주체는 `KnowledgeReaderDto(workspaceId, requestedBy = approvedBy)` 다.
- **두 축을 다 따라잡는다.** 지식 축은 지금 `ProjectIndexSyncService.catch_up` 을 그대로 부르고(회의 분석 밖에서 부르는 첫 자리), 회의록 축은 2절의 새 따라잡기를 부른다. 기대 판은 둘 다 사건의 `approvalVersion` 이다.
- **한 축이 실패해도 다른 축은 시도한다.** 실패를 모아 둘 다 끝난 뒤 판정한다.
  - 둘 다 성공하거나 이미 그 판이면 처리 완료(메시지 삭제).
  - `NOT_FOUND`(프로젝트 없음)는 INFO, `ACCESS_DENIED`(승인자가 멤버가 아니거나 워크스페이스 없음)는 WARN 으로 남기고 그 축은 완료로 본다(F1).
  - 그 밖(`CONFLICT` 재시도 소진, `UNAVAILABLE`, `INVALID_RESPONSE`, 임베딩 실패)은 던져 메시지를 남긴다. 두 축은 판 비교로 멱등이라 다시 받아도 같은 결과다.
- 처리 로그는 `projectId`·`noteId`·`approvalVersion`·축마다 결과·지연 ms 를 INFO 한 줄로 남긴다. 본문은 싣지 않는다.

### 2. 회의록 색인과 따라잡기

**표(마이그레이션 `0033`).**

- `meeting_record_index`: `project_id`·`item_id`(키), `note_id`, `revision`, `content`, `embedding Vector(1536)`, `embedding_model`.
- `meeting_record_versions`: `project_id`(키), `approval_version`, `replacing_version`. 지식 판 표와 같은 모양과 같은 의미다.
- 인덱스는 `ix_meeting_record_index_note(note_id)` 하나다. 검색은 늘 노트 ID 로 좁히고, 승인한 회의의 회의록 전용 항목은 회의마다 많아야 수십 개다. `candidate_index` 가 같은 이유로 trgm·HNSW 를 지웠다(`0021`). 표면형·벡터 인덱스는 좁힌 뒤 행 수가 문제가 될 때 다시 본다.
- `docs/design/erd.md` 에 두 표를 적는다.

**따라잡기 `MeetingRecordIndexSyncService.catch_up(reader, project_id, expected_version)`.**

- 규칙은 지식 축과 같다. 색인 판이 기대 판 이상이면 끝이고, 아니면 `since` = 색인 판부터 쪽마다 읽어 쓰며, 판 충돌이면 같은 `since` 로 다시(같은 정책 값 `index_conflict_attempts`), 마지막 쪽의 `approvalVersion` 으로 판을 올린다. 다른 따라잡기가 더 높은 판을 쓰는 중이면 쓰지 않고 끝낸다(`replacing_version`). 같은 알고리즘을 두 축이 함께 쓰게 할지(공통 코드로 뽑기)는 plan 이 정한다.
- 변경분에 `ended` 가 없다(회의록 전용 항목은 노트 삭제로만 사라진다). 쓰기는 `(project_id, item_id)` 로 넣거나 판이 같거나 높을 때만 고친다. 같은 판이면 벡터를 둔다.
- **server 읽기.** `get_knowledge` 의 경로 조립을 넓혀 `meeting-records/changes` 도 부르게 한다. 오류 옮김·재시도·`workspaceId`/`requestedBy` 매개변수·쪽 크기 100 은 지식 변경분과 같다. 응답 본문은 `{approvalVersion, items[], hasMore, nextCursor}` 이고 `hasMore` 와 `nextCursor` 가 어긋나면 `INVALID_RESPONSE` 다. 담당·기한·근거는 받아도 쓰지 않는다(F3).

**임베딩.**

- 쓰기 트랜잭션 뒤 빈 벡터를 채운다(지식 축과 같은 묶음 크기 64).
- **같은 노트의 명제 벡터를 먼저 가져온다.** `candidate_index` 에서 `note_id` 와 `content` 가 같고, `embedding_model` 이 지금 모델과 같고, 벡터가 있는 행이면 그 벡터를 쓴다(`ix_candidate_index_note` 로 좁힌다). AI 가 제안한 문구를 사람이 그대로 승인한 항목이 여기 걸린다. 나머지만 새로 산다.
- 내용이 바뀐 사이 벡터가 늦게 오면 쓰지 않는다(`content` 가 같을 때만 갱신, 지식 축과 같다).

### 3. 삭제

- **노트 삭제.** `meeting_record_index` 레코드를 `_NOTE_RECORDS` 에 넣는다. `NOTE_DELETED` 처리와 24시간 안전망이 그 노트의 행을 함께 지운다. 따라잡기가 노트 삭제 직전에 읽은 쪽을 늦게 쓰는 경합도 안전망이 줍는다(지금 다른 표와 같은 수준).
- **프로젝트 삭제.** `delete_project` 에 두 문장을 더한다 — `meeting_record_versions` 에 지식 판 표와 같은 삭제 표식을 남기고, 그 프로젝트의 `meeting_record_index` 행을 지운다. 늦게 끝난 따라잡기는 표식 때문에 쓰지 못한다.

### 4. 검색 경로

`POST /internal/v1/meeting-records/search` — 모양은 [docs/openapi.yaml](docs/openapi.yaml).

- 요청은 APP-1367 의 `NoteScopedSearchRequest`(`query`, `noteIds` 1개 이상, `limit`)를 그대로 쓴다. 범위는 받은 노트 ID 그대로이고 넓히지 않는다. 그 노트가 멤버에게 허용된 것인지는 server(APP-1463)가 정한다.
- 응답은 `{items: [{rank, noteId, itemId, revision}]}` 이다(F2). 본문은 싣지 않는다 — server 가 정본(`get_meeting_record` 와 같은 읽기)에서 지금 내용을 붙인다.
- 순위는 지식 검색과 같은 방식이다. 범위 안 행마다 표면형(`similarity(content, query)`)과 의미(질의 벡터와 코사인)를 재고 `fuse_axes` 로 합친다. 벡터가 아직 없는 행은 의미 축에서 빠진다.
- 토큰 필수(`require_internal_token`), 400(`INVALID_REQUEST`: 빈 질의·빈 범위·`limit` 상한 초과) · 401 · 424(`SEARCH_UNAVAILABLE`: 임베딩·저장소 실패)는 APP-1367 의 네 경로와 같다. `limit` 은 `InternalSearchPolicy` 다.
- 검색 전에 따라잡지 않는다. 지식 검색과 같다 — 승인 직후 사건 처리까지 몇 초는 결과에 없을 수 있다.
- 배치: 경로와 요청 검증은 `presentation/api/v1/search_router.py`, 유스케이스는 `InternalSearchService` 에 메서드 하나, 재는 쿼리는 회의록 색인 DAO 다.

### 5. 계약과 배포 순서

- `openapi3-ai.yml` 에 검색 경로를 더한다. `server-ai.md` §7 의 `MEETING_REVIEW_APPROVED` 줄(APP-1459 미러가 더한다)에 ai 가 하는 일(두 축 따라잡기)과 F1 의 지움 조건을 적는다.
- **미러 시점.** PRO-68 의 계약 미러는 server 와 ai 를 한 docs PR 로 모아 `pro-68` → `dev` 직전에 올린다. 그 전까지 ai 의 계약 대조(`test_contract.py`, `test_server_contract.py`)는 `DOCS_CONTRACT_REF` 를 그 미러 브랜치로 두고 돈다. `test_server_contract.py` 의 `CALLED_PATHS` 에 `meeting-records/changes` 를 더하면 server 계약이 미러되기 전 `origin/main` 에서는 실패하기 때문이다.
- **배포는 ai 가 먼저다.** server 의 사건 발행과 채우기 마이그레이션(APP-1459)이 ai 처리기보다 먼저 나가면 사건이 WARN 후 사라진다. ai `pro-68` → `dev` 와 배포를 server `pro-68` → `dev` 앞에 둔다.

## 무엇을 포기했나

| 대안 | 왜 안 골랐나 |
|---|---|
| 회의록 항목을 지식 색인에 섞고 열 하나로 가른다 | 지식 축의 `ended`·판·프로젝트 분석 입력에 회의록 전용 항목이 섞인다. 축을 나누면 판도 실패도 따로다(F4) |
| 사건마다 그 노트의 항목만 읽는 노트 단위 경로 | server 경로가 하나 더 생긴다. 프로젝트 판으로 따라잡으면 지식 축과 같은 규칙이고 놓친 사건도 다음 사건이 메운다(APP-1459 에서 버렸다) |
| 영구 실패도 재시도 뒤 DLQ | F1 |
| 지식 색인처럼 담당·기한·근거까지 저장 | F3 |
| 처음부터 trgm·HNSW 인덱스 | 노트 ID 로 좁힌 행 수가 작아 쓰이지 않는다. `0021` 이 같은 인덱스를 쓰이지 않아 지웠다 |
| 검색 전에 따라잡기 | 검색 지연에 server 왕복이 붙고, 검색이 server 장애를 옮겨 받는다. 지식 검색도 하지 않는다 |
| 처리기에 가시성 연장 | 지금 `SqsConsumer` 에 없다. 따라잡기는 멱등이라 늦게 끝나 다시 받아도 결과가 같다. 큰 프로젝트의 첫 채우기가 가시성을 넘는지는 plan 에서 잰다 |

## 범위 밖

- MCP 검색 도구와 범위(허용 노트) 판정 — [APP-1463](https://linear.app/minswon/issue/APP-1463)
- 인앱 챗봇이 이 축을 검색하는 것 — 챗봇은 검토본 읽기로 닿는다. 붙일지는 후속으로 정한다
- 검토 전 항목의 색인 — 사람이 검토한 항목만 낸다
- 검색 품질 조정(가중치·문턱) — APP-1367 과 같은 선
- 회의 분석의 지식 축 따라잡기 — 그대로 둔다. 사건 처리기가 하나 더 부를 뿐이다

## 어떻게 실패하나

| 실패 | 감지 | 영향 | 되돌리기 |
|---|---|---|---|
| server 의 사건 발행·채우기가 ai 처리기보다 먼저 나간다 | ai WARN 「처리기가 없는 eventType」 | 그 사건과 채우기가 사라진다 | APP-1459 의 채우기 INSERT 를 한 번 더 돌린다. 배포 순서(5절)가 막는다 |
| 승인자가 처리 전에 떠났거나 프로젝트가 지워졌다 | 처리 로그 WARN·INFO | 그 사건의 따라잡기가 빠진다 | 다음 승인 사건이 `since` 부터 메운다. 프로젝트 삭제면 `PROJECT_DELETED` 가 표식으로 막는다 |
| server·임베딩 일시 장애 | 처리기 실패 로그 · 큐 재수신 · DLQ | 따라잡기가 늦는다 | 재수신이 같은 `since` 부터 다시 한다. 벡터 없이 쓴 행은 다음 실행이 채운다 |
| 큰 프로젝트의 첫 채우기가 가시성 시간을 넘는다 | 같은 메시지의 중복 처리 로그 | 같은 쪽을 두 번 읽고 쓴다 | 판 비교로 결과가 같다. 잦으면 처리기에 가시성 연장을 더한다 |
| 노트 삭제 직전에 읽은 쪽을 늦게 쓴다 | 없다 | 지운 노트의 항목이 잠시 검색된다 | 24시간 안전망이 지운다. server 가 범위에서 그 노트를 빼므로 외부로는 나가지 않는다 |
| 회의록 축 검색을 쓸 수 없다 | 424 `SEARCH_UNAVAILABLE` | 이 경로만 실패한다 | 다음 호출이 다시 한다 |

못 되돌리는 지점은 없다. 색인은 server 원본에서 `since=0` 으로 다시 만들 수 있는 사본이고, 마이그레이션은 표를 더하기만 한다.

## 이 spec 이 바꾸는 앞선 결정

- APP-1459 spec 「어떻게 실패하나」의 「사건의 `approvedBy` 가 처리 시점에 멤버가 아니다 → 재시도 뒤 DLQ」를 F1(기록하고 지움)로 바꾼다.

## 열린 질문

- 없습니다. 영구 실패 처리(F1)와 `rank`(F2)는 사용자가 정했다.

## 다 됐다고 판단하는 기준

- [ ] `MEETING_REVIEW_APPROVED` 하나로 지식 색인과 회의록 색인이 그 판까지 따라잡힌다. 같은 사건을 두 번 받아도 두 표의 행 수가 같다
- [ ] 회의록 변경분 따라잡기 도중 판 충돌이 나면 처음부터 다시 읽고, 재시도를 다 쓰면 메시지가 남는다
- [ ] server 가 프로젝트 없음·접근 거절로 답하면 메시지가 지워지고 로그가 남는다. 페이로드가 계약과 다르면 메시지가 남는다
- [ ] 같은 노트 명제와 내용이 같은 항목은 임베딩을 새로 부르지 않는다
- [ ] `NOTE_DELETED` 뒤 그 노트의 회의록 색인 행이 0이고, `PROJECT_DELETED` 뒤 그 프로젝트의 행이 0이며 늦은 따라잡기가 쓰지 못한다
- [ ] 범위 밖 `noteIds` 의 항목은 검색 결과에 없고, 토큰 없음 401 · 빈 범위 400 · 임베딩 실패 424 다
- [ ] `uv run ruff check . && uv run ruff format --check . && uv run mypy && uv run lint-imports --cache-dir .cache/import-linter && uv run pytest` 통과, 계약 대조(`test_contract.py`·`test_server_contract.py`)가 미러 브랜치에 대해 통과

---

<!--
규약
- 날짜를 쓰지 않는다. git이 안다.
- 상태·담당·진행률을 쓰지 않는다. Linear이 정본이다.
- 계약 스키마를 베끼지 않고 가리킨다. docs/contracts/ 가 정본이다.
- 구현 코드 블록을 쓰지 않는다. 그건 plan과 코드의 몫이다.
-->

---

## Linear 원문 보존 (2026-11-11)

갱신: 2026-11-11

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1462/회의록-항목-색인-축-승인-사건-따라잡기-검색-경로)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
## 제품 결과

server 가 외부 에이전트 대신 「회의록에만 남은 결정·할 일」을 의미·표면형으로 검색할 수 있다. 회의 최종 검토가 끝나면 이 색인과 승인 지식 색인이 바로 따라잡힌다.

## 왜 필요한가

ai 의 검색 대상은 전사·명제·안건·승인 지식 넷이고(<issue id="21ce7af1-301f-4d43-898e-53fd8574e0ad" label="APP-1367" href="https://linear.app/minswon/issue/APP-1367/에이전트-검색-내부-경로-허용-범위-검색-내부-요청-인증" />), 회의록 전용 항목은 어디에도 색인돼 있지 않다. 승인 지식 색인은 회의 분석이 돌 때(`ProjectCandidateService.collect_targets`)만 따라잡아 검색이 낡은 판을 읽는다.

## 하는 것

- [ ] `meeting_record_index`(지식 색인 칸 + `note_id`)·`meeting_record_versions` 테이블과 마이그레이션. 표면형·벡터 인덱스는 지식 색인과 같은 종류. 판은 지식 색인과 따로 둔다
- [ ] `MeetingRecordIndexSyncService.catch_up`: <issue id="8a3853dd-ba29-4560-adbe-1abe9011f9f6" label="APP-1459" href="https://linear.app/minswon/issue/APP-1459/회의록-항목-변경분-내부-경로와-회의-승인-사건" /> 의 `meeting-records/changes` 경로를 판 고정·충돌 재시작·멱등 규칙으로 따라잡는다(`ProjectIndexSyncService` 와 같은 규칙)
- [ ] `queue_consumer` 처리기 표에 `MEETING_REVIEW_APPROVED`: 페이로드를 엄격히 검사하고(`note_deletion._parse` 처럼) 회의록 색인과 지식 색인을 따라잡는다
- [ ] 임베딩: 내용이 같으면 `candidate_index` 의 벡터를 다시 쓰고, 다른 것만 새로 산다
- [ ] 삭제: `deleted_note_dao._NOTE_RECORDS` 에 넣고 `PROJECT_DELETED` 정리(`deleted_scope_dao`)에도 넣는다
- [ ] `POST /internal/v1/meeting-records/search {query, note_ids, limit}` → `[{note_id, item_id, revision}]`. 내부 인증 필수, 응답 400·401·424. 표면형·의미 축을 `fuse_axes` 로 합치고 `limit` 은 `InternalSearchPolicy` 를 쓴다
- [ ] 경로·사건 소비를 docs `contracts/`(`openapi3-ai.yml`·`server-ai.md`)에 반영한다

## 안 하는 것

* 인앱 챗봇이 이 축을 검색하는 것 — 챗봇은 검토본 읽기로 닿는다. 붙일지는 후속으로 정한다
* 검토 전 항목 색인 — 외부에는 사람이 검토한 항목만 낸다

## 완료 기준

- [ ] 사건 하나로 두 색인이 그 판까지 따라잡힌다. 같은 사건을 두 번 받아도 행 수가 같다
- [ ] `NOTE_DELETED` 뒤 그 노트의 회의록 색인 행이 0이다
- [ ] 범위 밖 `note_ids` 의 항목은 검색 결과에 없다
- [ ] `uv run ruff check . && uv run mypy && uv run lint-imports --cache-dir .cache/import-linter && uv run pytest` 통과, `test_contract.py` 통과

## 의존 관계

* 선행: [APP-1459](<https://linear.app/minswon/issue/APP-1459/%ED%9A%8C%EC%9D%98%EB%A1%9D-%ED%95%AD%EB%AA%A9-%EB%B3%80%EA%B2%BD%EB%B6%84-%EB%82%B4%EB%B6%80-%EA%B2%BD%EB%A1%9C%EC%99%80-%ED%9A%8C%EC%9D%98-%EC%8A%B9%EC%9D%B8-%EC%82%AC%EA%B1%B4>)
* 후속: <issue id="fa7ae219-3061-4ae4-8162-2c1d2a8f2a80" label="APP-1463" href="https://linear.app/minswon/issue/APP-1463/mcp-검색-도구-전사-명제-안건-지식-회의록-항목" />

## 관련 문서

* PRD: docs `projects/PRO-68-에이전트-검색과-할-일-데스크톱-CLI/prd.md`
* 검색 내부 경로: docs `projects/PRO-68-에이전트-검색과-할-일-데스크톱-CLI/spec/APP-1367/spec.md`
```

### Linear 댓글 원문

#### 댓글 8e7cd087-45f0-48bd-918b-29fc96b5a799

```json
{
  "id": "8e7cd087-45f0-48bd-918b-29fc96b5a799",
  "attachments": [],
  "createdAt": "2026-10-27T17:22:01.441Z",
  "updatedAt": "2026-10-27T17:22:01.405Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "9fc83db1-4485-4e07-8473-a56682c5e20e",
    "name": "한지원"
  },
  "onBehalfOf": null
}
```

```markdown
PR: https://github.com/team-minswon/heymoa-ai/pull/292 (heymoa-ai `pro-68` 에 `95671296` 으로 병합)

**된 것**
- 회의록 항목 색인 표 둘(`meeting_record_index`·`meeting_record_versions`, 마이그레이션 `0033`)과 저장소를 더했습니다. 같은 노트의 명제와 문장·모델이 같으면 그 임베딩을 다시 씁니다.
- `MEETING_REVIEW_APPROVED` 처리기를 큐 소비자에 더했습니다.
  - 사건 하나로 지식 색인과 회의록 색인을 그 승인 판까지 따라잡습니다. 지식 색인이 회의 분석 때만 따라잡던 문제도 같이 풀립니다.
  - 한 색인이 실패해도 다른 색인은 끝까지 따라잡습니다.
  - 프로젝트 없음·승인자 멤버 아님은 기록하고 메시지를 지웁니다. 그 밖의 실패는 메시지를 남겨 다시 받습니다.
- 노트를 지우면(24시간 안전망 포함) 그 노트의 회의록 행이 함께 지워집니다. 프로젝트를 지우면 회의록 판 표에도 삭제 표식이 남아, 늦게 끝난 따라잡기가 쓰지 못합니다.
- `POST /internal/v1/meeting-records/search` 를 더했습니다. 받은 노트 범위의 항목을 표면형·의미 두 축으로 재서 합치고, 결과마다 `rank·noteId·itemId·revision` 을 싣습니다.
- 검증: 검사 넷과 전체 pytest(통합 포함) 5437 passed. Codex 교차 리뷰는 전체 범위로 세 번 돌렸고, 1회차 P1 하나를 고친 뒤 2·3회차는 P1·P2 0건이었습니다.

**안 된 것**
- 짝 검사(`pair`)는 돌리지 않았습니다. server 의 변경분 경로와 승인 사건이 server `pro-68` 에만 있어 로컬 server 이미지로는 닿지 않습니다. `pro-68` → `dev` 뒤 짝 검사로 확인해야 합니다.
- docs 계약 미러(`openapi3-ai.yml` 검색 경로, `server-ai.md` §7 「ai 가 하는 일」)는 PRO-68 미러 PR 에서 server 와 함께 올립니다.
- **배포 순서**: ai 를 server `pro-68` → `dev` 보다 먼저 배포해야 합니다. 처리기가 없으면 승인 사건이 WARN 후 지워집니다.

**설계와 달라진 것**
- 리뷰 1회차 P1 로 실패 분류를 하나 더했습니다. 내부 토큰이 틀려 server 가 401 을 주면 이전에는 「승인자가 멤버 아님」과 같은 `ACCESS_DENIED` 로 옮겨져 사건이 지워졌습니다. 이제 401 은 새 실패 `UNAUTHORIZED` 로 갈라 메시지를 남깁니다. 403 은 채팅·벤치마크가 권한 거절로 쓰고 있어 `ACCESS_DENIED` 그대로 둡니다.
- spec 5절의 「미러 전까지 `DOCS_CONTRACT_REF` 를 미러 브랜치로」는 필요 없었습니다. 계약 대조 시험이 계약에서 구현 방향만 보기 때문입니다.
- 저장 규칙(`persistence.md`)은 벡터 검색 표에 ANN 인덱스를 함께 만들라고 하지만, 이 표는 만들지 않았습니다. 검색이 늘 노트로 먼저 좁히고, `candidate_index` 가 같은 모양에서 같은 인덱스를 지운 전례(`0021`)가 있습니다. plan 에 규칙의 예외로 적었습니다.
```

#### 댓글 1b35e616-ffac-4fc2-99a5-019a587abfb7

```json
{
  "id": "1b35e616-ffac-4fc2-99a5-019a587abfb7",
  "attachments": [],
  "createdAt": "2026-10-27T11:45:50.502Z",
  "updatedAt": "2026-10-27T11:45:50.477Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "9fc83db1-4485-4e07-8473-a56682c5e20e",
    "name": "한지원"
  },
  "onBehalfOf": null
}
```

```markdown
착수합니다. spec: docs `projects/PRO-68-에이전트-검색과-할-일-데스크톱-CLI/spec/APP-1462/spec.md` (#308)

- 브랜치: `feat/app-1462/meeting-record-index` ← heymoa-ai `pro-68/에이전트-검색과-할-일-데스크톱-CLI`
- 순서: plan(`docs/issues/APP-1462-meeting-record-index/plan.md`) → 색인 표·DAO·따라잡기 → 승인 사건 처리기·삭제 → 검색 경로 → 검사 넷·계약 대조
- 계약 대조는 docs 미러 전이라 `DOCS_CONTRACT_REF` 를 미러 브랜치로 두고 돌립니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1462",
  "uuid": "401b1a0c-e0f1-4add-b34c-5b3e8d15c42c",
  "title": "회의록 항목 색인 축 — 승인 사건 따라잡기 · 검색 경로",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1462/회의록-항목-색인-축-승인-사건-따라잡기-검색-경로",
  "gitBranchName": "feature/app-1462-회의록-항목-색인-축-승인-사건",
  "createdAt": "2026-10-27T05:47:32.477Z",
  "updatedAt": "2026-10-27T20:10:57.099Z",
  "archivedAt": null,
  "completedAt": "2026-10-27T17:21:25.618Z",
  "startedAt": "2026-10-27T11:16:34.554Z",
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [
    "heymoa-ai"
  ],
  "attachments": [
    {
      "id": "074590de-1cf2-41fc-a5a3-8f25874dd142",
      "title": "[PRO-68] 회의록 항목 색인 — 승인 사건 따라잡기와 검색 경로 (APP-1462)",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-ai/pull/293"
    },
    {
      "id": "4b10336b-e6e5-4d31-8896-cb7cd374e343",
      "title": "[APP-1462] 회의록 항목 색인 — 승인 사건 따라잡기와 검색 경로",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-ai/pull/292"
    },
    {
      "id": "4ab2d584-a49c-4253-ab73-bb57b37614c1",
      "title": "[APP-1462] 회의록 항목 색인 축 — 승인 사건 따라잡기 · 검색 경로 설계",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/308"
    }
  ],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "1a84957b-42f3-41b0-a825-cb56849ce7b3",
        "name": "Backlog",
        "type": "backlog"
      },
      "startedAt": "2026-10-27T05:47:32.477Z",
      "endedAt": "2026-10-27T11:16:34.578Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-27T11:16:34.578Z",
      "endedAt": "2026-10-27T11:45:00.814Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-27T11:45:00.814Z",
      "endedAt": "2026-10-27T11:45:49.328Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-27T11:45:49.328Z",
      "endedAt": "2026-10-27T17:21:25.651Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-27T17:21:25.651Z",
      "endedAt": null
    }
  ],
  "createdBy": "한지원",
  "createdById": "9fc83db1-4485-4e07-8473-a56682c5e20e",
  "assignee": "한지원",
  "assigneeId": "9fc83db1-4485-4e07-8473-a56682c5e20e",
  "project": "[PRO-68] 에이전트 검색과 할 일 관리",
  "projectId": "7dfed331-6859-4de2-8345-4b5082d67f42",
  "parentId": "APP-1368",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "06b3aa48-7203-4d2b-8bcc-a165d490a987",
  "relations": {
    "blocks": [
      {
        "id": "APP-1463",
        "title": "MCP 검색 도구 — 전사 · 명제 · 안건 · 지식 · 회의록 항목"
      }
    ],
    "blockedBy": [
      {
        "id": "APP-1459",
        "title": "회의록 항목 변경분 내부 경로와 회의 승인 사건"
      }
    ],
    "relatedTo": [
      {
        "id": "APP-1367",
        "title": "에이전트 검색 내부 경로 — 허용 범위 검색 · 내부 요청 인증"
      },
      {
        "id": "APP-1460",
        "title": "MCP 읽기 도구 확장 — 회의록 항목 · 회의 상세 · 회의 간 연결 · 회의 요약 · 안건 · 할 일 조건"
      }
    ],
    "duplicateOf": null
  }
}
```
