# AI agent workflow

갱신: 2026-08-19

이 문서는 PRO-33에서 ai agent가 맡는 계산과 server가 맡는 저장을 분리한다. 근거는 `heymoa-ontology`의 2026-08-18 `S3` workflow 명세와 실제 `StateGraph` 구현이다. 연구 저장소의 실험 수치를 제품 목표로 옮기지 않고, 시험된 구조·미구현 영역·기각된 구조를 구분해 다시 썼다.

## 한 문장 원칙

**모델은 줄을 쓰고, 코드는 전이를 만들며, 사람은 확정한다.**

- 모델의 안정적인 산출물은 화면에 보일 문장과 눈앞의 근거에 대한 국소 추출이다.
- `kind`, 상태, 관계 같은 전역 판정을 항목의 정체나 승인 근거로 사용하지 않는다.
- 줄의 정체는 `event_id`다. 후처리가 이름을 바꿔도 같은 줄과 근거 이력으로 남는다.
- 승인 전 줄은 끝까지 후보다. 확정은 줄의 속성을 바꾸는 연산이 아니라 별도의 사람 행위다.

## 주기별 진입점

```mermaid
flowchart LR
    SEG["끝난 전사 묶음"] --> LIVE["실시간 상태 델타<br/>발화 묶음마다"]
    LIVE --> SCREEN["실시간 화면<br/>논의 중 줄·근거"]
    LIVE --> STORE[("후보 전이·근거")]
    STORE --> POST["후처리<br/>세션 종료 또는 별도 주기"]
    POST --> PUT["지식 효과 제안<br/>분류·추출·knowledge-putting"]
    PUT --> RECORD["회의 기록 후보<br/>추가·이름 보정·그래프 효과"]
    RECORD --> HUMAN["사람<br/>확인·부인·미룸·수정"]
    HUMAN --> CONFIRMED[("확정 항목·근거")]
    CONFIRMED --> PROJECTION["검색 projection<br/>승인 revision마다"]
    PROJECTION --> SEARCH["RRF retrieval<br/>질의마다"]

    classDef server fill:#dbeafe,stroke:#2563eb,color:#172554,stroke-width:2px
    classDef ai fill:#f3e8ff,stroke:#9333ea,color:#3b0764,stroke-width:2px
    classDef web fill:#f3f4f6,stroke:#6b7280,color:#111827,stroke-width:2px
    class STORE,CONFIRMED server
    class LIVE,POST,PUT,PROJECTION,SEARCH ai
    class SCREEN,RECORD,HUMAN web
```

주기가 다르므로 이 흐름을 하나의 장기 실행 graph로 합치지 않는다. 실시간, 후처리, 사람 행동, 검색은 각각 별도 진입점을 가진다.

## 실시간 상태 델타 StateGraph

`S3`는 ontology 연구의 세 번째 실험 구조를 가리키는 코드명이다. 제품 개념은 “상태 델타 기반 실시간 맥락 추출”이다.

### 위상

```mermaid
stateDiagram-v2
    [*] --> BUILD_CONTEXT
    BUILD_CONTEXT --> INVOKE_MODEL
    INVOKE_MODEL --> PARSE_DELTAS
    PARSE_DELTAS --> APPLY_DELTAS
    APPLY_DELTAS --> [*]
```

`invoke-model` node에만 timeout·연결 실패용 RetryPolicy를 붙인다. parse 오류는 별도 graph node로 우회하지 않고 결과의 typed error로 반환한다.

실제 LangGraph 위상은 네 node다.

| node | 입력 | 출력 | 책임 |
|---|---|---|---|
| `build-context` | 현재 화면, 직전 발화와 그 발화가 건드린 줄, 이번 전사 묶음 | 렌더링한 동적 맥락 | 고정 prompt와 세션 머리를 건드리지 않고 층 2~4만 조립 |
| `invoke-model` | 조립한 맥락 | raw 응답 | 발화 묶음당 한 번 호출. timeout·연결 실패에만 제한 재시도 |
| `parse-deltas` | raw 응답 | `Delta[]`, parse error | 알려진 필드를 파싱하고 미지 필드는 `extra`에 보존 |
| `apply-deltas` | 현재 `Screen`, `Delta[]`, 근거 segment IDs | `Transition[]`, 변경된 `Line[]` | 모델에 변화 종류를 묻지 않고 before/after diff로 전이를 유도 |

