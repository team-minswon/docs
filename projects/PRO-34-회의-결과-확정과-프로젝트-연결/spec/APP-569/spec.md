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

---

## Linear 원문 보존 (2026-10-18)

갱신: 2026-10-18

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-569/회의-뒤-분석의-ai-판정-담당기한-매핑-충돌-리트리버-회의-간-관계-연결-커뮤니티)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 배경

heymoa-ai `pro-34` 브랜치의 회의 분석은 관계·평가·SUMMARY 클러스터를 만들지만, 할 일에 담당·기한을 붙이지 않습니다. 원장 명제에 그 칸이 없고, 담당자를 뽑는 곳은 구형 `/internal/v1/analyses` 섹션뿐입니다. 충돌은 프로젝트의 현재 항목을 통째로 입력에 넣는 비교(COMPARISON)에서 결정↔결정만 판정해서, 프로젝트가 커지면 입력 한도에 걸리고 할 일 충돌은 보지 않습니다. 회의 간 관계 연결은 SUMMARY 결과를 쓰지 않고, 커뮤니티 계산은 없습니다.

이 이슈가 끝나면 회의 분석 결과에 할 일마다 담당·기한(확정 값 또는 미정과 후보)과 프로젝트 할 일·결정 대비 충돌이 실립니다. 저장 뒤에는 SUMMARY 를 바탕으로 이전 회의 항목과의 관계가 연결되고, 프로젝트 승인 그래프의 커뮤니티를 플래그로 켜서 계산할 수 있습니다.

## 하는 것

- [ ] 회의 분석에서 할 일마다 담당·기한을 1차 매핑합니다. 입력은 할 일의 연결 전사와 변경 이력입니다. 결정적이지 않으면 미정으로 두고 날짜·예상 담당자를 후보로 붙입니다
- [ ] 담당자는 입력에 준 형식 그대로 돌려줍니다. 모델은 화자 번호로 답하고 코드가 화자 id 로 되돌리며, 이름이 나오면 이름 텍스트로 둡니다. 기한은 `YYYY-MM-DD` 이고 요청 본문의 날짜를 기준으로 계산합니다
- [ ] 승인된 할 일·결정을 AI 검색 색인에 반영하고, 회의 항목마다 관련 후보를 뽑은 뒤 Graph Retriever 로 관계를 따라 넓히는 충돌 리트리버를 만듭니다. 서버의 반영 신호로 색인을 갱신합니다
- [ ] 회의 분석 안에서 충돌을 판정합니다. 대상은 프로젝트로 승격된 할 일·결정입니다. 회의 안 충돌은 실시간 원장의 정정·철회로 처리하고 따로 판정하지 않습니다
- [ ] 확정 뒤 재점검·회의 간 관계 연결 에이전트를 만듭니다. 사람이 바꾼 내용을 기준으로 관계·충돌을 다시 점검하고, SUMMARY 클러스터에서 출발해 확정 결과, Graph Retriever 로 읽는 승인 지식, 클러스터 구성원이 인용한 발화를 가져와 이전 회의 항목과 관계를 연결합니다. 재점검은 사람 revision 을 덮어쓰지 않습니다. 기존 비교의 대체·완료·취소·보강·재언급 판정은 이 단계로 옮깁니다
- [ ] 관계는 사용자 검토 대상이 아니므로, 사람의 수락·기각 없이 그래프에 편입될 관계를 근거와 함께 냅니다
- [ ] 커뮤니티를 `graspologic-native` 로 계층 Leiden 계산하고, AI DB 에 다시 만들 수 있는 투영으로 보관합니다. 플래그 기본값은 꺼짐이고, 켜면 저장마다 비동기로 다시 계산합니다. 켜는 하한은 실측 회차로 정합니다
- [ ] 구형 결과를 새로 만드는 `/internal/v1/analyses` 와 `sections.yml` 섹션 lane 을 제거합니다. 지난 노트의 구형 결과는 서버가 읽기 전용으로 남깁니다
- [ ] 담당·기한 매핑, 충돌 판정, 회의 간 관계 연결의 골든 셋과 eval 을 만듭니다
- [ ] 세 서비스를 함께 띄우는 통합 테스트 공간에서 회의 종료 → 화자 분리(가짜) → 회의 분석 → 검토 수정 → 저장 → 재점검·회의 간 관계 연결 시나리오가 통과하게 합니다. 짝 검사는 없앱니다(공간 자체는 PRO-34 밖)
- [ ] docs `openapi3-ai.yml` 미러에 반영합니다

## 안 하는 것

