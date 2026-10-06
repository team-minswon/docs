# 회의 뒤 분석의 요약 먼저 받기 — 누적 콜백 · 두 요청 · 회의 중 관계 원장 · 승인 지식 변경분

> 회의가 끝나면 화자 분리를 기다리지 않고 분석을 요청하고, 요약이 끝나는 즉시 화면에 내보낸다. 회의 안 관계는 회의 중에 서버 원장으로 들어와 실시간으로 보이고, 프로젝트 대비는 뒤따르며, 담당·기한은 화자 분리 뒤 따로 받는다. 결과 본문은 실제 산출물 모양으로 정리하고, 승인 지식은 바뀐 것만 다시 읽는다.

- 이슈: [APP-921](https://linear.app/minswon/issue/APP-921) — 짝 [APP-922](https://linear.app/minswon/issue/APP-922)(heymoa-ai). 흡수: APP-920 · APP-919 · APP-923 · APP-917 의 서버 몫
- 프로젝트: [PRO-48 명제·관계 온톨로지와 AI workflow 품질 고도화](../../prd.md)
- 영향받는 서비스: heymoa-server · heymoa-ai · heymoa-web
- 계약 변경: `contracts/specs/openapi3-ai.yml` 의 `MeetingAnalysisCallback` · `MeetingAnalysisRegion` · `MeetingRelationsBody` · `MeetingRelationBody` · `MeetingSummaryBody` · `MeetingSourceReadBody` · `MeetingAssignmentBody` · `ProjectSnapshotBody` · `ProjectAnalysisCallback` / `openapi3-server.yml` 의 `GET /v1/notes/{noteId}/meeting-review/summary` 응답 칸 삭제 / `contracts/specs/openapi3-server.yml` 의 `GET /v1/notes/{noteId}/analyses/flow` 응답 · `GET /internal/v1/projects/{projectId}/knowledge/relations` 인자 · 새 `GET /internal/v1/projects/{projectId}/knowledge/changes` · 새 `POST`·`GET /internal/v1/notes/{noteId}/relation-events` · 새 `GET /v1/notes/{noteId}/relations` / server `asyncapi.yml` 노트 토픽의 새 메시지 `MeetingAnalysisChanged` · `RelationChanged`
- 근거 계약·ADR: `contracts/specs/openapi3-ai.yml`(owner heymoa-ai, 수기) · `contracts/server-ai.md` §7(회의 분석 큐) · `contracts/README.md` 동기화 방향
- 읽은 문서: docs `origin/docs/pro-48/project-registration @ 340c3bb` · `origin/main @ ed44eb2`

## 문제

회의 뒤 분석은 요청 1건과 종결 콜백 1건으로 끝난다. 그 구조가 요약을 늦게 만들고 쉽게 잃게 한다.

- **화자 분리를 기다린다.** 자동 요청은 회의 종료·봉인·run 반영에 더해 화자 분리 성공까지 갖춰져야 보관된다(`RequestMeetingAnalysisHandler.request`). 화자를 실제로 쓰는 판정은 담당 매핑과 할 일 담당 변경뿐이다(heymoa-ai `relations/assignments.py` · `project_relations.py` 의 `speakers_processed` 분기).
- **가장 느린 영역이 요약을 막는다.** 서버는 종결 콜백만 받는다(`MeetingAnalysisCallbackReader.read` 의 `NOT_TERMINAL`). 요약이 먼저 끝나도 관계·프로젝트 대비·평가가 끝날 때까지 서버에 닿지 않는다.
- **요약이 관계에 묶여 있다.** 계약이 "RELATIONS 가 실패하면 SUMMARY 도 같은 사유로 실패"로 정하고(`MeetingAnalysisRegion` 설명), 서버는 교차 규칙 둘(`SUMMARY_WITHOUT_RELATIONS` · `SUMMARY_RELATION_UNKNOWN`)로 거절한다. 요약 조회는 RELATIONS 가 성공해야 만들어지는 검토본을 요구하고(`GetMeetingReviewSummaryService` 의 `checkNotNull`), 조립은 RELATIONS 결과를 요구한다(`MeetingReviewSummaryFactory`).
- **화면은 폴링으로만 안다.** 흐름 상태는 조회 때 계산되고(`FlowLadder`), 분석 결과를 알리는 노트 토픽 메시지가 없다.
- **쓰이지 않는 일을 한다.** 평가 결과는 서버가 보관만 하고 어디서도 읽지 않는다. 회의 뒤 관계 재판정은 실시간 원장이 이미 판정한 관계를 다시 판정한다.
- **승인 판이 오를 때마다 전체를 다시 읽는다.** 지식 조회의 `approvalVersion` 은 "지금이 N 판인지 확인"이고(`ReadProjectKnowledgeHandler.requireProject`) 변경분 조회가 없다. 사람의 할 일 수정 이력(`project_task_revisions`)에는 판 번호가 없다.

실측(heymoa-ai 세션이 운영 로그로 잼, 노트 하나): 회의 종료 → 화자 분리 완료 → 요청 보관 → 결과까지 약 1분이고, 짧은 회의의 영역별 시간은 요약이 가장 짧다. 숫자는 heymoa-ai 보드 `20-회의분석-설계/06` 에 있고 여기 옮기지 않는다. 긴 회의 표본은 둘뿐이라 일반화하지 않는다.

## 설계

### 흐름

```mermaid
sequenceDiagram
    participant S as server
    participant A as heymoa-ai
    participant W as web
    Note over S: 회의 종료 · 봉인 · run 반영 (화자 분리 안 기다림)
    S->>A: 요청 A (SUMMARY, RELATIONS · 화자 없음)
    A->>S: RUNNING 콜백 [SUMMARY]
    S->>S: 원문 교체 · 첫 콜백이면 검토본 생성
    S-->>W: MeetingAnalysisChanged (커밋 뒤)
    W->>S: GET meeting-review/summary
    A->>S: TERMINAL 콜백 [SUMMARY, RELATIONS]
    S-->>W: MeetingAnalysisChanged (검토 가능)
    Note over S: 화자 분리 성공 + 요청 A 보관됨
    S->>A: 요청 B (ITEM_ENRICHMENT · 화자 있음)
    A->>S: TERMINAL 콜백 [ITEM_ENRICHMENT]
    S-->>W: MeetingAnalysisChanged (담당 제안)
```

### 1. 영역과 요청

| 영역 | 무엇 | 요청 |
|---|---|---|
| `SUMMARY` | 안건 단위 요약 | A |
| `RELATIONS` | 프로젝트 대비(대체 · 할 일 변경)만. 회의 안 관계는 서버 원장에 있다(§9) | A |
| `ITEM_ENRICHMENT` (새 값) | 할 일 명제의 담당 · 기한. 원소 모양은 §4 | B |
| `EVALUATION` | 옛 요청·콜백 읽기 전용. 새로 요청하지 않는다 | — |

- **단계는 `requestedRegions` 가 말한다.** 요청 단계 칸이나 다른 요청을 가리키는 칸을 두지 않는다. 요청 B 는 요청 A 의 결과를 쓰지 않는다 — 담당은 할 일 명제마다 붙는다.
- **요청 A** 는 `read.speakersProcessed=false` 와 `read.speakerSourceSegmentIds=null`, 발화의 화자 칸과 `speakers` 를 비운다. heymoa-ai 는 이 조합을 이미 "화자 정보 없이 분석"으로 처리하고, `speakerSourceSegmentIds` 에 값이 있으면 준비 단계에서 `NEW_SOURCE_REQUIRED` 로 실패한다.
- **요청 B 와 옛 요청**은 화자 분리가 성공했고 출처 줄(`speakerSourceSegmentIds`) 집합이 요청의 전체 발화 ID 집합과 같을 때만 `speakersProcessed=true` 로 보낸다. heymoa-ai 준비 단계가 두 집합이 다르면 실패시키기 때문이다. 매핑 뒤 라벨이 바뀌었거나 전사 줄이 더해진 회의는 화자 처리 전(`false`, `null`)으로 보내 같은 이유로 계속 실패하지 않게 한다(짝 검사 중 heymoa-ai 와 합의).
- **요청 A 계기**: 회의 종료 · 봉인되지 않은 세션 없음 · 진행 중 run 없음 · 종료 경계까지 반영. 지금 조건에서 화자 분리 두 줄을 뺀 것이다. 노트 행 잠금 뒤 재확인으로 한 번만 보관한다(`CaptureMeetingAnalysisRequestHandler.automatic` 과 같은 방식).
- **요청 B 계기**: 화자 분리 성공(`DiarizationCompletedEvent`)과 요청 A 보관 커밋 중 늦은 쪽. 같은 노트 행 잠금 안에서 "화자 분리 성공 · 요청 A 있음 · 요청 B 없음"을 재확인해 한 번만 보관한다. 화자 분리가 실패했거나 잡이 없으면 보내지 않는다.
- **재요청** `POST /v1/notes/{noteId}/analyses`: 요청 A 가 실패했으면 A 를, A 가 검토 가능이고 B 가 없거나 실패했으면 B 를 보낸다. 무엇을 보낼지는 서버가 정하고 경로는 그대로다.
- **프로젝트 대비 자동 재요청**: 판 2 종결 콜백의 RELATIONS 가 실패하면 커밋 뒤 서버가 RELATIONS 하나만 담은 판 2 요청(화자 없음)을 스스로 다시 보낸다. 실시간 관계가 실패한 바퀴를 다음 tick 에 다시 하는 것과 같다. 노트당 상한은 `analysis.relations-retry-attempts`(기본 2)이고, 같은 입력으로는 같은 이유로 실패하는 `INPUT_TOO_LARGE` 는 보내지 않는다. heymoa-ai 는 영역 단위 재시도가 없어 겹치지 않는다(모델 호출 단위 재시도만 있다). 제안과 확정은 RELATIONS 를 요청한 가장 최근 요청의 결과를 읽는다

### 2. 옛 모양과 새 모양 — 판 표시

새 모양(이 spec)과 옛 모양 요청 · 원문이 한동안 섞이고, 원문은 영구 보관이라 옛 모양 읽기는 계속 남는다. 무엇이 어느 모양인지를 내용에서 짐작하지 않는다 — 평가 영역 유무 같은 단서는 평가 제외가 먼저 나가면 틀린다.

- 요청 본문과 콜백 본문에 각각 모양 판(`schemaVersion`)을 둔다. 없으면 옛 모양, `2` 면 이 spec 의 모양이다
- **콜백은 자기 모양을 스스로 말한다.** 서버는 받은 콜백과 저장 원문을 그 원문의 `schemaVersion` 으로 읽는다. 요청 행에는 모양 칼럼을 두지 않는다
- **heymoa-ai 는 늘 새 모양으로 답한다.** 옛 모양 요청(판 없음)이 와도 SUMMARY · RELATIONS 는 새 모양으로 싣고, 요청에 `EVALUATION` 이 있으면 실패 사유로 닫는다. 그래서 heymoa-ai 는 옛 출력 코드를 남기지 않는다. 서버는 옛 모양 요청에 새 모양 콜백이 와도 받는다 — 요청한 영역 목록은 요청 행의 것과 맞추고, 모양은 콜백의 판으로 읽는다
- 요청 본문의 판은 heymoa-ai 가 입력 모양(죽은 칸 유무 · 화자 칸)을 고르는 데 쓴다
- 회의 안 관계를 어디서 읽을지는 모양 판이 아니라 원장 사건 유무로 정한다(§9)

### 3. 콜백 — 누적 교체

경로는 그대로(`POST /internal/v1/callbacks/meeting-analyses/{requestId}`)이고 의미만 넓힌다.

| 규칙 | 내용 |
|---|---|
| 상태 | `status` 는 `RUNNING` · `TERMINAL`. 콜백에 `ACCEPTED` 는 없다 |
| 실리는 영역 | `RUNNING` 은 **정해진 영역만**, 하나 이상. `TERMINAL` 은 지금처럼 요청한 영역 전부. 영역마다 이름이 붙어 순서는 보지 않고 같은 영역이 두 번 오면 안 된다(짝 검사에서 ai 가 고정 순서로 싣는 것이 드러나 순서 조건을 뺐다). 계약에 `PENDING` 영역 본문은 없다 |
| 실행 묶음 | 같은 요청의 콜백끼리 `runId` · `inputVersion` 이 같다(`MeetingAnalysisRequest.bindExecution` 이 이미 막는다) |
| 교체 | 정해진 영역 집합이 커졌거나 같은 집합에서 `RUNNING` → `TERMINAL` 이면 저장한 원문을 교체한다 |
| 무시 | 집합과 상태가 같거나, 부분집합이거나, `TERMINAL` 뒤 `RUNNING` 이면 204 로 아무것도 바꾸지 않는다 |
| 충돌 | 이미 정해진 영역의 내용이 다르면 409. 비교는 양쪽을 같은 방식으로 트리로 읽어서 한다 |
| 불변 보장 | 한 번 콜백에 실린 영역은 같은 `runId` 안에서 바뀌지 않는다. 보장은 송신자(heymoa-ai)가 한다 — 끊긴 실행을 이어받을 때 정해진 영역을 다시 만들지 않고 재사용한다 |
| 상한 | 분석 상한(`AnalysisProperties.requestTimeout`)은 `TERMINAL` 기준이다. `RUNNING` 은 상한을 늘리지 않는다 |

원문은 요청 행 한 칸(`MeetingAnalysisRequest.callbackBody`)에 그대로 둔다.

**거절은 이미 저장한 원문을 지우지 않는다.** 뒤 콜백이 계약 위반(400)으로 거절되면 거절을 기록하되(`MeetingAnalysisRequest.reject`) 저장된 원문은 그대로 두고, 그 요청은 더 받지 않는다. 이미 화면에 나간 요약이 뒤 영역의 위반 때문에 사라지지 않게 하려는 것이다. 정해진 영역이 없는 채로 거절되면 지금처럼 분석 실패다. 영역별 결과 테이블은 만들지 않는다(검토한 다른 안).

### 4. 결과 본문을 실제 산출물 모양으로 — 억지로 지키던 옛 모양 정리

지금 계약의 결과 본문은 옛 "관계 묶음" 설계를 지키느라 heymoa-ai 의 실제 산출물을 그 모양에 끼워 맞춘다. 요청 모양을 바꾸는 김에 새 요청부터 실제 모양으로 바꾼다. 서버는 저장된 옛 원문을 지금처럼 읽는다(옛 모양 읽기는 플래그를 켜고 옛 요청이 다 끝난 뒤에도 남긴다 — 원문은 영구 보관이다).

**SUMMARY — 안건 단위.** heymoa-ai 안건 요약의 실제 산출물(`application/dto/meeting_analysis/agenda.py`)을 그대로 싣는다.

- 회의 전체: `headline`, `decisions[]`(결정 종합 문장)
- 안건마다 `sections[]`: `ordinal` · `title` · `agenda`(AGENDA 명제 참조, 없으면 null) · `members[]`(그 안건 구간의 명제 참조) · `description[]` · `conclusions[]` · `openItems[]`
- 문장은 모두 `{text, proposals[]}`
- 지우는 것: `clusters` · `paragraphs` 와 그 `ordinal` 짝짓기, `center` · `also` · `slots` · `signals`, 문장과 묶음의 관계 키. 앞의 넷은 관계로 만드는 코드 산물이라 관계를 떼면 뜻이 없다

**RELATIONS — 쓰는 칸만.**

- 회의 안 관계 칸(`relations`)을 지운다. 회의 안 관계는 회의 중에 서버 원장으로 들어온다(§9). 콜백으로 같은 관계를 한 번 더 받지 않는다
- `assignments` · `contexts` 를 지운다. 담당은 `ITEM_ENRICHMENT` 한 곳에만 있다
- 프로젝트 관계 · 할 일 변경(`projectRelations` · `taskChanges`)은 모델이 판정 · 근거를 내므로 그대로 둔다

**요청 본문 — 죽은 칸 다섯.** `read` 의 `transcriptRevision` · `speakerRevision` · `speakerSourceRevision` 은 서버가 늘 null, `complete` · `consistent` 는 늘 true 로 보낸다(`MeetingAnalysisPayloadFactory`). heymoa-ai 쪽 분기는 갈린 적이 없다. 계약과 양쪽 코드에서 지운다. `applyOrderKnown` · `speakerSourceSegmentIds` 는 실제 값이라 남긴다.

**`ITEM_ENRICHMENT` 원소 — 후보 칸 삭제.** 원소는 `{proposal, assignee | null, due | null, citations}` 이다. 옛 `MeetingAssignmentBody` 의 `assigneeCandidates` · `dueCandidates` 는 서버가 범위 검사에 모으기만 하고(`MeetingRelationsResult.assignees`) 저장 · 제안에 쓰지 않는다. 후보는 화자 없이 돌 때 확정 담당을 내리던 자리였는데, 담당은 이제 화자가 있는 요청 B 에서만 판정한다.

**콜백의 되풀이 칸 삭제.** 회의 분석 콜백의 `requestId` · `noteId` · `projectId` · `requestedRegions` 는 서버가 경로의 `requestId` 로 찾은 요청 행이 이미 아는 값이다. 지금은 대조(`MeetingAnalysisSourceMatchHandler`)에만 쓰인다. 새 콜백에서 지우고, 서버는 요청 행의 값으로 검사한다. 대조 사유 `MeetingAnalysisConflictReason` 의 `REQUEST_ID` · `NOTE` · `PROJECT` · `REQUESTED_REGIONS` 는 옛 원문을 받는 동안만 남는다. `runId` · `inputVersion` 은 실행 묶음 확인에 쓰므로 남긴다. 프로젝트 분석 콜백의 `noteId`(늘 null 이어야 하는 필수 칸, `ProjectAnalysisReceiptPayload.isNoteAbsent`)와 `requestId` 도 같은 이유로 지운다.

**프로젝트 분석 입력의 죽은 칸.** `ProjectSnapshotBody` 의 `complete` · `consistent` 는 서버가 늘 기본값 true 로 보낸다(`ProjectAnalysisProjectInput`). 회의 요청 `read` 의 죽은 칸과 같은 경우라 함께 지운다.

**요약과 관계는 서로 참조하지 않는다.** 계약 `MeetingAnalysisRegion` 설명의 의존 문장과 서버 교차 규칙 `SUMMARY_WITHOUT_RELATIONS` · `SUMMARY_RELATION_UNKNOWN` 를 지운다. 요약이 관계 키를 싣지 않으므로 둘이 어긋날 길이 없다.

**web 응답은 서버가 조립한다** (`GET /v1/notes/{noteId}/meeting-review/summary`). web 이 실제로 읽는 칸만 남기고, 나머지는 서버가 집합 연산으로 만든다 — 의미를 해석하지 않는다.

| web 칸 | 만드는 법 |
|---|---|
| `topics[].title` · `members` · `agendaItemId` | 섹션의 `title` · `members` · `agenda` 를 검토 항목 ID 로 |
| `topics[].sentences` | `description` · `conclusions` · `openItems` 문장 차례로 |
| `topics[].openItemIds` | `openItems` 문장이 가리키는 명제 |
| `topics[].centerItemId` | `agenda`, 없으면 null |
| `topics[].alsoItemIds` | 빈 목록 (`members` 에 합쳤다) |
| `topics[].relations` | 서버 원장의 현재 관계 중 양 끝 명제(`proposalId`)가 그 섹션 `members` 안인 것. `label` 까지 |
| `headline` · `lead` 의 `topics` | 문장이 가리키는 명제가 속한 섹션 `ordinal` |

web 이 읽지 않는 칸 — `outline` · `signals` · `members[].uncertain` · 관계의 `reason` · `judgment` · `evidence` · 문장의 `relations` — 은 응답에서 지운다. 새 산출물로는 채울 수 없고, 지워도 web 코드가 읽는 곳이 없다(heymoa-web `origin/dev` 의 `lib/notes/review/topics.ts` · `graph-model.ts` 확인). 옛 원문으로 조립하는 응답도 같은 모양으로 낸다.

**확정 저장.** 확정할 때 회의 안 관계를 지식 관계(`KnowledgeRelation`)로 저장하는 곳(`ApproveMeetingReviewHandler.saveRelations`)은 새 노트에서 **서버 원장의 현재 관계**를 읽고, 끝점을 판이 아니라 `proposalId` 로 검토 항목에 붙인다(지금은 판까지 정확히 맞춘다). 원장 관계에는 판정 · 근거 · 설명이 없으므로 `reason` 칸은 비울 수 있게 바꾸고(지금 필수) 근거는 비워 둔다.

이 빈 칸은 읽는 쪽에 보인다. 지식 관계의 `reason` · 근거는 내부 지식 조회(`ProjectKnowledgeResponse`, heymoa-ai 채팅 탐색 · 프로젝트 분석이 읽음)와 외부 에이전트 MCP 도구(`ProjectKnowledgeTools`, `reason` 을 내보냄)가 읽는다. 사용자 결정으로 값을 지어내지 않고 비운 채 둔다 — 양 끝 항목의 인용을 관계 근거로 옮기면 "이 발화가 연결을 뒷받침한다"로 읽히고, 실시간 판정에 이유를 내게 하면 판정이 느려진다. 대신 두 곳의 계약 설명(OpenAPI 설명 · MCP 도구 설명)에 "회의에서 온 관계는 `reason` 이 없을 수 있고 근거는 비어 있다 — 근거는 양 끝 항목의 근거를 본다"를 적어, 읽는 쪽이 빈 값을 오류로 다루지 않게 한다. 이미 저장된 관계의 `reason` · 근거는 그대로다. 계약에서도 빈 값을 허용한다 — 서버 생성 계약(`openapi3-server.yml`)의 지식 조회 응답 관계 `reason` 은 nullable · 근거는 빈 목록 허용으로 문서화하고, 서버가 프로젝트 분석 요청에 싣는 승인 관계(`openapi3-ai.yml` `ProjectApprovedRelationBody.reason`, owner heymoa-ai)도 nullable 이다. heymoa-ai 는 두 곳을 필수 문자열로 받고 있어서 바꾸지 않으면 회의 관계 하나가 지식 조회와 프로젝트 분석 요청 전체를 실패시킨다(APP-922 가 받는 쪽을 고친다). 서버가 null 을 처음 쓰는 때는 원장 사건이 있는 노트를 확정할 때이고, 원장 사건은 heymoa-ai 배포 뒤에만 생기므로 받는 쪽이 먼저 나간다. 원장에 그 노트의 사건이 없는 노트(heymoa-ai 가 원장을 옮기기 전에 끝난 회의)는 지금처럼 콜백 원문의 `PROPOSED` 만 저장한다.

### 5. 검토본과 흐름 상태

**검토본은 처음 저장된 콜백 때** 원장 명제로 만든다(`CreateMeetingReviewHandler.ensure`). 요약이 검토 항목 ID 를 가리키므로 요약보다 먼저 있어야 한다. 검토본은 원장 명제만으로 만들어져 RELATIONS 가 필요 없다. 담당은 요청 A 에서 후보뿐이고, 요청 B 의 `ITEM_ENRICHMENT` 와 프로젝트 대비는 **제안**으로 붙는다 — 대체 · 할 일 변경 제안과 같은 길(`MeetingReviewSuggestionHandler`)이고 검토본에 쓰지 않는다. 검토본 편집은 지금도 흐름 상태를 보지 않는다.

흐름 상태(`MeetingAnalysisFlowStatus`)는 값을 늘리지 않고 판정만 바꾼다. 위에서부터 처음 맞는 것이 상태다(`FlowLadder` 와 같은 방식). **흐름 상태는 요청 A 만 보고 정한다** — 요청 B · 프로젝트 대비 재요청 · 화자 분리는 영역 상태로만 보인다.

| 순서 | 상태 | 언제 |
|---|---|---|
| 1 | `NOT_APPLICABLE` | 구형 분석 결과가 있는 노트(지금 그대로) |
| 2 | `CONFIRMED` | 검토본을 확정함 |
| 3 | `REVIEWABLE` | 최신 요청 A 가 `TERMINAL`(RELATIONS 실패여도), 또는 SUMMARY 가 정해진 채로 상한을 넘기거나 뒤 콜백이 거절됨 |
| 4 | `ANALYSIS_FAILED` | 최신 요청 A 가 정해진 영역 없이 거절 · 상한 초과, 또는 SUMMARY 와 RELATIONS 가 모두 실패 |
| 5 | `ANALYZING` | 최신 요청 A 가 있고 위에 해당하지 않음 |
| 6 | `DIARIZING` | **이름은 옛 것, 뜻은 "분석 전"** — 회의 종료 전이거나 봉인되지 않은 세션이 있음. 화자 분리 진행은 보지 않는다. 이름을 바꾸면 계약이 깨져 그대로 둔다 |
| 7 | `NOT_REQUESTED` | 요청할 수 있는데 요청 A 가 없음(자동 요청이 꺼졌거나 거절됨) |

옛 모양 요청도 같은 사다리로 판정한다. 옛 요청은 화자 분리를 기다린 뒤 보관됐다는 것만 다르다. 옛 heymoa-ai 의 종결 콜백은 TERMINAL 하나라 3 · 4 번에서 갈린다.

**확정은 흐름이 검토 가능인지만 본다.** RELATIONS 가 실패했거나 요약만 있는 채로 만료돼도 검토 가능이므로, 프로젝트 대비가 없으면 그 제안 없이 확정한다. 다만 프로젝트 대비 재요청이 아직 답하지 않았으면 확정을 막는다(409 `ANALYSIS_NOT_READY`) — 먼저 확정하면 재요청이 가져올 대체 · 할 일 변경 제안이 빠진다. 재요청이 성공 · 실패 · 상한 초과로 끝나면 확정할 수 있다.

**만료 기록은 종결 콜백 시각(`settled_at`)을 본다.** 중간 콜백만 받고 멈춘 요청도 상한을 넘기면 만료로 기록하고 알린다. 판 2 요청에 판 없는 옛 콜백이 오면 409 다(옛 heymoa-ai 가 판 2 요청을 처리한 경우). 옛 요청에 판 2 콜백은 받는다.

요청 B 는 흐름 상태를 바꾸지 않는다. 영역 상태 `ITEM_ENRICHMENT` 가 B 의 진행을 보인다 — 보관 전 `PENDING`, 성공 `SUCCEEDED`, 거절 · 상한 초과 · 영역 실패 `FAILED`, 화자 분리 실패 · 잡 없음 `SKIPPED`. B 의 상한 초과도 만료 기록 스윕이 기록하고 알린다.

흐름 응답(`GET /v1/notes/{noteId}/analyses/flow`)에 영역별 상태 목록을 더한다 — 영역마다 `PENDING` · `SUCCEEDED` · `FAILED` · `SKIPPED`. web 은 "요약 있음"을 이것으로 안다. `SKIPPED` 는 화자 분리 실패로 요청 B 를 보내지 않은 `ITEM_ENRICHMENT` 다.

요약 조회(`GET /v1/notes/{noteId}/meeting-review/summary`)는 SUMMARY 가 아직 없으면 500 이 아니라 "없음" 응답이다.

### 6. 영역을 요청한 최신 요청

원문을 읽는 곳은 지금 노트의 최신 요청 하나를 읽는다(`MeetingAnalysisRequestRepository.findLatestByNoteId`). 요청 B 가 최신이 되면 요약 · 확정 근거(`ReadMeetingApprovalBasisHandler`) · 에이전트 맥락(`GetInternalNoteContextService`)이 B 의 원문을 읽는다. 읽는 곳은 "그 영역을 요청한 최신 요청"으로 고른다. 요청 행에 요청 영역 칼럼(`requested_regions`)을 두어 본문을 파싱하지 않고 고른다. 옛 행은 마이그레이션에서 옛 영역 셋으로 채운다.

이것은 동작을 바꾸지 않는 첫 변경으로 따로 낸다.

### 7. 노트 토픽 이벤트

콜백 원문 교체·요청 보관·거절이 커밋된 뒤, 그리고 만료 기록 스윕(`RecordExpiredAnalysisRequestsHandler`)이 만료를 기록할 때 `/topic/notes/{noteId}` 로 `MeetingAnalysisChanged` 를 보낸다. 만료는 커밋으로 생기지 않으므로 스윕이 기록하는 때가 알릴 때다. 실는 것은 흐름 상태와 영역별 상태뿐이고 결과 본문은 싣지 않는다 — web 은 받으면 필요한 조회를 부른다. 이름은 같은 채널의 `ProposalChanged` 를 따른다. 원본은 server `asyncapi.yml` 이고 docs 의 `asyncapi-web-server.yml` 노트 토픽 구간이 미러다.

### 8. 승인 지식 판

- 관계 확장 조회(`GET /internal/v1/projects/{projectId}/knowledge/relations`)의 `approvalVersion` 을 필수에서 선택으로 바꾼다. 목록·상세는 이미 선택이다. 판 고정이 필요한 곳은 여러 페이지 커서 읽기뿐이다.
- 변경분 조회 `GET /internal/v1/projects/{projectId}/knowledge/changes?since=N` 을 만든다. 인자 이름은 기존 변경 피드 `GET /internal/v1/notes/{noteId}/proposal-changes?since=` 를 따른다. 응답은 그 판 이후 생기거나 바뀐 항목, 끝난 항목, 응답 시점의 현재 판, 커서다. 현재 판을 함께 돌려줘 충돌이 없다.
- 판이 오르는 길은 둘이다(`Project.advanceApproval`): 회의 확정(`meeting_approvals` 의 판, 항목·관계의 `approvalId`, 종료의 `endedByApprovalId`)과 사람의 할 일 생성·수정. 뒤쪽을 판으로 찾도록 `project_task_revisions` 에 승인 판 칼럼을 더한다. 옛 행은 채우지 않는다 — 변경분 조회는 칼럼이 생긴 뒤의 판부터 정확하고, 그 전 판을 `since` 로 주면 전체를 돌려준다.

### 9. 회의 중 관계 — 서버 원장

회의 안 관계는 heymoa-ai 가 회의 중에 판정하는 대로 서버 원장에 덧붙이고, 서버가 커밋 뒤 web 에 알린다. 9월 시제품(heymoa-server 로컬 `test/pro-48-relation-events` 의 `5031a4b0`)이 출발점이다.

```mermaid
sequenceDiagram
    participant R as heymoa-ai 실시간 관계
    participant S as server 원장
    participant W as web
    R->>S: POST relation-events (판정 바퀴 하나 · 키 = 바퀴 식별자)
    S->>S: 노트 잠금 · 사건마다 끝점 대조 · 순번
    S-->>R: 사건별 결과 (적용 · 거절 사유)
    S-->>W: RelationChanged (커밋 뒤)
    W->>S: GET /v1/notes/{noteId}/relations (입장 · 재연결)
```

- **덧붙이기** `POST /internal/v1/notes/{noteId}/relation-events`: 판정 바퀴 하나의 사건 묶음이 요청 하나다. 사건은 관계 본문 `{source, target, kind, definitionVersion, label}` 에 사건 종류 · 행위자를 더한 것이다. 멱등 키는 바퀴 식별자이고, 같은 키로 다시 오면 첫 응답을 그대로 돌려준다
- **사건 단위 수락**: 응답은 사건과 1:1 로 적용 · 거절 사유를 돌려준다. 묶음 전체를 거절하지 않는다
- **끝점 대조**: 그 `(proposalId, revision)` 이 명제 이력에 있는지만 본다. 현재 판인지는 보지 않는다 — 판정 당시 판을 가리키는 사건은 정상 기록이고, 판이 낡았는지는 heymoa-ai 의 재확인 표시가 다룬다
- **순번**: 노트 단위 잠금 안에서 매긴다. 잠그는 범위는 순번을 세고 덧붙이는 구간뿐이다. 9월 시제품의 기존 사건 수 대조(`expectedRelationEventCount`)와 그 409(`RELATION_EVENT_HISTORY_STALE`)는 새 계약에 없다 — 한 회의를 쓰는 쪽은 heymoa-ai 의 회의 담당이 하나로 막고, 재시도는 바퀴 키가 멱등으로 받는다
- **현재 관계**: 서버는 사건을 관계 키(양 끝 `proposalId` · `kind`)별로 접어 지금 열린 관계를 낸다. 접는 규칙은 사건 종류만 보는 기계적 규칙이고, 사람 판단 보호와 무효 뒤 재판정 금지 같은 의미 규칙은 heymoa-ai 몫이다(heymoa-ai `relation_lifecycle._fold` 와 같은 결과).

  | 사건 | 접기 |
  |---|---|
  | `ASSERTED` | 연다 |
  | `INVALIDATED` · `WITHDRAWN` | 닫는다 |
  | `FLAGGED` · `DIFF_FOR_REVIEW` | 열림 · 닫힘을 바꾸지 않는다. 이력으로만 남는다 |

  이번에 받는 사건은 이 다섯이다. 병합은 `INVALIDATED`(옛 끝점) + `ASSERTED` 두 사건으로 온다. `REJUDGED` 는 keep 값으로 여닫음이 갈려 종류만으로 접을 수 없고 이번에 나가지도 않는다(재판정을 운영에 연결하지 않음) — 연결할 때 heymoa-ai 가 표시 해제 사건과 `INVALIDATED` 로 나눠 보낸다. 사람의 `APPROVED` · `REJECTED` 는 사람이 관계를 판단하는 화면이 생길 때 서버가 기록하는 사건으로 더한다
- **읽기**: 내부 `GET /internal/v1/notes/{noteId}/relation-events`(heymoa-ai 가 이어 읽기), 공개 `GET /v1/notes/{noteId}/relations`(현재 관계 스냅샷). 요약 조립 · 확정 저장도 이 현재 관계를 읽는다
- **멱등 기록**: 바퀴 키마다 처음 돌려준 응답을 보관한다. 거절된 사건은 원장에 남지 않으므로, 응답을 다시 만들 수 없어서다. 같은 노트 · 같은 키의 두 번째 요청은 잠금 안에서 이 기록을 찾아 그대로 돌려준다
- **발행**: 커밋 뒤 `/topic/notes/{noteId}` 로 `RelationChanged`. 실는 것은 바뀐 관계 키와 열림 여부뿐이고, web 은 받으면 스냅샷을 다시 읽는다
- **확정 뒤 사건**: 회의 끝의 남은 도착분이 확정 뒤에 올 수 있다(짝 검사에서 확정이 원장 덧붙이기보다 6초 먼저 일어났다). 확정된 노트에 사건이 덧붙으면 같은 트랜잭션에서 지식 관계에 옮긴다 — 양 끝이 그 확정의 포함 항목이면 `ASSERTED` 는 이유 · 근거 없이 저장하고, `INVALIDATED` · `WITHDRAWN` 은 회의 원장에서 온 관계(이유 없음)만 닫는다(`knowledge_relations.ended_at`). 콜백에서 온 관계와 프로젝트 대비 관계는 건드리지 않는다. 옮기면 승인 판을 올린다. 프로젝트를 잠근 뒤 확정 여부를 읽어 진행 중인 확정과 엇갈리지 않는다
- **권한 · 삭제**: 공개 조회는 노트 멤버만(`NoteAccessHandler`). 원장 행은 노트와 함께 지운다
- **원장인가 원문인가**: 요약 주제 관계와 확정 저장은 **그 노트의 원장 사건이 하나라도 있으면 원장**, 없으면 콜백 원문의 회의 안 관계를 읽는다. 모양 판으로 가르지 않는다 — heymoa-ai 배포부터 플래그 전까지는 옛 모양 요청이 나가지만, 원장은 이미 서버에 있고 새 모양 RELATIONS 에는 회의 안 관계 칸이 없다. heymoa-ai 는 진행 중인 회의가 없을 때 배포하므로(§10) 한 회의의 관계가 원문과 원장에 나뉘지 않는다
- 요청 A 는 회의 끝의 남은 도착분 판정을 기다리지 않는다. 콜백에 회의 안 관계가 없으므로 같은 관계가 두 번 올 길이 없다

### 10. 배포 순서와 플래그

server PR 들은 각각 혼자 배포해도 지금 동작을 깨지 않게 쌓는다. 바뀐 동작은 플래그 하나(`analysis` 설정의 새 키, 기본 꺼짐) 뒤에 둔다.

```mermaid
flowchart LR
    S1["server ①<br/>영역 인식 조회<br/>requested_regions · schema 칼럼"] --> S2["server ②<br/>새 모양 수신<br/>RUNNING · 원문 교체 · 흐름 · 이벤트"]
    S2 --> S3["server ③<br/>관계 원장 API<br/>RelationChanged"]
    S3 --> S4["server ④<br/>승인 판 조회"]
    S4 --> AI["heymoa-ai 배포<br/>APP-922"]
    AI --> F["server 플래그 켬<br/>요청 A 즉시 · 요청 B · schemaVersion 2"]
    F --> W["web<br/>APP-607"]
```

| 단계 | 바뀌는 것 | 지금 동작 | 되돌리기 |
|---|---|---|---|
| server ① | `requested_regions` 칼럼과 영역 인식 조회 | 그대로 | 코드 되돌림. 칼럼은 남김 |
| server ② | 새 모양 콜백 수신 · RUNNING 누적 · 요약 조립 · 흐름 판정 · `MeetingAnalysisChanged` · 요약 응답 칸 삭제. 요청은 아직 옛 모양 | 옛 요청 · 옛 콜백은 그대로. 이벤트와 응답 칸만 달라짐 | 코드 되돌림 |
| server ③ | 관계 원장 API · 현재 관계 조회 · `RelationChanged`. 아무도 아직 쓰지 않음 | 그대로 | 코드 되돌림. 표는 남김 |
| server ④ | 판 고정 완화 · 변경분 조회 · 판 칼럼 · `reason` 필수 해제 | 그대로 | 코드 되돌림 |
| heymoa-ai | RUNNING 송신 · 원장을 서버로 · 늘 새 모양으로 답함 · 변경분 색인. **진행 중인 실시간 회의가 0 일 때 배포한다** — 원장을 옮기는 이관 코드를 두지 않는 대신 쓰는 관문이다 | 옛 모양 요청에도 새 모양 결과(평가는 실패로 닫음). 옛 요청에는 `ITEM_ENRICHMENT` 가 없어 담당 제안이 빠진다 — ai 배포 직후 플래그를 켜서 이 틈을 몇 분으로 줄이고, 배포 관문(진행 중 회의 0)과 겹쳐 실제 걸리는 회의는 드물다 | ai 되돌림. ai 원장 표는 쓰기만 멈춰 두었으므로 다시 씀 |
| 플래그 | 요청 A 즉시 · 요청 B · `schemaVersion` 2 · 평가 제외 | — | 플래그 끔. 이미 보관된 새 모양 요청은 새 모양 그대로 끝난다 |
| web | 영역 상태 · 이벤트 · 회의 중 관계 표시 | — | — |

- 평가 제외는 플래그 뒤에 둔다 — 요청 모양은 플래그 하나로 한 번에 바꾼다
- server ② 부터 요약 응답 칸이 줄어든다. web 이 읽지 않는 칸이라 web 배포를 기다리지 않는다
- heymoa-ai 는 server ③ 이 운영에 나간 뒤에만 배포한다. 그 전이면 원장 쓰기가 404 로 막혀 그 바퀴를 건너뛴다(heymoa-ai 는 읽지 못한 채로 쓰지 않는다)

### 11. 마이그레이션

전부 칼럼 · 표를 더하거나 필수를 푸는 것이고 기존 값을 덮지 않는다. 파일 이름 · 순서는 rule `data-migration` 대로 만든 시각이다.

| 무엇 | 옛 행 |
|---|---|
| `meeting_analysis_requests.requested_regions` | 옛 요청은 늘 영역 셋을 요청했으므로(`MeetingAnalysisRegion.entries`) 그 셋이다. 칼럼을 그 값을 기본값으로 더해 채운다 — PostgreSQL 이 표를 다시 쓰지 않고 행마다 UPDATE 도 없다. 새 행은 코드가 값을 넣으므로 같은 마이그레이션에서 기본값을 지운다. 로컬 운영 덤프 기준 행 수는 수십이다 |
| 관계 사건 표와 바퀴 키 응답 표 | 새 표. 9월 시제품의 `V20260918_1536__relation_events.sql` 은 쓰지 않고 새 시각으로 만든다 |
| `project_task_revisions.approval_version` | 비워 둔다 — 변경분 조회는 칼럼 이후 판부터 정확하다 |
| `knowledge_relations.reason` 필수 해제 | 값은 그대로 |

9월 시제품 이미지(`heymoa-app:local`)가 쓴 로컬 DB 에 시제품 마이그레이션이 적용됐다면, 그 DB 는 새 마이그레이션과 기록이 어긋난다. 로컬 덤프 DB 다섯(`moa-dump18`)에는 적용 흔적이 없음을 확인했고, `heymoa-app:local` 이 쓴 DB 는 plan 에서 확인한다 — 적용돼 있으면 그 로컬 DB 를 새로 만든다(운영 · 팀 dev DB 에는 시제품이 나간 적이 없다).

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| 영역마다 새 콜백 경로 `…/{requestId}/regions/{region}` | 봉투에 이미 `RUNNING` 이 있다. 새 경로는 멱등 키·검증·혼합 배포 기간의 두 경로를 새로 만든다. 누적 콜백은 같은 경로에서 같은 효과를 낸다 |
| RELATIONS 를 회의 안 관계 · 이전 연결(`PRIOR_LINKS`)로 쪼개기 | 회의 안 관계가 원장을 그대로 실으면 RELATIONS 에서 느린 것은 프로젝트 대비뿐이다. 요약은 RUNNING 으로 먼저 나가므로 쪼개도 사용자가 기다리는 시간이 줄지 않는다 |
| 요청 B 가 콜백 A 를 참조(`baseRequestId`)하고 콜백 A 저장 뒤 보냄 | `ITEM_ENRICHMENT` 는 A 의 결과를 쓰지 않는다. 기다리면 화자 분리가 빨리 끝난 회의에서 담당만 늦어진다 |
| 모양을 내용으로 짐작(평가 영역 유무 · 칸 유무) | 평가 제외 같은 변경이 먼저 나가면 단서가 틀린다. 원문은 영구 보관이라 짐작은 계속 맞아야 한다 |
| 요청 행에 모양 칼럼을 두고 heymoa-ai 가 요청 모양대로 답하기 | heymoa-ai 가 플래그 전 기간을 위해 옛 요약 · 옛 RELATIONS · 평가 출력을 한동안 두 벌로 남겨야 한다. 콜백이 자기 판을 실으면 서버는 어차피 두 모양을 다 읽으므로 추가 비용이 거의 없다 |
| 확정 관계의 출처를 모양 판으로 가르기 | heymoa-ai 배포부터 플래그 전까지 옛 모양 요청 노트도 관계가 원장에 있다. 사건 유무가 실제 출처를 그대로 말한다 |
| 요청 단계 칸(A·B) | `requestedRegions` 가 같은 사실을 이미 말한다. 두 곳에 두면 갈린다 |
| 영역별 결과 테이블(`meeting_analysis_region_results`) | 원문 한 칸과 영역 인식 조회로 충분하다. 테이블은 원문과 두 벌이 되고 백필이 서버가 AI 결과를 해석하는 자리가 된다 |
| 검토본을 두 단계가 다 끝난 뒤 생성 | 검토본 생성 계기가 셋(콜백 B · 화자 분리 실패 · B 실패)으로 늘고 요약이 검토본을 못 찾는다. 처음 결정이었으나 합의 과정에서 바꿨다 |
| 콜백 RELATIONS 에 원장 관계를 실었다가 나중에 서버 원장으로 옮기기 | 처음 안이었다. 중간 단계(원장 접기 · 판 걸러 내기 · 콜백 관계 조립 · 확정 저장)를 양쪽에 만들었다가 버린다. 판이 옛 판에 머무는 원장 관계(KEEP 반응)가 콜백 판 대조에서 빠지는 문제도 그 중간 단계에서만 생긴다. 혼합 배포도 두 번이 된다 |
| 원장 끝점을 현재 판으로만 받기 | 명제가 고쳐지는 순간 정상 사건이 경합으로 거절된다 |
| 회의 뒤 관계 재판정 유지 | 실시간 원장이 이미 판정한다. 서버가 회의 안 관계를 쓰는 곳은 요약 간선(선택이 됨)과 확정 저장 둘뿐이다 |
| 흐름 상태에 화자 분석 대기 값(`ENRICHING`) 추가 | 담당은 제안이라 검토를 막지 않는다. 영역별 상태로 충분하고 enum 계약을 늘리지 않는다 |
| 요약 · 관계 본문을 옛 모양 그대로 두고 칸만 선택화 | 처음 안이었다. 안건 요약을 옛 묶음 모양에 끼워 맞추는 변환이 양쪽에 남고, 판정 · 근거가 없는 원장 관계를 필수 칸에 맞추려면 값을 지어내야 한다. 요청 모양을 어차피 바꾸므로 같은 혼합 배포 한 번에 정리한다 |
| 관계 판정 · 근거를 원장 사건에 추가 | 실시간 판정 모델 출력부터 바꿔야 하고 처리 시간이 는다. 서버가 쓰는 곳은 확정 저장뿐이고 web 은 읽지 않는다 |
| 확정 때 양 끝 항목의 인용을 관계 근거로 채우기 | 기계적으로 채울 수는 있지만 "이 발화가 연결을 뒷받침한다"로 읽혀 근거를 지어내는 셈이다. 양 끝 근거는 항목 조회로 이미 읽힌다 |
| 콜백 경로를 `PUT …/{requestId}/result` 로 | 누적 교체 의미로는 PUT 이 맞지만 프로젝트 분석 콜백과 짝이 깨지고 혼합 배포 동안 두 경로를 열어야 한다 |

## 범위 밖

- heymoa-ai 실행 쪽 전부(누적 송신, 재시작 때 정해진 영역 재사용, 원장 관계 접기, 종료 뒤 drain, 재확인 소화 연결, 변경분 색인) — APP-922
- `openapi3-ai.yml` 계약 문장 수정 — owner 가 heymoa-ai 라 APP-922 가 이 spec 을 기준으로 맡는다
- 이전 연결 끝점을 지난 회의 명제로 넓히기 — APP-827. 이번 변경과 독립
- 구형 분석 경로(`/analyses/latest`, `NOT_APPLICABLE`) — 지난 노트의 옛 분석 화면을 위해 유지한다(사용자 결정)
- 흐름 상태 `DIARIZING` 이름 변경 — 이름은 유지하고 뜻만 계약 설명에 적는다(사용자 결정)
- 화면(요약 먼저 표시, 영역 상태, 담당 제안 수락) — APP-607
- 평가 영역 enum · 스키마 삭제 — 옛 요청·콜백을 읽어야 해서 남긴다
- 개념 요약 증분 생성 — APP-835

## 실패와 되돌리기

| 실패 | 감지 | 되돌리기 |
|---|---|---|
| heymoa-ai 재시작이 정해진 영역을 다시 생성해 내용이 달라짐 → 그 요청의 다음 콜백이 모두 409 로 굳음 | 409 거절 로그와 사유. 흐름 상태는 상한 뒤 SUMMARY 유무로 정해진다 | 막는 곳은 송신자 — 재시작 때 정해진 영역 재사용(APP-922). 서버는 409 를 유지한다 |
| 누적 교체가 정해진 영역을 덮음 | 409 거절 로그(`RecordMeetingAnalysisRejectionHandler`)와 거절 사유. 교체 전 비교가 막는다 | 원문은 요청 행에 있고 콜백은 재전송된다 |
| 요청 B 가 두 번 또는 0 번 보관 | 노트별 요청 수 조회. 0 번이면 흐름 응답의 `ITEM_ENRICHMENT` 가 `PENDING` 으로 남는다 | 재요청 경로가 B 를 다시 보낸다 |
| 영역 인식 조회가 엉뚱한 요청을 읽음 | 요약·확정 근거가 비거나 바뀜. 첫 변경을 동작 변화 없이 따로 내서 기존 테스트가 잡는다 | 그 변경만 되돌린다 |
| 화자 없이 돈 프로젝트 대비에서 담당 변경이 빠짐 | 의도된 동작. 담당은 B 의 제안으로 온다 | — |
| 이벤트 유실 | web 은 흐름 조회로 다시 맞춘다. 이벤트는 신호이고 정본이 아니다 | — |
| 판 칼럼 이전 판의 변경분이 부정확 | 칼럼 전 판을 `since` 로 주면 전체를 돌려준다 | — |
| 모양 판을 잘못 읽어 옛 원문을 새 DTO 로 읽음 | 그 노트의 요약 · 확정이 실패(500). 판은 원문 안에 있어 원문과 함께 바뀌지 않는다 | 코드 수정. 원문은 그대로 |
| heymoa-ai 가 server ③ 보다 먼저 나감 | 원장 쓰기 404 · 실시간 관계 지표 0 | heymoa-ai 되돌림 또는 server ③ 배포. ai 는 그 사이 바퀴를 건너뛰었으므로 다음 tick 에 다시 판정한다 |
| 진행 중인 회의가 있을 때 heymoa-ai 를 배포 | 한 회의의 관계가 ai 원장(배포 전)과 서버 원장(배포 뒤)으로 나뉜다. 서버는 사건이 있으므로 원장만 읽어 배포 전 관계가 빠진다 | 배포 관문(진행 중 실시간 회의 0)이 막는다. 났으면 그 노트는 확정 전 재요청으로도 복구되지 않으므로 사람이 검토에서 관계를 보충한다 |
| 원장 쓰기가 장애로 막힘 | 원장 쓰기 오류 로그 · `RelationChanged` 없음 | 회의 중 관계 표시와 확정의 관계만 빠진다. 요약 · 프로젝트 대비 · 담당은 콜백 경로라 영향 없음 |

**못 되돌리는 지점**: §11 의 마이그레이션은 칼럼 · 표를 더하거나 필수를 풀기만 하고 값을 덮지 않는다. `KnowledgeRelation` 의 `reason` 필수 해제도 값을 덮지 않는다 — 다만 되돌리려면 새 관계의 빈 `reason` 을 채워야 해서, 되돌릴 때는 필수 해제를 남겨 둔다. 확정으로 이미 저장된 근거 없는 지식 관계는 되돌려도 근거가 생기지 않는다. 플래그를 끄면 요청 모양이 옛것으로 돌아가고, 이미 보관된 A·B 요청은 그대로 끝난다. 서버 코드를 되돌리면 RUNNING 원문을 가진 요청 행이 문제다 — 옛 코드는 저장 원문도 요청 영역과 콜백 영역이 같다고 보고 읽어서 그 행의 조회가 실패한다. 그런 행은 TERMINAL 이 오기 전의 진행 중 요청뿐이므로, 되돌리기 전에 플래그를 끄고 진행 중 요청이 끝나기를(상한만큼) 기다린다.

회의 뒤 관계 재판정을 빼면 다듬기가 더해 주던 관계가 빠진다(heymoa-ai 실측, 운영 두 회의). 사용자가 처리 시간 최소화를 위해 수용했고, 쓸모는 heymoa-ai 가 APP-922 에서 잰다.

## 열린 질문

- [ ] 다듬기가 더해 주던 관계를 "혼자 남은 명제만 한 번 판정"으로 남길지 — heymoa-ai 실측(APP-922)
- [ ] 프로젝트 대비 제안의 실제 사용 빈도 — 운영 집계, 사용자
- [ ] 긴 회의에서 요약 자체가 새 병목인지 — heymoa-ai(APP-603)
- [ ] 회의 안 관계에 이유 · 근거 발화를 다시 둘지 — 검토 화면(APP-607)이 생긴 뒤 "관계만 보고는 왜 이어졌는지 모르겠다"는 신호가 나오면, 실시간 관계 품질 평가(APP-753)와 함께 재서 실시간 판정 출력에 더할지 정한다. 그 전까지는 빈 값이고 근거는 양 끝 항목의 근거다

## 성공 기준

- [ ] 요청 A 가 화자 분리 완료를 기다리지 않고 보관된다(요청 보관 시각 < 화자 분리 완료 시각인 노트가 있다)
- [ ] RUNNING 콜백으로 SUMMARY 가 저장되면 요약 조회가 응답하고 `MeetingAnalysisChanged` 가 커밋 뒤에만 나간다
- [ ] 늦게 온 부분 콜백은 무시되고, 정해진 영역 내용이 다른 콜백은 409 다
- [ ] RELATIONS 가 실패해도, SUMMARY 가 정해진 채로 상한을 넘겨도 흐름 상태가 `REVIEWABLE` 이다
- [ ] 화자 분리 완료와 요청 A 보관이 어떤 순서로 커밋돼도 요청 B 는 정확히 한 번 보관된다
- [ ] 요청 B 가 최신 요청이어도 요약 · 확정 근거 · 에이전트 맥락이 요청 A 의 원문을 읽는다
- [ ] 변경분 조회가 사람의 할 일 수정을 포함해 `since` 이후 바뀐 항목을 돌려준다
- [ ] 옛 heymoa-ai 가 TERMINAL 하나만 보내도 지금처럼 처리된다
- [ ] 플래그가 꺼진 동안 server ① ~ ④ 를 배포해도 요청 · 흐름 상태 · 검토 · 확정이 지금과 같다(이벤트 · 요약 응답 칸 삭제 제외)
- [ ] 옛 모양 노트의 요약 조립과 확정이 원문에서 읽고, 새 모양 노트는 원장에서 읽는다
- [ ] 요청 B 가 실패하거나 화자 분리가 실패해도 흐름 상태는 바뀌지 않고 `ITEM_ENRICHMENT` 영역 상태만 바뀐다
- [ ] 새 모양 SUMMARY 와 옛 원문 SUMMARY 가 같은 web 응답 모양으로 조립되고, web `origin/dev` 의 요약 · 그래프 화면이 그대로 그려진다
- [ ] 서버 원장의 현재 관계가 확정 때 지식 관계로 저장되고, 끝점이 판과 상관없이 `proposalId` 로 검토 항목에 붙는다
- [ ] `reason` 이 없는 지식 관계를 내부 지식 조회와 MCP 도구가 오류 없이 돌려주고, 두 곳의 설명에 빈 값의 뜻이 적혀 있다
- [ ] 같은 바퀴 키로 다시 보낸 사건 묶음이 첫 응답을 그대로 받고 원장에 두 번 쌓이지 않는다
- [ ] 동시에 들어온 두 묶음의 순번이 겹치거나 빠지지 않는다
- [ ] 사건이 커밋된 뒤에만 노트 구독자가 `RelationChanged` 를 받는다