`classify → plan-lookups → bind-event → plan-relations` 같은 조회·관계 판정 node를 실시간 S3에 두지 않는다. S3는 모델이 기존 화면에서 새 줄을 열거나 기존 줄을 고치는 delta를 직접 낸다. 분류·추출·knowledge-putting은 회의 기록 후보가 고정된 뒤 별도 실행으로 제안만 만든다.

### 상태와 context

| 구분 | 들어가는 것 | 수명·보안 |
|---|---|---|
| `S3State` | 한 전사 묶음의 순서·segment IDs·본문, 현재 화면, 직전 발화, raw 응답, deltas, transitions, touched lines, error | 호출 한 번 동안만 사용. 세션 전체 버퍼·credential을 넣지 않음 |
| `S3Context` | session ID, 고정한 세션 머리, prompt template, model handle, prompt hash | 실행 중 불변. 권한·credential·port handle은 여기에만 둠 |
| PostgreSQL | line, transition, evidence, 발행 기록과 사람 확인 | 지속 상태의 정본. agent state로 복제하지 않음 |

실시간 graph에는 checkpointer와 LangGraph store를 붙이지 않는다. 복구는 server가 보존한 확정 전사 묶음을 같은 식별자로 다시 보내는 방식이며, 저장 적용은 멱등이어야 한다.

## 모델 입력의 다섯 층

| 층 | 내용 | 바뀌는 시점 | 규칙 |
|---|---|---|---|
| 0 | 줄·상태·근거·편집·출력 계약 | 배포 | prompt hash로 식별하며 회의 정보를 넣지 않음 |
| 1 | 회의 제목·참가자·프로젝트와 사용자가 확정한 시작 맥락 | 세션 시작 한 번 | 세션 중 다시 조립하지 않음 |
| 2 | 모델에 보이는 열린 줄 | 줄 추가·제자리 수정 | 연 순서를 유지하고 `WITHDRAWN`과 `INSIGHT`를 제외. 사람 화면의 순위와 분리 |
| 3 | 직전 발화와 그 발화가 건드린 줄 | 매 호출 | 층 2와 같은 kind 제외 규칙을 적용해 숨긴 line ID가 새지 않게 함 |
| 4 | 조각 병합한 이번 전사 묶음 | 매 호출 | 잘린 조각 하나가 아니라 근거로 보존할 묶음 전체 |

회의 중에는 발화마다 검색 결과를 층 2에 끼워 넣지 않는다. 입력 prefix가 계속 바뀌어 캐시와 TTFT를 해치고, 현재 ontology 실험은 회의 안 lane별 검색 경로의 근거를 확보하지 못했다. 이전 회의의 맥락을 넣는다면 사용자가 확정한 연결만 세션 시작 시 층 1에 bounded input으로 고정한다.

## 분류·추출·전이의 경계

### 모델이 내는 것

- `line_id`, `kind`, `content`, `state`, `evidence_role`
- 필요할 때 `value`, `mention`, `mention_role`
- 아직 계약에 없는 필드는 버리지 않고 `extra`에 보존한다. 두 판 이상에서 나오고 조회·제약 요구가 생기면 정식 필드로 승격한다.

`axis`는 현재 parser의 정식 필드가 아니다. 모델이 내면 `extra`에 남으며, axis별 값 보존 fixture와 제품 조회 요구를 확인한 뒤에만 계약으로 승격한다.

### 코드가 만드는 것

- delta 적용 전후의 diff에서 `OPENED`, `STATE_ADVANCED`, `AMENDED`, `REAFFIRMED`, `WITHDRAWN` 전이를 유도한다.
- 상태는 withdrawal 같은 명시적 근거가 없으면 과거로 되돌리지 않는다.
- axis별 값 보존은 설계 불변식 후보지만 현재 S3 적용 코드에는 없다. 정식 필드 승격 전에는 구현 완료 기준으로 세지 않는다.
- 사람 화면 순위, severity, 중복 억제는 모델 출력이 아니라 코드 규칙으로 계산한다.
- 근거는 대표 segment 하나가 아니라 조각 병합에 참여한 segment 전체를 보존한다.

모델이 쓴 `kind`나 `state`는 정체가 아니다. 같은 입력을 다시 실행해 결과가 달라질 수 있으므로 각 run과 `prompt_hash`를 보존하고, 사람 판정을 다른 run의 줄에 자동 이식하지 않는다.