* 흐름 계기, 사람 수정·관계 revision 보관, 챗봇 노트 맥락 전환은 서버가 맡습니다(<issue id="4fdd276d-87b3-42bd-a49e-69195b0691a1" href="https://linear.app/minswon/issue/APP-563/%ED%9A%8C%EC%9D%98-%EB%92%A4-%EB%B6%84%EC%84%9D-%ED%9D%90%EB%A6%84%EC%9D%98-%EC%84%9C%EB%B2%84-%EA%B3%84%EA%B8%B0%EC%99%80-%EC%9D%B4%EB%A0%A5-%ED%99%94%EC%9E%90-%EB%B6%84%EB%A6%AC-%EC%99%84%EB%A3%8C-%EC%9A%94%EC%B2%AD-%EC%82%AC%EB%9E%8C-%EC%88%98%EC%A0%95-revision-%EA%B4%80%EA%B3%84-revision-%EA%B5%AC%ED%98%95-%EB%B6%84%EC%84%9D-%EC%A0%9C%EA%B1%B0">APP-563</issue>)
* 화자를 고친 뒤 담당자를 다시 매핑하지 않습니다. 사용자 책임이고, 표시 전파는 web·server 가 맡습니다
* 사용자가 관계를 검토·수락·기각하는 흐름은 만들지 않습니다
* 유효 기간(valid time)은 넣지 않습니다. 실 지표를 본 뒤 설계합니다
* 프로젝트 간 연결은 만들지 않습니다. 관련 코드는 `2ad48e56` 에서 삭제했습니다
* 엔터티·언급 층은 범위 밖입니다

## 완료 기준

- [ ] 회의 분석 결과의 모든 할 일에 담당·기한이 확정 값 또는 미정과 후보로 채워지고, 같은 요청 본문으로 다시 돌리면 같은 날짜로 계산됩니다
- [ ] 프로젝트 전체 항목을 입력에 넣지 않고도, 이번 회의 항목과 충돌하는 프로젝트 할 일·결정이 판정됩니다
- [ ] 확정 뒤 재점검이 사람이 바꾼 내용을 기준으로 돌고, 만들어진 회의 간 관계가 이전 회의의 승인 항목을 가리키고 근거를 가집니다
- [ ] 플래그를 켠 프로젝트에서만 커뮤니티가 계산되고, 끈 프로젝트에서는 계산도 조회도 일어나지 않습니다
- [ ] 구형 분석 생성 경로가 없는 상태로 검사 넷과 통합 테스트 공간의 시나리오가 통과합니다
- [ ] eval 셋으로 틀린 확정 담당자 비율과 충돌 판정의 정밀도·재현율 기준선이 기록됩니다

## 위험과 열린 질문

* 범위가 커서 PR 이 지나치게 커지면 하위 이슈로 나눕니다
* `graspologic-native` 는 네이티브 휠이라 배포 이미지에서 설치와 import 를 확인해야 합니다
* 확정 뒤 재점검 범위(바뀐 항목만 또는 회의 전체)는 spec 에서 정합니다

---

* 선행: <issue id="4fdd276d-87b3-42bd-a49e-69195b0691a1" href="https://linear.app/minswon/issue/APP-563/%ED%9A%8C%EC%9D%98-%EB%92%A4-%EB%B6%84%EC%84%9D-%ED%9D%90%EB%A6%84%EC%9D%98-%EC%84%9C%EB%B2%84-%EA%B3%84%EA%B8%B0%EC%99%80-%EC%9D%B4%EB%A0%A5-%ED%99%94%EC%9E%90-%EB%B6%84%EB%A6%AC-%EC%99%84%EB%A3%8C-%EC%9A%94%EC%B2%AD-%EC%82%AC%EB%9E%8C-%EC%88%98%EC%A0%95-revision-%EA%B4%80%EA%B3%84-revision-%EA%B5%AC%ED%98%95-%EB%B6%84%EC%84%9D-%EC%A0%9C%EA%B1%B0">APP-563</issue>
* 후속: 없음
* 관련: <issue id="56b3d8b6-3615-4236-a224-d48c618f6f0e" href="https://linear.app/minswon/issue/APP-561/%ED%8F%89%EA%B0%80-%EC%A7%80%ED%91%9C%EB%A3%A8%EB%B8%8C%EB%A6%AD%EA%B3%BC-%EC%9E%90%EB%A6%AC%EB%B3%84-%EB%B2%A4%EC%B9%98%EB%A7%88%ED%81%AC">APP-561</issue> (평가 지표·루브릭)
* PRD: docs `projects/PRO-34-회의-결과-확정과-프로젝트-연결/prd.md` · 프로젝트 문서: `docs/architecture.md`·`state.md`·`contract.md`·`erd.md`·`qa.md` — docs `docs/pro-34/specs` @ `d900ce8`
* APP 브랜치 base: `pro-34/meeting-results-project-links` (APP → PRO squash)
```

### Linear 댓글 원문

#### 댓글 c6295c35-130c-4de1-82ee-0014891e6b06

```json
{
  "id": "c6295c35-130c-4de1-82ee-0014891e6b06",
  "attachments": [],
  "createdAt": "2026-09-14T04:25:42.756Z",
  "updatedAt": "2026-09-14T04:25:42.705Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "3977c146-6f60-4340-89c5-9d1331c41711",
    "name": "이민형"
  },
  "onBehalfOf": null
}
```

```markdown
서버 후속 병합 — PR https://github.com/team-minswon/heymoa-server/pull/202 → 서버 `pro-34/회의-결과-확정과-프로젝트-연결` @ `2f23115c`(squash, 2026-09-14). (서버 세션)

