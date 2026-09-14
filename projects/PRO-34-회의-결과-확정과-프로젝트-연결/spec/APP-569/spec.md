# 회의 뒤 분석의 AI 판정

> 회의 분석이 할 일마다 담당·기한을 붙이고, 이번 회의 명제가 프로젝트의 현재 결정·할 일과 어떤 관계인지(충돌·대체·완료 등)와 기존 할 일의 변경 제안을 한 번에 낸다. 사람은 검토에서 그 결과를 보고 확정하며, 확정 뒤 재점검은 없다. 비교(COMPARISON)와 구형 3섹션 분석 lane 은 없어지고, 구형 lane 이 걸던 보조 전사 색인은 회의 분석으로 옮긴다.

- 이슈: [APP-569](https://linear.app/minswon/issue/APP-569)
- 프로젝트: [PRO-34 회의 결과 확정과 프로젝트 연결](../../prd.md)
- 영향받는 서비스: heymoa-ai. heymoa-server 는 요청을 만들고 결과를 받아 저장하는 쪽(APP-563), heymoa-web 은 결과를 보이는 쪽(APP-464)
- 계약 변경: `contracts/specs/openapi3-ai.yml` (heymoa-ai 소유, 수기 원본) — `POST /internal/v1/meeting-analyses` 요청 입력과 RELATIONS 결과, `POST /internal/v1/project-analyses` 의 COMPARISON 목적 제거와 CONCEPT_SUMMARY 입력의 할 일 담당·기한, `POST /internal/v1/analyses` 와 구형 callback 제거. 검토용 제안은 [docs/openapi.yaml](docs/openapi.yaml)
- 근거 계약·ADR: `contracts/README.md` 2.1절(ai 내부 경계는 구현이 먼저이고 AI 가 모양을 확정한 뒤 server spec 이 따른다) · `contracts/specs/openapi3-server.yml` 의 내부 지식 조회(heymoa-server 소유) · [APP-563 spec](../APP-563/spec.md) · [APP-579](https://linear.app/minswon/issue/APP-579) · [APP-577 spec](../APP-577/spec.md) · [APP-461 spec](../APP-461/spec.md) · [ADR-0001](../../../../adr/0001-tsid-external-id.md) · [ADR-0008](../../../../adr/0008-analysis-results-table-is-idempotency-cache.md)
- 읽은 문서: docs `origin/main @ a85a469` · `origin/docs/pro-34/specs @ d900ce8` · `origin/docs/app-563/post-meeting-flow @ 2aec254` · heymoa-ai `pro-34/meeting-results-project-links @ 2ad48e56` · heymoa-server `pro-34/회의-결과-확정과-프로젝트-연결 @ ac6ae794` · Linear APP-569 본문. heymoa-server 1단계 이관(`0436327f`) 뒤 지식 조회 참조 모양은 서버 세션 보고로 알고 직접 열지 않았다

## 문제

**담당·기한이 결과 계약에 없다.** 원장 명제에는 담당·기한 칸이 없고 회의 분석 결과(`MeetingRelationsBody`)에도 없다. 승인 항목 본문(`ProjectApprovedItemBody`)은 자유 문자열 `assigneeText`·`dueText` 다. 담당자를 뽑는 곳은 구형 `/internal/v1/analyses` 섹션뿐이다. 회의 분석 요청 입력(`MeetingInputBody`)에는 기한을 계산할 기준 날짜와 회의 참여자 목록이 없다.

**프로젝트와의 관계는 분석 뒤 따로 도는 비교가 낸다.** COMPARISON 은 프로젝트 승인 원본 전체(`ProjectSnapshotBody` 의 items·relations·evidence)를 입력으로 받아 승인 항목의 추가·갱신·관계를 낸다(`infrastructure/agent/analysis/project_output.py`). 프로젝트가 커지면 입력 한도에 걸린다. 회의 분석 관계(`MeetingRelationBody`)의 끝점은 원장 명제·REVIEW 참조뿐이라 프로젝트 항목을 가리키지 못한다. APP-563 은 이 비교와 확정 뒤 재점검을 없애고, 확정 때 최신 분석의 RELATIONS 관계를 사람 선택 없이 저장하며, 대체와 기존 할 일 변경만 사람이 검토에서 고르기로 했다. 서버는 관계 종류의 뜻을 해석하지 않는다.

**AI 가 프로젝트 지식을 골라 읽을 수단이 없다.** heymoa-ai DB 의 검색 색인은 실시간 선별용 `candidate_index`(`infrastructure/persistence/search/`)뿐이다. 서버 내부 지식 조회는 `workspaceId`·`requestedBy` 를 요구하는데(`infrastructure/server/knowledge_request.py` `reader_params`) 회의 분석 요청에는 둘 다 없다. Graph Retriever(`application/services/knowledge_graph.py`)는 채팅 lane 에만 조립돼 있다(`infrastructure/container/lanes.py`).

**구형 lane 과 비교 코드가 남는다.** 구형 3섹션 분석은 `presentation/api/v1/analyses.py`, `application/services/transcript_analysis.py`, `infrastructure/policies/sections.yml`, `application/policies/sections.py`, `infrastructure/agent/analysis/section.py`, `infrastructure/server/schemas/callback.py` 이고, `tests/evaluation/analysis/test_quality.py` 가 그 결과를 재는 eval 이다. COMPARISON 은 src 13파일·tests 28파일에 걸친다. 서버는 구형 호출과 COMPARISON 수신을 없앴다고 보고했다.

**구형 lane 이 보조 전사 색인도 건다.** 채팅 전사 검색은 `transcript_units` 를 읽고(`application/services/scoped_search.py`), 이 표는 실시간 lane 이 회의 중 배치로 채운다(`application/services/live_dispatch/execution.py` `record_batch`). 구형 분석 서비스는 분석과 나란히 `TranscriptIndexingService.index_transcript` 를 부르고, 실시간 단위가 전사를 다 덮었으면 건너뛰고 아니면 전사를 조각으로 다시 잘라 채운다(`application/services/transcript_analysis.py`·`transcript_indexing.py`). 이 보조 색인을 부르는 곳은 구형 lane 하나뿐이다. 실시간 lane 이 다 덮지 못하는 노트가 얼마나 되는지는 잰 적이 없다.

**평가 자료가 없다.** `tests/evaluation/meeting_analysis/` 에는 관계·요약 smoke 뿐이다. 전사 재료는 `tests/evaluation/analysis/cases/` 의 6건이다.

규칙을 어긴 판정의 처리 선례는 APP-579 다 — 틀린 관계만 사유와 함께 버리고 영역은 스키마로 읽히지 않을 때만 실패한다(`application/services/meeting_references.py` `DroppedRelation`).

## 설계

### 흐름

```mermaid
sequenceDiagram
    participant S as heymoa-server
    participant AI as heymoa-ai
    participant K as 서버 지식 조회
    S->>AI: meeting-analyses (분석 기준 날짜 · approvalVersion · 참여자 · 사전 안건)
    Note over AI: 보조 전사 색인을 나란히 건다
    Note over AI: RELATIONS 영역 — 호출 셋을 차례로
    AI->>AI: ① 관계
    AI->>AI: ② 담당·기한 (인용 발화 창)
    AI->>K: 색인 판 ≠ 요청 판이면 목록 다시 읽기
    AI->>AI: ③ 프로젝트 대비 (색인 검색 + Graph Retriever)
    AI-->>S: callback (관계 · 담당·기한 · 프로젝트 관계 · 할 일 변경 제안)
    Note over S: 검토 → 확정 때 관계 저장 · 사람이 고른 대체·할 일 변경 반영
    rect rgb(255, 240, 240)
    Note over AI,K: 셋 중 하나라도 실패하면 RELATIONS 실패 → 서버 재요청
    end
```

### 회의 분석 요청 입력

| 값 | 자리 | 뜻 |
|---|---|---|
| 분석 기준 날짜 | `inputs` | 기한 계산의 기준. 서버가 회의 종료 날짜(Asia/Seoul)로 정해 같은 노트의 모든 요청에 같은 값을 싣는다 |
| `approvalVersion` | `inputs` | 프로젝트 대비가 읽는 프로젝트 판 |
| 참여자 목록 | `inputs` | 계정 또는 임시 참여자와 표시 이름 |
| 사전 안건 | `inputs` | 그 노트의 동결된 사전 안건 목록. 판정의 맥락으로만 읽고 결과 참조의 끝점이 되지 않는다 |
| 발화 시작 시각 | `inputs.utterances` 의 각 발화 | 서버가 가진 발화 시작 시각(`startedAtMs`). 보조 전사 색인이 조각 순서와 채팅 검색 결과의 시각에 쓴다 |
| `workspaceId`·`requestedBy` | 최상위 | 서버 지식 조회의 권한 문맥(요청자는 회의 시작자). 결과를 바꾸지 않는다 |

결과를 바꾸는 네 값은 `inputs` 안이라 AI `inputVersion`(`infrastructure/persistence/meeting_archive.py` `input_version`)에 들어간다. 값이 다른 요청은 `previousRunId` 로 영역을 재사용할 수 없고, 새 흐름은 매번 세 영역을 요청하므로 영향이 없다. 화자 id 는 서버가 라벨 우선으로 만들고 AI 는 요청 `speakers` 의 id 를 그대로 참조한다.

### RELATIONS 영역

영역 enum 은 바뀌지 않는다. 영역 안에서 판정마다 다른 입력을 읽는 호출 셋이 **차례로** 돌고, 결과는 한 본문으로 나간다. 호출 사이 병렬은 늘리지 않는다.

| 호출 | 읽는 것 | 내는 것 |
|---|---|---|
| ① 관계 | 회의 입력 전체와 사전 안건 | 회의 안 관계·맥락. 모양은 지금과 같다 |
| ② 담당·기한 | 할 일 명제의 최신 내용, 그 인용 발화와 앞뒤 발화 창, 분석 기준 날짜, `speakers`, 참여자 목록 | 할 일 명제마다 담당·기한 |
| ③ 프로젝트 대비 | 이번 회의 명제, 프로젝트 지식 색인이 고른 현재 노드·할 일과 Graph Retriever 로 넓힌 이웃 | 이번 회의 명제 → 프로젝트 항목 관계, 기존 할 일 변경 제안 |

- 셋 중 하나라도 호출이 실패하거나 출력이 스키마로 읽히지 않으면 RELATIONS 가 실패하고 SUMMARY 도 같은 사유로 실패한다. 서버 흐름 상태는 분석 실패이고 재요청으로 푼다. 재점검이 없어 분석 때가 프로젝트 대비를 판정하는 유일한 기회라, 판정 없이 확정되지 않게 한다.
- 발화 창의 크기와 프로젝트 대비 후보 수·확장 깊이는 `application/policies/` 의 정책 값이고 골든 셋으로 정한다.
- 명제 판 이력은 읽지 않는다. 서버 요청은 명제마다 최신 판 하나를 싣고(`MeetingAnalysisPayloadFactory`), 담당이 바뀐 경위는 인용 발화에 있다.

**담당·기한.** 담당은 화자 참조(요청 `speakers` 의 id) · 참여자 참조(참여자 목록의 계정·임시 참여자) · 없음 중 하나다. 근거가 결정적이지 않으면 없음으로 두고 같은 참조로 후보를 붙인다. 이름 원문은 담당에도 후보에도 없다. 회의에서 말한 사람이면 화자 참조로, 말하지 않은 참여자만 참여자 참조로 낸다 — 서버는 라벨 담당을 조회 때 화자 지정으로 풀고 사람 담당은 화자 지정을 따라가지 않는다. 기한은 날짜 · 없음이고 미정이면 후보 날짜를 붙이며, 상대 표현은 분석 기준 날짜로 계산한다. 담당·기한은 할 일 명제에만 붙는다.

**프로젝트 대비.** 모델은 관계와 담당·기한 변경 제안만 낸다. 관계 종류는 기존 `ProjectRelationKind`(`domain/value_objects/project_relation.py`)이고, 충돌·대체·보강·재언급·완료·취소·공존이 모두 이 관계로 나가며 따로 된 충돌 목록은 없다. 출발은 이번 회의 원장 명제, 도착은 프로젝트의 현재 지식 노드 또는 할 일이다.

서버가 관계 종류를 해석하지 않도록 AI 코드가 관계 종류 정의에서 두 표시를 붙인다. 이 규칙은 `ProjectRelationKind` 의 정의에 두는 domain 규칙이다.

| 관계 종류의 정의 | 코드가 붙이는 것 | 서버가 쓰는 곳 |
|---|---|---|
| 옛 노드를 끝낸다(대체·보강) | 그 관계의 끝낼 표시 | 대체 제안으로 보여 사람이 끝낼 옛 노드를 고른다 |
| 할 일을 끝낸다(완료·취소) | 그 할 일의 변경 제안에 상태 | 기존 할 일 변경 제안으로 보여 사람이 할 일 API 로 반영한다 |

재언급으로 이번 회의의 노드를 끝내는 일은 사람이 검토에서 그 항목을 빼는 것으로 대신한다(APP-563). 서버는 확정 때 관계를 사람 선택 없이 저장한다.

### 프로젝트 지식 색인

- heymoa-ai DB 에 표 하나를 더한다. 행은 프로젝트의 현재 지식 노드와 할 일이고 (id, revision)·종류·내용·임베딩·색인 판을 갖는다. 서버 원본에서 언제든 다시 만들 수 있는 파생 데이터이고 `heymoa` DB 에 쓰지 않는다.
- **따라잡기.** 요청 `approvalVersion` 이 색인 판과 다르면 서버 지식 목록 조회를 요청 판으로 고정해 처음부터 끝까지 읽는다. 목록에 없는 행은 지우고 (id, revision) 이 바뀐 행만 임베딩한다. 같은 프로젝트의 따라잡기는 한 번에 하나만 돈다. 판이 같으면 서버를 읽지 않는다. 읽기 비용은 프로젝트 크기에 비례하고 회의 분석마다 한 번이다.
- **후보.** 이번 회의 명제마다 표면형·의미 두 축 순위를 합쳐(실시간 선별 `application/services/live/retrieval.py` 와 같은 방식) 상위 후보를 고르고, Graph Retriever 로 저장된 관계를 따라 넓힌다. 채팅 lane 과 같은 서버 어댑터(`infrastructure/server/knowledge_graph.py`)를 분석 lane 에도 조립한다.
- 서버가 요청 판을 읽어 줄 수 없으면(다른 확정이 판을 올려 409) 프로젝트 대비 호출 실패로 본다.

### 참조 모양

- 프로젝트 항목 참조는 노드·할 일 모두 승인 참조(`APPROVED`, itemId·revision)다. 노드 revision 은 동결 판이라 늘 같은 값이고, 할 일 revision 은 할 일 판이다. 둘은 항목 종류(할 일이면 `ACTION_ITEM`)로 가른다. 서버 1단계 이관 코드가 이미 이 모양으로 내보내므로 서버 코드와 AI 지식 리더·Graph Retriever·값 검사(`application/dto/project_analysis/input.py`·`application/dto/knowledge_graph.py`)를 바꾸지 않는다.
- 새 참조는 둘이다: 화자(요청 `speakers` 의 id), 참여자(계정·임시 참여자 id).
- CONCEPT_SUMMARY 는 프로젝트 원본 전체를 싣는 방식을 유지하고, 할 일의 담당·기한만 서버 조회와 같은 모양으로 바뀐다(사람은 종류·id·표시 이름, 풀리지 않은 회의 라벨은 노트·라벨 원문).

### 규칙을 어긴 판정

APP-579 원칙을 새 필드에 넓힌다. 버린 판정은 사유와 함께 로그·지표로 남기고 나머지는 보낸다.

| 어긴 것 | 처리 |
|---|---|
| 할 일이 아닌 명제의 담당·기한, 요청 밖 참조, 확정 값과 같이 온 후보 | 그 명제의 담당·기한을 미정·후보 없음으로 둔다 |
| 도착이 현재 노드·할 일이 아니거나, 종류 정의가 허용하지 않는 출발·도착 | 그 관계를 버린다 |
| 할 일 변경 제안의 대상이 할 일이 아니거나 담당이 요청 밖 참조 | 그 제안이나 필드를 버린다 |

### COMPARISON 과 구형 lane 제거

- `ProjectPurpose` 에서 COMPARISON 을 없애고 비교 입출력·생성·검증·보관 코드와 프롬프트를 지운다. CONCEPT_SUMMARY 가 함께 쓰는 실행·보관 뼈대는 남긴다.
- `POST /internal/v1/analyses`, 구형 callback, 「문제」의 섹션 lane 파일과 구형 결과 eval(`tests/evaluation/analysis/test_quality.py`·`rules.py`·`loading.py`)을 지운다. `tests/evaluation/analysis/cases/` 전사는 새 골든 셋 재료로 옮긴다.
- **보조 전사 색인은 회의 분석으로 옮긴다.** 회의 분석 실행이 요청을 받으면 구형 서비스와 같은 방식으로 `TranscriptIndexingService.index_transcript` 를 분석과 나란히 건다. 입력은 회의 분석 요청의 발화와 그 시작 시각이고, 실시간 단위가 이미 덮었으면 건너뛰고 아니면 다시 자른다. 채팅 검색은 조각의 시각이 없으면 0 으로 읽어(`infrastructure/persistence/search/trgm.py`·`vector.py`) 결과에 `[00:00]` 이 찍히므로 시각을 함께 받는다. 색인 실패는 분석 결과를 바꾸지 않고 로그로만 남기며, 분석이 끝나거나 실패하면 색인 작업을 회수한다. 계약은 바뀌지 않는다.
- 지운 프롬프트의 Langfuse 등록 정리와 새 프롬프트 등록은 PRO-34 마감 때 한다.

### 평가

`tests/evaluation/meeting_analysis/` 에 골든 셋 둘을 두고 `eval` 마커로만 돌린다. 새 프롬프트는 Langfuse 등록 전이라 브랜치 프롬프트로 잰다.

| 셋 | 재는 것 |
|---|---|
| 담당·기한 | 틀린 확정 담당 비율, 근거가 약할 때 미정으로 남는지, 기한 날짜 일치, 같은 입력 재실행 일치 |
| 충돌 | 충돌·대체 관계의 정밀도·재현율, 방금 확정된 항목이 다음 분석 후보에 잡히는지 |

기준선 값은 첫 측정 뒤 각 eval 모듈에 둔다.

### 배포 순서

양쪽 모두 모르는 필드를 거절하므로(AI `presentation/schemas/base.py` `Wire`, 서버 콜백 리더) 혼합 버전은 호환되지 않는다. [docs/openapi.yaml](docs/openapi.yaml) 제안으로 이름을 먼저 맞추고 heymoa-ai·heymoa-server 가 같은 이름으로 구현한다. `openapi3-ai.yml` 정본은 구현을 따라 고치고 세 레포 `pro-34` 를 dev 에 함께 병합한다([출시와 되돌리기](../../docs/rollout.md)).

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| 확정 뒤 재점검이 사람이 고친 내용으로 관계·끝낼 노드·할 일 변경을 다시 판정한다 | 흐름이 한 단계 늘고 비교 계약·편입 콜백·재요청 경로가 양쪽에 생긴다. 사용자가 흐름을 줄이기로 했다 |
| 담당·기한·프로젝트 대비를 새 영역으로 둔다 | 영역 enum·요청 상한·서버 리더·재사용 경로가 늘어난다 |
| 관계·담당·프로젝트 대비를 한 호출에 담는다 | 판정마다 읽어야 할 입력이 달라 리트리버를 가를 수 없고, 골든 셋을 판정별로 잴 수 없다 |
| 호출 셋을 병렬로 돌린다 | AI 흐름의 병렬이 이미 복잡하고 프롬프트 캐시에도 불리하다. 지연은 차례 실행으로 받는다 |
| 프로젝트 대비 실패 때 RELATIONS 는 성공하고 "판정 못 함"을 싣는다 | 재점검이 없어 그 회의가 판정 없이 확정되고 다시 판정할 기회가 없다 |
| 색인 없이 현재 결정·할 일 목록을 상한 안에서 입력에 넣는다 | 표현이 달라도 뜻이 같은 항목을 못 찾고, 상한을 넘으면 오래된 항목을 조용히 빠뜨린다 |
| 서버에 판 이후 변경분 조회를 둔다 | 따라잡기는 회의 분석 때만 일어나고, 서버에 판 번호 칼럼·조회가 는다 |
| 충돌을 관계와 별개의 목록으로 낸다 | `ProjectRelationKind` 에 충돌이 이미 있고 서버가 관계를 저장하므로 두 벌이 된다 |
| 모델이 끝낼 노드와 할 일 상태를 관계와 따로 낸다 | 관계와 두 벌이 되어 어긋날 수 있다. 코드가 관계 종류 정의에서 붙이면 어긋나지 않는다 |
| 서버가 관계 종류로 대체·완료를 가려낸다 | 서버가 AI 소유 어휘에 묶인다(APP-563) |
| 사전 안건을 안건 소속 관계의 끝점으로 둔다 | APP-563 이 사전 안건을 관계 끝점으로 저장하지 않기로 했다. 안건의 결론은 회의 항목이 담는다 |
| 네 값을 요청 최상위에 둔다 | 결과가 달라져도 `inputVersion` 이 같아 재사용이 틀린 결과를 가져온다 |
| 분석 기준 날짜를 요청 보관 날짜로 둔다 | 화자 분리 지연·재요청이 날을 넘기면 회의에서 말한 상대 기한이 밀린다 |
| 실시간 입력에 사전 안건을 싣는다 | 실시간 lane 은 회의 도중의 일이라 이 흐름 밖이고 실시간 스냅샷 계약이 병합에 끼어든다 |
| 명제 판 이력을 요청에 싣는다 | 최신 내용이 정정을 반영하고 경위는 인용 발화에 있다 |
| 노드는 id 하나, 할 일은 id·판으로 참조를 가른다 | 서버 1단계 코드와 AI 리더가 이미 승인 참조 하나로 돌고, 가르면 AI 에서 그 참조에 기대는 src 30·tests 43 파일이 바뀐다. 노드에 판이 필요해지면 그때 가른다 |
| 보조 전사 색인을 없애고 실시간 lane 에만 맡긴다 | 실시간 lane 이 다 덮지 못한 노트가 채팅 전사 검색에서 조용히 빠진다 |
| 색인 전용 내부 경로를 남기고 서버가 부른다 | 서버가 지운 호출과 계약이 다시 생긴다 |
| 발화 시각 없이 순번 순서로 색인한다 | 채팅 검색 결과의 시각이 `[00:00]` 으로 틀리게 보인다. 시각 표시를 빼도록 고치면 그 노트는 "언제 나온 말인지"를 답하지 못한다. 서버가 시각을 이미 갖고 있다 |
| `workspaceId`·`requestedBy` 를 `inputs` 에 둔다 | 결과를 바꾸지 않는 권한 문맥이라 `inputVersion` 에 들어갈 이유가 없다 |
| APP-569 를 하위 이슈로 나눈다 | 사용자가 한 이슈로 정했다. 계약을 이 spec 제안으로 먼저 내 서버가 기다리지 않게 한다 |

## 범위 밖

- 확정 뒤 재점검·편입 — APP-563 이 없앴다
- 커뮤니티 계산·보관 — 다음 프로젝트
- 실시간 입력의 사전 안건 — 별도 이슈
- 흐름 계기·검토본·확정·관계 저장·할 일·사전 안건 저장과 서버 수신 대조 — APP-563
- 담당·기한·프로젝트 관계·대체·할 일 변경 제안 표시 — APP-464
- 세 서비스를 함께 띄우는 통합 테스트 공간 — PRO-34 밖
- 프로젝트 간 연결(코드 삭제됨), 엔터티·언급 층, 유효 구간

## 실패와 되돌리기

| 실패 | 감지 | 결과와 복구 |
|---|---|---|
| 호출 셋 중 하나 실패, 출력이 스키마로 안 읽힘 | RELATIONS 실패 callback | SUMMARY 도 실패, 흐름 상태 분석 실패, 서버 재요청 |
| 지식 따라잡기 실패, 요청 판 409 | 프로젝트 대비 실패로 같은 경로 | 재요청 때 새 판으로 다시 읽는다 |
| 규칙을 어긴 판정 | 버린 사유 로그·지표 | 그 판정만 빠진다 |
| 색인 표 손상·임베딩 모델 교체 | 따라잡기 오류, 차원 불일치 | 표를 비우면 다음 분석이 다시 채운다 |
| 보조 전사 색인 실패·시간 초과 | 로그 | 분석은 영향 없다. 그 노트는 다음 회의 분석 요청(재요청 포함) 때 다시 색인한다 |

- 감지하지 못할 수 있는 것: 버린 판정이 늘어 품질이 떨어지는 것. 지표를 보지 않으면 모른다.
- 사용자가 수용한 위험: 사람이 검토에서 고친 내용은 다시 판정되지 않고, 저장되는 프로젝트 관계는 분석 때 원장 명제를 기준으로 한다. 프로젝트 대비가 실패하면 재요청 전까지 검토가 막힌다. 호출이 차례로 돌아 분석 지연이 는다. 한 이슈라 PR 이 크다. 골든 셋 기준선이 나오기 전까지 품질을 판정할 수 없다.
- 되돌리기: 코드는 세 레포 `pro-34` 를 함께 되돌린다. AI DB 색인 표는 파생 데이터라 마이그레이션을 되돌려 지워도 원본을 잃지 않는다. heymoa-ai 쪽에 되돌릴 수 없는 지점은 없다.

## 열린 질문

- [ ] 발화 창 크기, 프로젝트 대비 후보 수·확장 깊이의 값. 두 골든 셋으로 정한다
- [ ] 프로젝트 대비 실패의 처리. 서버 세션의 사용자는 처음에 "판정 못 함 상태 표시"를 골랐고 이 spec 은 RELATIONS 실패로 정했다. APP-563 spec 열린 질문과 같은 확인이고 답이 나면 닫는다

## 성공 기준

- [ ] 회의 분석 요청의 분석 기준 날짜·`approvalVersion`·참여자 목록·사전 안건이 `inputs` 에 있고, 넷 중 하나만 달라도 `inputVersion` 이 다르다
- [ ] 회의 분석 결과의 모든 할 일 명제에 담당·기한 상태(확정 값, 또는 미정과 후보)가 있고 할 일이 아닌 명제에는 없다
- [ ] 담당과 후보는 요청 `speakers`·참여자 목록 안의 참조뿐이고 이름 원문이 없다. 말한 사람의 담당은 화자 참조다
- [ ] 같은 요청 본문을 다시 돌리면 상대 기한이 같은 날짜로 계산된다
- [ ] 프로젝트 관계의 도착은 요청 판의 현재 노드·할 일뿐이고, 사전 안건은 결과의 어떤 참조에도 나오지 않는다
- [ ] 끝낼 표시와 할 일 변경 제안의 상태는 관계 종류 정의에서만 붙고, 대체·보강 관계에는 끝낼 표시가, 완료·취소 관계에는 대상 할 일의 상태 변경 제안이 반드시 있다
- [ ] 방금 확정된 결정이 다음 회의 분석의 프로젝트 대비 후보에 잡히고, 요청 판이 색인 판과 같으면 서버 지식 목록을 읽지 않는다
- [ ] 프로젝트 대비 호출이나 따라잡기가 실패하면 RELATIONS·SUMMARY 가 실패로 끝난다
- [ ] 규칙을 어긴 판정은 버려지고 사유가 로그·지표에 남으며 나머지는 보내진다
- [ ] 실시간 단위가 전사를 다 덮지 못한 노트는 회의 분석 요청 뒤 채팅 전사 검색에 잡히고, 다 덮은 노트는 다시 자르지 않으며, 색인 실패가 분석 결과를 바꾸지 않는다
- [ ] COMPARISON 목적, `POST /internal/v1/analyses`·구형 callback·섹션 lane 코드와 설정이 없고 검사 넷이 통과한다
- [ ] 담당·기한·충돌 골든 셋이 있고 틀린 확정 담당 비율과 충돌·대체 관계의 정밀도·재현율 첫 측정값이 기록된다
- [ ] `openapi3-ai.yml` 정본이 병합 전 구현과 같다