## 저장과 발행

LangGraph가 반환한 delta와 transition은 곧바로 지식 그래프가 되지 않는다.

```mermaid
sequenceDiagram
    participant Server as heymoa-server
    participant AI as heymoa-ai S3
    participant DB as heymoa DB
    participant Consumer as PRO-34 service

    Server->>DB: 확정 전사 묶음과 입력 식별자 보존
    Server->>AI: 층 1~4·현재 화면·prompt revision
    AI-->>Server: deltas·diff transitions
    Server->>Server: 입력 segment IDs를 전이·근거에 연결
    Server->>Server: 권한·revision·사람 수정 우선순위 검증
    Server->>DB: 후보 줄·전이·근거 원자 적용
    Server->>DB: severity·억제 결과를 발행 원장에 기록
    Server-->>Consumer: 커밋된 meeting event sequence 전달
```

- ai는 `heymoa` DB에 직접 쓰지 않는다. 위 node 이름은 논리 workflow이며 실제 정본 쓰기는 server가 수행한다.
- ai의 `line_id`는 session 안 화면 줄 ID다. 새 줄은 ID 없이 제안하고, server는 적용된 줄을 지속 정본의 `event_id`에 대응시킨다. 다른 run의 줄을 본문 유사도로 자동 대응하지 않는다.
- `CONTEXT_LINE`은 승인 전 줄의 현재 표현이다. 현재값만으로 감사를 대신하지 않고 `CONTEXT_LINE_TRANSITION`에서 다시 계산할 수 있어야 한다.
- `CONTEXT_LINE_TRANSITION`과 `CONTEXT_LINE_EVIDENCE`는 실시간 후보의 변화와 근거를 남긴다.
- `MEETING_EVENT_LOG`는 PRO-34 service 재생을 위한 event log다. 지식 정본이 아니며 억제된 event도 원 전이를 지우지 않는다. Viewer는 이 sequence를 직접 소비하지 않고 PRO-34 delivery feed를 사용한다.
- 저장 커밋 전에 service feed로 전달하지 않는다. 실패하면 입력 단위로 재시도하고 같은 식별자에 중복 줄·전이를 만들지 않는다.

## 후처리 lane

후처리는 실시간 graph의 node가 아니다. 세션 종료 또는 별도 주기로 시작한다.

```mermaid
stateDiagram-v2
    [*] --> REGRESS
    REGRESS --> REKIND
    REKIND --> DERIVE
    DERIVE --> CHECK
    CHECK --> [*]
```

| node | 계약 | 현재 근거 수준 |
|---|---|---|
| `regress` | 일정 구간의 원문을 되읽고 놓친 줄만 추가. 기존 줄 수정 금지 | 계약만 있으며 원문 회귀 구현·효과는 미확인 |
| `rekind` | 모든 줄과 근거를 보고 `kind`만 다시 제안. 기존 kind를 입력에 노출하지 않음 | 이름 일치 개선은 관측됐지만 고정 화면 예산의 사용자 결과 개선은 확인되지 않아 채택 보류 |
| `derive` | 국소 mention으로 계산 가능한 종류를 코드로 유도 | 모델 전역 판정보다 작은 규칙으로 제한 |
| `check` | 기존 줄 수정, 없는 줄 재분류, 비정상적으로 낮은 변경률 같은 계약 위반을 기록 | workflow 계약 검사 |

후처리 결과는 실시간 화면의 과거 줄을 조용히 고치지 않는다. 새로 찾은 줄은 추가할 수 있고, 회의 기록 후보에는 이름 보정을 보여 줄 수 있으나 원 실시간 run과 차이를 보존한다.

## 지식 효과 제안

후처리가 저장된 뒤 별도 AI 실행이 후보·전이·근거·post diff와 사용자가 선택한 이전 승인 맥락을 읽는다. 이 실행은 item·relation·`DecisionResolution`·`ActionItemChange`·evidence의 typed effect와 근거를 제안한다. server가 target ID·base revision·proposal ordinal을 검증해 `REVIEW_EFFECT_PROPOSAL`로 저장하고, 사람은 적용할 effect만 선택·수정한다. AI는 proposal ID를 만들거나 승인 그래프에 직접 쓰지 않는다.