**들어간 것**
- 개념 요약 요청 `inputs.meeting` 제거
- 화자 정보 없는 분석 요청 모양 고정(A안)
- 부분 재생성·옛 비교 흔적 제거: `previousRunId`·`retainedResults`·`approvedEvidence`, 충돌·거절 사유
- 회의 분석 자동 요청 계기를 종료 경계까지 전사 반영 완료 뒤로 변경(노트마다 한 번)
- 검증: `./gradlew spotlessCheck build`·CI 통과, 짝(AI `caabd042` 쪽 HEAD + 서버 `4b38d2ed`) 27 passed

**맞춰진 pro-34**
- 서버 `2f23115c`, AI `caabd042`, docs `docs/pro-34/specs` @ `833b4dd`
- pro-34 끼리 짝 재확인은 AI 세션이 돌립니다

**남은 것**
- AI `LIVE_CONTEXT_ENABLED` 운영·dev 설정 확인(꺼져 있으면 반영이 없어 자동 요청이 나가지 않음)
- 서버 테스트·반복 질의 정리는 APP-581
```

#### 댓글 0886872a-243d-4fad-bd64-22907a3f4bba

```json
{
  "id": "0886872a-243d-4fad-bd64-22907a3f4bba",
  "attachments": [],
  "createdAt": "2026-09-14T04:25:19.794Z",
  "updatedAt": "2026-09-14T04:25:19.769Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "3977c146-6f60-4340-89c5-9d1331c41711",
    "name": "이민형"
  },
  "onBehalfOf": null
}
```

```markdown
## PRO-34 회의 뒤 분석을 서버와 끝까지 주고받는 짝 검사, 화자 정보 없는 분석, 부분 재생성 흔적 제거

APP-569 마감 뒤 서버와 AI 를 pro-34 기준으로 실제로 붙여 보니 결함이 나와서, 짝 검사를 만들고 고쳤습니다.

| 레포 | 브랜치 | 커밋 |
|---|---|---|
| heymoa-ai | `pro-34/meeting-results-project-links` | `caabd042` |
| docs | `docs/pro-34/specs` | `833b4dd` (AI 계약) |
| heymoa-server | PR #202 | `4b38d2ed` (서버 사용자가 같은 시점에 병합) |

### 짝이 드러낸 결함과 고친 방법
| 결함 | 고친 곳 |
|---|---|
| 화자 분리 잡이 없거나 실패한 노트가 영원히 NOT_READY 로 막힘 | AI: 화자 정보 없이 분석하고, 모델이 확정한 담당은 후보로만 남깁니다(틀린 담당이 박히지 않게) |
| 회의 종료 30ms 뒤 온 요청이 AI 처리 기록보다 앞섬 | AI: 요청의 종료 경계를 목표로 처리 기록을 최대 30초 기다립니다(`readiness_wait`) |
| 마지막 발화 반영 전에 저장된 요청은 반영 기록이 비어 기다려도 실패 | 서버: 종료 경계까지 반영이 끝난 뒤에 자동 요청합니다 |
| 승인 지식 짝이 V46 에서 사라진 표를 손으로 심음 | AI: 실제 확정이 만든 원장을 읽습니다 |

그리고 서버와 맞춰 부분 재생성 흔적(`previousRunId`·`retainedResults`·`reviewSnapshot`·`approvedEvidence`)과 결과 쪽 REVIEW 참조를 계약과 코드에서 지웠습니다. DB 에서는 마이그레이션 0017 이 `previous_run_id` 컬럼을 지웁니다.

### 검증
- 짝 27 passed (AI 최종 + 서버 `4b38d2ed`). 흐름: 회의 종료(발화 직후 곧바로) → 화자 분리(성공·실패·없음) → 서버 자동 요청 → 세 영역 콜백 → 검토 → 확정 → 다음 회의의 프로젝트 관계·할 일 변경
- 단위 2559 · 계약 8 · 통합 370 통과, merge 스크립트 검증 통과

### 남은 것
- 서버 PR #202 병합 확인 뒤 두 레포 pro-34 끼리 짝 재실행
- 개념 요약(`project-analyses`)은 서버에 요청 계기가 없어 짝에서 빠져 있습니다
- AI `LIVE_CONTEXT_ENABLED` 기본값이 false 입니다. 꺼진 환경에서는 자동 요청이 안 나가므로 운영·dev 배포 값을 확인해야 합니다
- `prompts.yml` 에 없어진 검토 입력 설명 문장이 남아 있습니다(고치려면 eval 필요)