## 사람 확인과 지식 반영

사람 행동은 `CONFIRMED`, `REJECTED`, `DEFERRED`, `EDITED` 가운데 하나이며 `CONTEXT_LINE` 또는 `LINE_TRANSITION`을 대상으로 한다. 검토 projection은 해당 대상으로부터 생길 지식 항목·관계·`DecisionResolution`·`ActionItemChange`를 안정 `proposal_id`의 `proposed_effects`로 함께 보여 준다. 사용자는 적용할 proposal을 선택하거나 수정한다. 이 선택이 approval revision의 입력이다. `DEFERRED`를 두어 미검토를 승인으로 위장하지 않는다.

```mermaid
flowchart LR
    CANDIDATE["후보 줄·전이·근거"] --> REVIEW["근거 확인"]
    REVIEW -->|"CONFIRMED·EDITED"| ACTION["human_confirmation"]
    REVIEW -->|"REJECTED·DEFERRED"| ACTION
    ACTION --> MATERIALIZE["승인된 회의 항목·근거 반영"]
    MATERIALIZE --> KG["PostgreSQL 승인 지식 그래프"]
```

- 확정은 `CONTEXT_LINE`을 승인 상태로 바꾸는 연산이 아니다. 후보 제약은 유지하고 사람 행위를 별도 불변 기록으로 남긴다.
- 사람이 수정하면서 전사 근거를 선택하면 “회의에서 바뀐 것”의 계보 후보가 된다. 근거 없이 표현만 고치면 자동 분석의 정정으로 기록한다.
- 승인 지식 그래프가 회의 항목과 현재 프로젝트 상태의 단일 정본이다. 기존 `meeting_items` 읽기 경로는 이 정본을 소비하도록 migration한다.
- PostgreSQL 승인 지식 그래프는 PRO-33의 필수 범위다. 안건·결정·할 일·질문/답·보고·통찰과 근거·변경 사건을 server DB에 저장한다.
- AI는 노드·관계 후보를 제안할 수 있지만 사람 승인 revision을 거친 것만 현재 그래프가 된다. AI 유사도만으로 회의 간 관계를 확정하지 않는다.
- 결정 대체·일부 대체·공존·철회와 할 일 변경은 근거가 있는 사건으로 저장한다.

## 검색과 `heymoa_ai`

- 승인 검색은 `pg_trgm`과 `pgvector`를 병렬 실행하고 RRF로 순위를 합친다. 후보 예산·vector 차원·RRF k는 실제 질의로 측정해 확정한다.
- 실시간 상태 델타 workflow는 검색을 호출하지 않는다. 검색은 회의 후 찾기와 챗봇 질의의 별도 진입점이다.
- `heymoa_ai`의 검색 행은 DB 간 조인을 전제로 하지 않도록 본문·scope·source revision·삭제 상태를 자기완결적으로 가진다.
- 현재 상태나 승인 계보를 물으면 ai가 벡터 유사도로 추측하지 않고 server의 direct 구조화 조회를 사용한다. 질문별 multi-hop 계획·순회·답변 생성은 챗봇 영역이다.

## 구현·검증 상태

| 항목 | 상태 |
|---|---|
| S3 4-node `StateGraph` 위상과 delta 적용 | 연구 구현·시험 있음. 제품 통합 미확인 |
| 입력 다섯 층과 prompt/parser 계약 | 명세와 일부 구현 있음. 제품 경로 미확인 |
| 후보 저장·발행을 server API로 분리 | PRO-33 설계 결정. 구현 필요 |
| 후처리 `StateGraph` 위상 | 컴파일·계약 구현 있음 |
| 지식 효과 제안 workflow | ontology의 분류·추출·knowledge-putting 통찰을 반영한 제품 설계. 구현 필요 |
| 원문 회귀 효과 | 미구현·미확인 |
| 사람 확인 쓰기 경로 | 스키마 후보만 있고 제품 구현 없음 |
| 승인 항목과 기존 `meeting_items` 통합 | 승인 그래프를 단일 정본으로 migration |
| 승인 지식 그래프 | PRO-33 목표 모델. 제품 migration 적용 필요 |
| AI 유사도로 회의 간 관계 자동 확정 | 금지. 사람 승인 필수 |
| `pg_trgm + pgvector → RRF` | 채택. 파라미터·SLO는 미확인 |