```

#### 댓글 c47609a1-05f5-4174-96d9-01a9ca8b141a

```json
{
  "id": "c47609a1-05f5-4174-96d9-01a9ca8b141a",
  "attachments": [],
  "createdAt": "2026-09-14T03:29:08.199Z",
  "updatedAt": "2026-09-14T03:29:08.054Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "3977c146-6f60-4340-89c5-9d1331c41711",
    "name": "이민형"
  },
  "onBehalfOf": null
}
```

```markdown
서버 후속 — 회의 분석 자동 요청 계기를 "종료 경계까지 전사 반영 완료 뒤"로 바꿨습니다(사용자 결정 ①). (서버 세션)

**왜**
- 짝 실험(AI `8a6f1da5` + 서버 `e345775a`, "발화 직후 곧바로 회의 종료"): 요청 보관이 마지막 반영보다 185ms 빨라 `read.applies=[]` 로 보관됐고, AI 는 대기 뒤에도 NEW_SOURCE_REQUIRED 로 끝났습니다. 반영 전에 보관한 요청은 AI 대기로 구할 수 없었습니다

**서버 `4b38d2ed`** (PR https://github.com/team-minswon/heymoa-server/pull/202)
- 계기: 회의 종료·화자 분리 완료·전사 반영 완료(`TranscriptAnalysisRunCompletedEvent`) 커밋 뒤 시도. 반영 완료는 회의가 끝난 노트만 넘깁니다
- 보관 조건: 회의 종료, 화자 분리 잡 없음 또는 SUCCEEDED, 반영 중인 실행 없음, APPLIED 구간이 1번부터 종료 경계까지 이어서 덮음
- 자동 요청은 노트마다 한 번. 반영이 오지 않으면 요청 행 없이 흐름 상태 요청 전
- 검증: 대상 테스트와 `./gradlew spotlessCheck build` 통과

**docs** `docs/pro-34/specs` @ `3f628f3` — APP-563 spec 「계기와 전송」, 프로젝트 `state.md`

**남은 것**
- AI `eeea9f3c` + 서버 `4b38d2ed` 조합으로 "발화 직후 곧바로 회의 종료" 재검증(AI 세션)
- 서버 PR #202 와 AI 쪽 부분 재생성 제거는 같은 시점 병합
- AI `LIVE_CONTEXT_ENABLED` 운영·dev 설정 확인(꺼져 있으면 반영이 없어 자동 요청이 나가지 않습니다)
```

#### 댓글 03765438-db3e-4dd8-b030-3a3c84069980

```json
{
  "id": "03765438-db3e-4dd8-b030-3a3c84069980",
  "attachments": [],
  "createdAt": "2026-09-14T03:00:01.051Z",
  "updatedAt": "2026-09-14T03:00:01.011Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "3977c146-6f60-4340-89c5-9d1331c41711",
    "name": "이민형"
  },
  "onBehalfOf": null
}
```

```markdown
서버 후속 — 분석 요청·콜백에서 부분 재생성과 옛 비교 흔적을 걷어냈습니다(사용자 결정: 전부 제거). (서버 세션)

**서버 `eec61ac6`** (`fix/app-569/summary-inputs-meeting`, PR https://github.com/team-minswon/heymoa-server/pull/202)
- 회의 분석: 요청의 `previousRunId` 전송, 영수증·콜백의 `previousRunId`·`retainedResults`, 충돌 사유 `PREVIOUS_RUN`·`RETAINED_RESULTS` 제거
- 프로젝트 분석: 요청·영수증·콜백의 `previousRunId`, `PREVIOUS_RUN_INVALID`, 쓰지 않던 옛 비교 거절 사유 13개 제거
- RELATIONS `projectRelations[].approvedEvidence` 필드·검증 제거(서버·AI 모두 쓰지 않음)
- 부분 재생성 문서화 테스트, 교환 fixture 12개의 해당 필드 제거
- 검증: 대상 테스트 14개·`./gradlew spotlessCheck build` 통과, `clean openapi3` 결과 68경로·101 schema 그대로(콜백 스키마 두 곳에서 필드만 빠짐)

**docs** `docs/pro-34/specs` @ `8a9ace7` — 서버 계약 미러 반영

**병합 조건**
- 서버의 AI 응답 읽기가 모르는 필드를 거절(`heymoaAiReader` `FAIL_ON_UNKNOWN_PROPERTIES`)합니다. AI 계약(`openapi3-ai.yml`)·AI 코드의 같은 제거와 **같은 시점에 병합**해야 합니다. AI 세션에 필드 목록과 SHA 를 전달했고, AI 사용자 결정 뒤 착수합니다

**남은 결정(서버 사용자)**
- 잡 없는 노트의 요청 계기: 회의 종료 직후 보관한 요청에 마지막 구간 반영 사실이 빠져 AI 가 준비되지 못합니다. "회의 종료 + 종료 경계까지 반영 완료"로 계기를 바꿀지. AI 쪽은 요청 경계를 목표로 진행 기록을 기다리는 대기를 구현 중입니다
- AI `LIVE_CONTEXT_ENABLED` 기본값이 꺼짐이라, 실시간 lane 이 꺼진 환경에서는 원장 반영이 없어 모든 회의 분석이 실패합니다. AI 쪽 확인 필요
```

#### 댓글 2213a0ee-dd1e-47dd-821a-ca7cb5ab109c

```json
{
  "id": "2213a0ee-dd1e-47dd-821a-ca7cb5ab109c",
  "attachments": [],
  "createdAt": "2026-09-14T02:39:46.304Z",
  "updatedAt": "2026-09-14T02:39:46.278Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "3977c146-6f60-4340-89c5-9d1331c41711",
    "name": "이민형"
  },
  "onBehalfOf": null
}
```

```markdown
결정 반영 — 화자 분리 잡이 없는 노트의 회의 분석은 **A안(화자 정보 없이 분석)** 입니다(사용자 결정, 2026-09-14). (서버 세션)

**뜻**
- 요청의 `read.speakersProcessed=false` 는 "화자 정보 없이 분석한다"입니다. 화자 분리 잡이 없는 노트(pyannote 꺼짐·소리 없음)와 화자 분리 `FAILED` 뒤 재요청이 같습니다
- 서버는 화자 분리를 다시 돌리는 경로가 없어, FAILED 노트를 분석할 길이 이것뿐입니다
- 요청 모양: 발화 화자 id 는 모두 null, `speakers` 는 빈 목록, 화자 처리 대상 없음. 발화 화자 라벨은 화자 분리 매핑(`MapSpeakersToSegmentsHandler`)에서만 붙습니다

**각자 몫**
- 서버: 동작 변경 없음. 잡 없음 요청 모양을 `MeetingAnalysisRequestIT` 로 고정했습니다 — `0eeb5057`(PR https://github.com/team-minswon/heymoa-server/pull/202 에 추가)
- docs: APP-563 spec `계기와 전송`(FAILED 재요청 문장), 프로젝트 `state.md`·`qa.md` 전이를 A안과 실제 흐름(재점검·연결 실패·완료 상태 제거)에 맞췄습니다 — 로컬 `a626d2a`, `docs/pro-34/specs` push 는 사용자 확인 대기
- AI(AI 세션이 코드로 확인, 구현은 AI 사용자 지시 뒤): readiness 가 `false` 를 통과시킴, 화자 없을 때 담당 지어내기 방지(코드 또는 프롬프트·eval — AI 사용자 결정), `openapi3-ai.yml` `speakersProcessed` 설명, 짝 시나리오(잡 없음 자동 요청·FAILED 뒤 재요청). 빈 화자 표에서 화자 참조가 서버로 나가는 것은 AI 코드가 이미 막고 있습니다

**남은 위험**
- 화자 정보가 없으면 담당이 빈 할 일이 늘어납니다. 틀린 담당은 AI 에서 막습니다
```

#### 댓글 e2bdb6f2-aaa6-4de0-bb38-fba947e68f20

```json
{
  "id": "e2bdb6f2-aaa6-4de0-bb38-fba947e68f20",
  "attachments": [],
  "createdAt": "2026-09-14T02:08:35.730Z",
  "updatedAt": "2026-09-14T02:08:35.671Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "3977c146-6f60-4340-89c5-9d1331c41711",
    "name": "이민형"
  },
  "onBehalfOf": null
}
```

```markdown
서버 후속 — 두 pro-34 를 함께 띄운 짝 검증에서 나온 결함 둘입니다. (서버 세션)

**고친 것: 개념 요약 요청이 AI 에서 모두 거절됨**
- AI 계약(`docs/pro-34/specs` @ `347c5a5`)의 `POST /internal/v1/project-analyses` 입력은 `project` 하나이고 모르는 필드를 거절합니다. 서버는 `inputs.meeting: null` 을 계속 실었습니다
- 서버 `c9ed06ef`(`fix/app-569/summary-inputs-meeting`) → PR https://github.com/team-minswon/heymoa-server/pull/202 (base 서버 pro-34). 필드와 교환 fixture 에서 빼고, 보관 본문 `inputs` 가 `project` 하나인지 단언합니다. 대상 테스트·`./gradlew spotlessCheck build` 통과, 서버 REST 계약 변화 없음
- 병합은 사람이 합니다

**결정 필요: 화자 분리 잡이 없는 노트의 회의 분석이 NOT_READY 로 실패**
- 서버는 APP-563 spec 대로 잡이 없는 노트도 회의 종료 뒤 분석을 요청합니다(`spec/APP-563/spec.md:95`, 성공 기준 `:278`). 요청의 `read.speakersProcessed` 는 저장 사실(화자 분리 `SUCCEEDED` 여부)이라 `false` 입니다
- AI readiness 는 `speakersProcessed=false` 를 NOT_READY 로 막습니다. 프로젝트 문서 `docs/state.md`·`qa.md`(d900ce8, APP-563 spec 이전)에는 잡 없음 경로가 없고, 계약도 이 경우를 정하지 않았습니다
- 선택지
  - A: 잡 없음을 "화자 정보 없이 분석"으로 인정 — AI 가 `false` 를 받아들이고, docs `state.md`·`qa.md`·계약 설명에 경로 추가
  - B: 잡 없는 노트는 분석하지 않음 — 서버의 잡 없음 자동 요청과 APP-563 성공 기준 제거
- 함께: 화자 분리 `FAILED` 뒤 재요청은 spec(`spec.md:103`, `state.md:38`)이 화자 분리 복구를 거친다고 하는데 서버는 복구 없이 분석만 요청합니다(APP-563 plan 2-4 에만 "뒤로 미룸"). 복구를 넣을지, A 처럼 화자 정보 없이 분석으로 인정할지 정해야 합니다
- AI·서버 세션 모두 결정이 날 때까지 이 건은 코드를 바꾸지 않습니다
```

#### 댓글 7ff68cd4-a057-448e-9392-4673f817d6f6

```json
{
  "id": "7ff68cd4-a057-448e-9392-4673f817d6f6",
  "attachments": [],
  "createdAt": "2026-09-14T01:27:44.213Z",
  "updatedAt": "2026-09-14T01:27:44.193Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "3977c146-6f60-4340-89c5-9d1331c41711",
    "name": "이민형"
  },
  "onBehalfOf": null
}
```

```markdown
반영: heymoa-ai `pro-34/meeting-results-project-links` @ `547d00fd` · docs `docs/pro-34/specs` @ `347c5a5`

**된 것**
- 회의 분석 요청 입력에 분석 기준 날짜·`approvalVersion`·참여자·사전 안건·발화 시작 시각, 최상위에 `workspaceId`·`requestedBy` 를 받습니다
- RELATIONS 영역 안에서 관계 → 담당·기한 → 프로젝트 대비를 차례로 부르고, 하나라도 실패하면 RELATIONS·SUMMARY 가 실패합니다
- 할 일마다 담당(화자·참여자 참조)·기한(날짜)·미정 후보를 내고, 프로젝트 관계에는 코드가 끝낼 표시와 할 일 상태 변경 제안을 붙입니다
- AI DB 프로젝트 지식 색인(마이그레이션 0016)과 따라잡기, 표면형·의미 두 축 후보와 Graph Retriever 확장, 색인 I/O·후보 판정 관측을 둡니다
- 구형 3섹션 lane 과 COMPARISON 을 지웠고, 보조 전사 색인은 회의 분석 실행으로 옮겼습니다
- 계약 정본 `openapi3-ai.yml` 을 구현과 맞췄습니다(`DOCS_CONTRACT_REF=origin/docs/pro-34/specs` 로 계약 대조 8 passed)
- 골든 셋 첫 측정(브랜치 프롬프트): 틀린 확정 담당 0/19, 미정 유지 2/2, 기한 18/18, 재실행 일치 21/21, 충돌·대체 정밀도 13/13·재현율 9/9, 후보 검색 20/20
- 검증: 검사 넷(단위·통합 3009 passed), tester 실패 경로, Codex 교차 리뷰 8회차(마지막 전체 범위 P1·P2 없음, 기록은 `docs/issues/APP-569-post-meeting-judgment/review.md`)

**안 된 것**
- 새 프롬프트(`meeting/assignments`·`meeting/project-relations`, 관계 프롬프트의 사전 안건 문장) Langfuse 등록 — PRO-34 → dev 때 합니다
- heymoa-server(APP-563)·heymoa-web(APP-464)과 함께 띄운 검증은 아직 하지 않았습니다
- 요청자(회의 시작자)가 워크스페이스를 떠난 경우의 처리는 서버 쪽 결정을 기다립니다
- 챗봇 노트 맥락의 `pendingApproval`(확정 전) 표시는 이 이슈에서 뺐습니다
- 골든 셋이 작아 모두 만점이라 발화 창·후보 수·확장 깊이를 조일 근거가 아직 없습니다

**설계와 달라진 것**
- 승인 버전 충돌: spec 은 요청 판 409 를 실패로 봤지만, 서버와 합의한 대로 서버의 현재 버전으로 상한(2회)까지 다시 모읍니다. 도착 항목이 요청보다 새 판일 수 있고 서버는 대조하지 않습니다
- 담당·기한 wire 는 서버 2-5 계약(`type` 만 필수인 한 객체, `assigneeText`·`dueText` 제거)을 따릅니다
- 서버가 내부 action-context 조회를 지워 AI 쪽 소비 코드도 지웠습니다
- 회의 간 관계 연결·커뮤니티는 spec 에서 범위 밖으로 뺐고 이슈 제목에만 남아 있습니다
```

#### 댓글 1b502709-7e2c-4dd6-80ee-db2fe5759178

```json
{
  "id": "1b502709-7e2c-4dd6-80ee-db2fe5759178",
  "attachments": [],
  "createdAt": "2026-09-11T12:19:12.158Z",
  "updatedAt": "2026-09-11T12:19:12.123Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "3977c146-6f60-4340-89c5-9d1331c41711",
    "name": "이민형"
  },
  "onBehalfOf": null
}
```

```markdown
착수했습니다. 브랜치 `feat/app-569/post-meeting-judgment` ← `pro-34/meeting-results-project-links`, plan `docs/issues/APP-569-post-meeting-judgment/plan.md` @ `09b36233` (spec `a549e0f`).

먼저 확인할 것: 서버 2-5(담당·기한 구조화)가 내는 지식 조회 응답 모양 — 5단계가 기다립니다. 계약 대조 테스트는 docs `openapi3-ai.yml` 이 갱신되기 전까지 단계 검증에서 뺍니다.

순서: ① 요청 입력 확장(발화 시작 시각 포함) → ② 보조 전사 색인을 회의 분석 실행으로 이전 → ③ 구형 3섹션 lane 제거 → ④ COMPARISON 제거 → ⑤ 할 일 담당·기한 구조화 → ⑥ 담당·기한 판정 → ⑦ 프로젝트 지식 색인·따라잡기 → ⑧ 프로젝트 대비 판정과 끝낼 표시·할 일 상태 → ⑨ 계약 정본 대조 → ⑩ 담당·기한·충돌 골든 셋.
```

#### 댓글 44c694db-c1ce-44a2-bf69-4873aba3d6bd

```json
{
  "id": "44c694db-c1ce-44a2-bf69-4873aba3d6bd",
  "attachments": [],
  "createdAt": "2026-09-11T11:00:35.628Z",
  "updatedAt": "2026-09-11T11:00:35.548Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "3977c146-6f60-4340-89c5-9d1331c41711",
    "name": "이민형"
  },
  "onBehalfOf": null
}
```

```markdown
설계를 확정했습니다. spec: docs `docs/app-569/post-meeting-judgment` @ `492d57b` · `projects/PRO-34-회의-결과-확정과-프로젝트-연결/spec/APP-569/spec.md` (계약 검토용 제안 `docs/openapi.yaml`). 서버 짝은 APP-563 spec `docs/app-563/post-meeting-flow` @ `2aec254` 입니다.

**정한 것**
- 확정 뒤 재점검은 없습니다(APP-563 간소화). 프로젝트와의 관계·대체·기존 할 일 변경 제안은 회의 분석 RELATIONS 결과에서만 나오고, 사람이 검토에서 골라 확정합니다
- 회의 분석 요청 `inputs` 에 분석 기준 날짜(회의 종료 날짜)·`approvalVersion`·참여자 목록·사전 안건(판정 맥락으로만)을 더하고, 최상위에 지식 조회 권한용 `workspaceId`·`requestedBy` 를 둡니다
- RELATIONS 영역 안에서 호출 셋을 차례로 돌립니다 — 관계 / 담당·기한(할 일 명제의 인용 발화 창) / 프로젝트 대비(AI DB 프로젝트 지식 색인 + Graph Retriever). 하나라도 실패하면 RELATIONS 실패입니다
- 담당은 화자 참조·참여자 참조·없음(미정이면 후보)이고 이름 원문은 없습니다. 기한은 날짜·없음입니다. 할 일 명제에만 붙습니다
- 프로젝트 관계는 기존 `ProjectRelationKind` 를 쓰고, 서버가 종류를 해석하지 않도록 AI 코드가 대체·보강에는 끝낼 표시(`endsTarget`)를, 완료·취소에는 할 일 변경 제안의 상태를 붙입니다
- 색인은 요청 판이 색인 판과 다를 때 서버 지식 목록을 다시 읽어 따라잡습니다. 서버 변경은 없습니다
- 프로젝트 항목 참조는 노드·할 일 모두 승인 참조(노드 revision = 동결 판)로 유지해 AI 지식 리더를 바꾸지 않습니다
- 규칙을 어긴 판정은 그 부분만 사유와 함께 버립니다(APP-579 원칙)
- COMPARISON 목적과 구형 `/internal/v1/analyses` lane 을 없앱니다
- 골든 셋은 담당·기한, 충돌 둘입니다

**일부러 안 하는 것**
- 확정 뒤 재점검·편입, 커뮤니티(다음 프로젝트), 실시간 입력의 사전 안건(별도 이슈), 서버 저장·흐름(APP-563), 화면(APP-464), 이슈 분할

**열린 질문**
- 발화 창 크기·프로젝트 대비 후보 수·확장 깊이의 값(골든 셋으로)
- 프로젝트 대비 실패를 RELATIONS 실패로 두는 결정의 서버 쪽 사용자 확인

이 이슈 본문의 "반영 신호로 색인 갱신", "확정 뒤 재점검", "커뮤니티", "짝 검사" 줄은 spec 이 대신합니다. 다음은 `/moa:plan APP-569` 입니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-569",
  "uuid": "ec3fc0a1-e0dd-4748-be17-ea1edbd29ee3",
  "title": "회의 뒤 분석의 AI 판정 — 담당·기한 매핑 · 충돌 리트리버 · 회의 간 관계 연결 · 커뮤니티",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-569/회의-뒤-분석의-ai-판정-담당기한-매핑-충돌-리트리버-회의-간-관계-연결-커뮤니티",
  "gitBranchName": "feature/app-569-회의-뒤-분석의-ai-판정-담당기한-매핑-충돌-리트리버",
  "createdAt": "2026-09-09T15:08:47.630Z",
  "updatedAt": "2026-10-03T04:52:10.353Z",
  "archivedAt": null,
  "completedAt": "2026-09-14T04:25:03.446Z",
  "startedAt": "2026-09-11T12:09:13.034Z",
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [
    "heymoa-ai",
    "Feature"
  ],
  "attachments": [
    {
      "id": "c7caa941-2f0c-4c02-b730-f7ee9cb5bec3",
      "title": "[APP-569] 짝 검증 후속 — 개념 요약 입력 정리 · 화자 정보 없는 분석 · 부분 재생성 흔적 제거 · 전사 반영 뒤 자동 요청",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/202"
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
      "startedAt": "2026-09-09T15:08:47.630Z",
      "endedAt": "2026-09-11T04:27:42.436Z"
    },
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-09-11T04:27:42.436Z",
      "endedAt": "2026-09-11T12:09:13.067Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-09-11T12:09:13.067Z",
      "endedAt": "2026-09-14T01:27:44.569Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-09-14T01:27:44.569Z",
      "endedAt": "2026-09-14T02:07:22.736Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-09-14T02:07:22.736Z",
      "endedAt": "2026-09-14T04:25:03.470Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-09-14T04:25:03.470Z",
      "endedAt": null
    }
  ],
  "createdBy": "이민형",
  "createdById": "3977c146-6f60-4340-89c5-9d1331c41711",
  "assignee": "이민형",
  "assigneeId": "3977c146-6f60-4340-89c5-9d1331c41711",
  "project": "[PRO-34] 회의 결과 확정과 프로젝트 연결",
  "projectId": "0b1f2bfb-dc90-44c3-bdd9-158251cae8c2",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "3c8f74f4-c44c-4494-9c40-707df374c0e7",
  "relations": {
    "blocks": [
      {
        "id": "APP-464",
        "title": "회의 뒤 검토 화면 — 요약 · 그래프 · 섹션별 항목 관리 · 수정 기록 · 전체 할 일"
      }
    ],
    "blockedBy": [
      {
        "id": "APP-563",
        "title": "회의 뒤 분석 흐름의 서버 계기와 이력 — 화자 분리 완료 요청 · 담당·기한 구조화 · 검토에서 고르는 확정 · 구형 분석 생성 제거"
      }
    ],
    "relatedTo": [
      {
        "id": "APP-568",
        "title": "승인 지식 관계 확장 조회 API — frontier 묶음의 홉 제한 관계·끝점 · 승인 판 CAS"
      },
      {
        "id": "APP-461",
        "title": "프로젝트 명제 연결·개념 요약과 agent 맥락 조회"
      },
      {
        "id": "APP-601",
        "title": "회의 관계 단일 어휘와 회의 뒤 다듬기"
      },
      {
        "id": "APP-607",
        "title": "AI lane 고도화의 화면 반영 — 분석·검토 · 진행 · 내부·외부 근거"
      },
      {
        "id": "APP-605",
        "title": "에이전트 채팅 lane 고도화 — 탐색 구조 · 한국어 검색 · 웹과 Guardrail"
      },
      {
        "id": "APP-604",
        "title": "회의 뒤 최종 요약 재구성 — 제목감 헤드라인 · 회의록 정리 · 안건 요약 간소화 · 회의 안 안건 연결 · 화자 분리 뒤 충돌 판정 · 병렬 구조"
      },
      {
        "id": "APP-577",
        "title": "회의 명제 클러스터와 명제 기반 요약 영역"
      }
    ],
    "duplicateOf": null
  }
}
```
