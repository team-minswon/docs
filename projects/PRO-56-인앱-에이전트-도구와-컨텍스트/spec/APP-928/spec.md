# 채팅 agent의 상태별 컨텍스트와 지시문 층

> 채팅 agent가 범위 노트의 상태(회의 중, 검토 가능)를 보고 지시문 안내 절과 턴 앞 블록, 모델 강도를 고른다. 도구 목록은 상태와 관계없이 같고, 그래프는 하나로 합친다.

- 이슈: [APP-928](https://linear.app/minswon/issue/APP-928)
- 프로젝트: [PRO-56 인앱 에이전트 도구와 컨텍스트](../../prd.md)
- 영향받는 서비스: heymoa-ai
- 계약 변경: `contracts/specs/openapi3-ai.yml`의 `POST /internal/v1/agent-chats/{chatId}/messages`와 `POST /internal/v1/agent-chats/{chatId}/approvals/{approvalId}/resolve` 요청에 선택 필드 `noteStates`와 `requestedAt`을 더한다. 검토용 제안은 [docs/openapi.yaml](docs/openapi.yaml)에 있다
- 근거 계약·ADR: `contracts/specs/openapi3-server.yml`(노트 응답의 `meetingStatus`, `MeetingAnalysisFlowResponse`의 `status`, `GET /internal/v1/notes/{noteId}/context`) · `contracts/agent-chat-flow.md` · 프로젝트 문서 [architecture.md](../../docs/architecture.md) · [contract.md](../../docs/contract.md) · [observability.md](../../docs/observability.md)
- 읽은 문서: docs `origin/main @ 001d160`, heymoa-ai `origin/dev @ 9559bdf`

## 문제

채팅 agent(heymoa-ai의 LangGraph 오케스트레이터와 그 아래 탐색 agent·provider)는 profile 하나로 지시문, 턴 앞 컨텍스트, 도구를 함께 정한다. 정의는 `infrastructure/policies/profiles.yml`의 `profiles`에 있다.

| 지금 | 위치 | 결과 |
|---|---|---|
| profile을 `(noteIds 유무, projectIds 유무)`로만 고른다 | `ChatPolicy.select_profile`, `application/policies/chat_scope.py`의 `SCOPES` | 같은 노트에서 회의 중에 묻는 것과 검토 중에 묻는 것을 가르지 못한다 |
| 기동 검사가 그 두 축의 조합 넷만 본다 | `_reject_unreachable_profiles` | profile을 하나 더하면 「안 골라지는 profile」로 기동이 막힌다 |
| 턴 요청에 노트 상태가 없다 | `presentation/schemas/chat.py`의 `AgentChatMessageRequest`, `domain/entities/chat.py`의 `ChatTurn` | 상태는 지도(`TurnMap`)를 만들 때 server에서 읽은 `meetingStatus` 글자로만 들어간다. 분석 흐름 상태는 어디에도 없다 |
| 지시문이 `chat/note`·`chat/project`·`chat/workspace` 세 벌이다 | `infrastructure/policies/prompts.yml` | 근거·주입 방어, 진행 줄, 외부 작업, 「확인하지 못함」 규칙, 답 형식이 세 벌에 거의 같은 문장으로 있다. 다른 것은 역할 문장, 지도 설명, 맡김 규칙, 예시뿐이다 |
| 탐색 agent 구성이 profile마다 다르다 | `profiles.yml`의 `explorers` | note는 `meetings, knowledge`, project는 `knowledge, meetings`, workspace는 `meetings`만 쓴다. provider는 셋 다 `linear, github`로 같다 |
| 그래프를 profile마다 따로 컴파일하고 checkpoint는 `chatId` 하나를 같이 쓴다 | `runner.py`의 `_graph_for`, `session.py` | 승인 재개 때 재개 요청으로 profile을 다시 고른다. 승인 카드와 재개 사이에 profile이 바뀌면 대기 중인 interrupt가 다른 그래프의 노드에 있게 되고, 이를 막는 장치가 없다. 같은 대화에서 범위가 바뀐 다음 턴도 다른 그래프가 같은 checkpoint를 읽는다 |
| 모델과 강도는 그래프를 컴파일할 때 고정된다 | `builder.py`가 `models.chat_model(profile.orchestrator())`를 그래프마다 한 번 부른다 | 상태별 모델 강도를 두려면 상태마다 그래프가 하나 더 생긴다 |
| 지도는 지시문 뒤, 이력 앞에 있다 | `orchestrator/model.py`, `infrastructure/llm/template.py`, `test_orchestrator_prefix.py`가 이 순서를 고정한다 | 지도 내용이 바뀌면 그 뒤의 이력 전체가 캐시에서 빠진다 |

검토 보조 블록에 실을 자료는 server 읽기 경로가 일부만 있다.

| 자료 | 지금 읽을 수 있나 |
|---|---|
| 최근 확정 전사 | 있다. `GET /internal/v1/notes/{noteId}/context`가 전사 전체를 주고 지도가 이를 버린다 |
| 분석 개요 | 있다. 같은 응답의 `analysis.overview` |
| 이름 없는 화자 수 | 지금은 필드가 없다(APP-927이 `speakerAssigned`를 더한다). 전사 줄의 `speaker`가 지정 전이면 server 표시 규칙에 따라 「화자 A」 꼴이고, 화자 분리 전이면 빈 문자열이다(`application/dto/notes.py`의 `TranscriptLine.speaker` 설명) |
| 담당·기한이 빈 할 일 수 | 선택한 프로젝트의 승인 할 일에서만 셀 수 있다. 검토 중인 회의의 할 일 후보에는 담당·기한 필드가 없다 |
| 검토 요약(검토 상태, 남은 검토 항목) | 지금은 읽을 경로가 없다. APP-927이 내부 읽기 경로를 연다 |

## 설계

### 입력: 노트 상태

턴 요청과 재개 요청에 선택 필드 `noteStates`를 더한다. 항목 하나는 `noteId`, `meetingStatus`, `analysisFlowStatus`다. 두 상태의 값은 server가 공개 계약에 이미 쓰는 이름을 그대로 받는다. 값 목록은 `openapi3-server.yml`의 노트 응답 `meetingStatus`와 `MeetingAnalysisFlowResponse.status`가 정본이고, ai는 enum으로 묶지 않고 문자열로 받는다. 그래야 server가 값을 더해도 ai가 요청을 거절하지 않는다.

같은 두 요청에 선택 필드 `requestedAt`을 더한다. 턴을 시작한 시각을 표시용 현지 시각으로, 오프셋을 붙인 ISO-8601 문자열로 보낸다. server는 그 턴의 USER 메시지 행 생성 시각을 server가 정한 시간대로 바꿔 싣는다. 재개 요청도 같은 행에서 읽으므로 승인을 오래 기다려도 그 턴의 「오늘」이 바뀌지 않는다. server에는 지금 사용자·워크스페이스 시간대가 없어 Asia/Seoul을 쓴다. 시간대를 정하는 것은 server이고, ai는 받은 오프셋 그대로 상황 블록에 싣고 환산하지 않는다. 필드가 없으면 상황 블록에서 시각을 뺀다. 공개 계약의 다른 시각 필드는 UTC(`Instant`)이고, 이 필드만 표시용이라 오프셋을 붙인다는 뜻을 계약 description에 적는다.

`ChatTurn`에 노트별 상태를 더한다. 규칙은 다음과 같다.

| 경우 | 처리 |
|---|---|
| `noteStates`가 없거나 비었다 | 지금처럼 범위만으로 고른다 |
| `noteIds`에 없는 노트의 상태가 왔다 | 버리고 WARN 로그를 남긴다(`count`만) |
| `noteIds`의 일부 노트만 상태가 있다 | 상태가 있는 노트만 판정에 쓴다 |
| 모르는 상태 값이 왔다 | 회의 중·검토 판정에 걸리지 않는 값으로 본다 |

server(APP-927)는 턴 시작 때 노트마다 상태를 계산해 그 턴의 USER 메시지 행에 저장한다. 재개 요청에는 지금 상태가 아니라 이 저장값을 다시 보낸다. 저장값이 없는 옛 행이면 필드를 빼고 보낸다.

`analysisFlowStatus`만으로 회의 진행을 판정하지 않는다. server의 흐름 판정에서 끝나지 않은 노트는 분석 전 단계 값으로 나오고, 「흐름 없음」처럼 보이는 값이 실제로는 옛 방식 분석 결과가 있는 노트를 뜻한다(server `FlowLadder`). 그래서 회의 중은 `meetingStatus`로, 검토는 `REVIEWABLE` 하나로만 판정한다. ai는 재개 때 받은 값으로 profile을 다시 고르지만, 그래프가 하나이므로 profile이 바뀌어도 interrupt 위치는 어긋나지 않는다.

### profile 고르기

profile은 다섯이고, 처음 맞는 것을 고른다.

| 순서 | profile | 조건 |
|---|---|---|
| 1 | `meeting` | 범위 노트 중 `meetingStatus`가 진행 중(`IN_PROGRESS`)이거나 일시정지(`PAUSED`)인 것이 있다 |
| 2 | `review` | 범위 노트 중 `analysisFlowStatus`가 `REVIEWABLE`인 것이 있다 |
| 3 | `note` | 노트가 있다 |
| 4 | `project` | 프로젝트만 있다 |
| 5 | `workspace` | 조건 없음 |

`ProfileMatch`에 `meeting`, `reviewable` 축을 더한다. `SCOPES`는 네 축의 조합 가운데 가능한 것만 남긴다. 회의 중이나 검토 가능은 노트가 있을 때만 참이다. `_reject_unreachable_profiles`가 늘어난 조합 전체로 「안 골라지는 profile」과 「조건 있는 마지막 profile」을 막는 규칙은 그대로다.

### 도구 층: 카탈로그 한 벌

profile에서 `explorers`, `providers`, `overrides`를 뺀다. `profiles.yml` 최상위에 카탈로그를 하나 두고, 모든 profile이 같은 순서의 탐색 agent `meetings, knowledge`와 provider `linear, github`를 쓴다.

범위에 따라 숨기는 기존 규칙 둘은 남긴다. 둘 다 상태가 아니라 범위와 연동에 따른 규칙이다.

- 프로젝트가 없는 턴에서는 `knowledge` 탐색을 숨긴다(`ExplorerSpec.requires_projects`).
- 연동 키가 없는 provider를 숨긴다(`ProfileSpec.connected_providers`는 정책 쪽으로 옮긴다).

그래서 범위와 연동이 같으면 profile이 달라도 오케스트레이터에 묶이는 도구 이름 목록이 같다.

### 그래프 하나

도구가 고정되므로 채팅 그래프를 하나만 컴파일한다. `runner._graph_for`의 profile별 캐시를 없앤다. 오케스트레이터 노드는 턴마다 고른 profile에서 다음 셋을 읽는다.

- 안내 절 이름
- 보조 블록 이름
- 모델과 강도(`OrchestratorSpec`)

모델 클라이언트는 `ModelRegistry.chat_model`이 옵션 키로 캐시하므로 턴마다 다시 만들지 않는다. 고른 profile의 키는 지금처럼 턴 계측과 Langfuse 추적에 남긴다.

```mermaid
flowchart LR
    REQ["턴 요청<br/>noteIds · projectIds · noteStates"] --> SEL["ChatPolicy.select_profile"]
    SEL --> P["profile<br/>안내 절 · 보조 블록 · 모델 강도"]
    CAT["카탈로그<br/>탐색 agent · provider"] --> G["채팅 그래프 하나"]
    P --> G
    G --> ORC["오케스트레이터 호출"]
```

### 지시 층: 기본 지시문과 안내 절

`prompts.yml`의 `chat/note`·`chat/project`·`chat/workspace`를 기본 지시문 `chat/base` 하나와 profile별 안내 절 `chat/guide/<profile>`로 나눈다. 세 벌에 공통인 규칙은 `chat/base`에 한 번만 둔다. 안내 절에는 지금 profile별로 다른 것만 둔다. 역할 문장, 지도가 무엇을 담는지, 맡김 규칙, 예시가 그것이다. 새 profile인 `meeting`과 `review`의 안내 절에는 그 상태에서 사용자가 주로 하는 일과 보조 블록을 읽는 법을 적는다.

맡김을 끈 구조(`delegation.enabled: false`)의 `chat/scoped`도 같은 방식으로 맞춘다. 맡김을 끄면 기본 지시문만 직결 도구용으로 바꾸고, 안내 절은 같은 것을 쓴다.

### 컨텍스트 층과 프롬프트 순서

```mermaid
flowchart LR
    T["도구<br/>범위가 같으면 고정"] --> B["chat/base"]
    B --> GD["안내 절<br/>profile마다 고정"]
    GD --> M["지도 · 연동 · 계획<br/>지금 자리"]
    M --> H["이력"]
    H --> S["상황 블록 + 보조 블록<br/>턴마다 바뀜"]
    S --> U["이번 질문"]
```

| 블록 | 무엇 | 자리 |
|---|---|---|
| 상황 블록 | 요청자, 턴 시작 시각(`requestedAt`), 범위 노트별 지도 번호와 회의 진행 상태·분석 흐름 상태 | 이력 뒤, 이번 질문 바로 앞 |
| 보조 블록 | profile이 이름으로 고른 컨텍스트 소스 | 상황 블록 바로 뒤 |
| 지도 | 지금 그대로 | 지금 자리(지시문 뒤, 이력 앞) |

상황 블록과 보조 블록을 이력 뒤에 두는 이유는 둘 다 턴마다 바뀌기 때문이다. 시각과 최근 전사는 턴마다 다르다. 이 둘을 지도 자리에 두면 매 턴 이력 전체가 캐시에서 빠진다. 두 블록은 checkpoint의 이력에 저장하지 않는다. 저장하면 지난 턴의 상황이 이력에 쌓이고, 다음 턴의 상황과 섞인다.

보조 블록은 `profiles.yml`의 컨텍스트 소스로 선언하고, profile이 이름 목록으로 고른다. 소스를 하나 더할 때 그래프 코드를 고치지 않고 소스 구현과 정책 한 줄을 더한다. 줄 수와 글자 수는 소스마다 정책 값으로 둔다. 값은 구현 때 정하고 측정에서 확인한다.

| 소스 | profile | 내용 | 자료 |
|---|---|---|---|
| 최근 전사 | `meeting` | 진행 중인 노트의 마지막 확정 전사 몇 줄 | 지도가 이미 부르는 `GET /internal/v1/notes/{noteId}/context` 응답을 같이 쓴다. 호출을 늘리지 않는다 |
| 검토 요약 | `review` | 분석 개요 첫머리, 이름 없는 화자 수 | 위 응답. 이름 없는 화자는 APP-927이 같은 응답의 전사 줄에 더하는 화자 지정 여부(`speakerAssigned`)로 센다. 표시 문자열로 판정하지 않는다. 그 필드가 아직 없는 server와 붙으면 화자 수를 싣지 않는다. 담당·기한이 빈 항목 수와 남은 검토 항목 수는 R2(노트 정리 현황) 경로가 배포된 뒤 싣는다. 선택 프로젝트의 승인 할 일은 이 회의의 검토 항목이 아니라 검토 블록에 섞으면 잘못 읽힌다 |

`note`·`project`·`workspace`는 보조 블록이 없다.

### 화면에 나가는 글의 번호표

모델은 근거를 번호표(`N`·`P`·`K`·`R`·`E`·`D` + 숫자, `application/services/chat/chat_references.py`)로 가리킨다. 번호표는 모델과 checkpoint 안에서만 쓰는 내부 표기이고 사용자 화면에는 나가지 않아야 한다. 대신 중간 과정(진행 줄, 계획의 할 일과 완료 줄, 탐색 단계 줄)은 지금처럼 보여야 한다.

지금 코드가 막는 것은 대괄호 표식(`[N1]`)뿐이다(`citation_marks.strip_marks`). 대괄호 없는 번호(「N1 회의 요약을 읽을게요」)는 지시문에만 기대고, 계획의 할 일 이름과 완료 줄은 걷는 처리 없이 화면에 선다.

화면에 나가는 글을 한 장치(화면 정리)로 지나가게 한다.

| 대상 | 지금 | 바뀐 뒤 |
|---|---|---|
| 답 본문(스트림과 server에 저장하는 답) | 대괄호 표식만 걷는다 | 대괄호 표식은 걷고, 맨 번호는 이름으로 바꾼다 |
| 진행 줄(도구 앞 계획 문장) | 대괄호 표식만 걷는다 | 같은 처리 |
| 계획의 할 일 이름과 완료 줄 | 처리 없음 | 같은 처리 |
| 승인 카드 요약(APP-929) | 해당 없음 | 같은 장치를 쓴다 |

- **바꾸는 번호는 이 대화의 번호표에 실제로 있는 것뿐이다.** 「N95 마스크」, 「E2E」처럼 번호표에 없는 글자는 건드리지 않는다.
- **이름**: 번호를 매기는 자리(지도, 도구 결과)가 그 대상의 화면용 이름(회의 제목, 프로젝트 이름, 항목 앞부분)을 번호표에 같이 기록한다. 이름을 모르는 번호는 종류 이름(회의, 프로젝트, 항목, 관계, 근거, 요약)으로 바꾼다. 이름은 번호표와 함께 checkpoint에 남아 다음 턴에도 쓴다.
- **스트림**: 번호가 조각 사이에서 갈릴 수 있어 대괄호 표식처럼 번호가 될 수 있는 꼬리만 붙잡아 둔다(`MarkStripper`와 같은 방식).
- **관측**: 바꾼 횟수를 턴 계측에 센다. 지시문이 지켜지면 0에 가깝고, 늘면 지시문을 고칠 신호다.
- **지시문**: 「번호 대신 제목으로 부른다」 규칙은 기본 지시문(`chat/base`)에 한 번만 둔다. 장치는 그물이고 1차 책임은 지시문이다.
- server 쪽 변경은 없다. server는 ai가 정리해 보낸 답과 프레임을 그대로 저장하고 전달한다.

### 모델 강도

profile마다 `orchestrator`의 모델과 강도를 둔다. `meeting`은 처음에 `note`와 같은 값으로 둔다. 측정에서 더 낮은 강도와 비교해 첫 글자 지연과 거짓 부재를 보고 고친다. 근거는 `profiles.yml`의 주석에 남긴다. `review`는 `note`와 같은 값으로 둔다.

측정 결과 `meeting`도 `note`와 같은 강도로 둔다. 같은 시각에 띄운 대조에서 낮은 강도는 첫 글자 지연 p95를 줄이지 못했고 거짓 부재도 같았다. 수치는 [측정 보고서](docs/measurement.md), 근거 한 줄은 `profiles.yml`의 `profiles` 주석에 있다.

### 측정

바꾸기 전과 후를 같은 표본, 같은 회차 수로 잰다. 기준선은 바꾸기 전 코드에서 먼저 잰다.

| 무엇 | 도구 | 판정 |
|---|---|---|
| 첫 글자 지연 p95 | `scripts/measure_chat_latency.py`, `benchmarks/chat/` | `profiles.yml`의 profile 주석에 있는 되돌리는 신호를 넘지 않는다 |
| 거짓 부재 | `tests/evaluation/chatbot/`, `benchmarks/chat/`의 기존 셋 | 바꾸기 전보다 늘지 않는다 |
| 오케스트레이터 호출의 캐시 읽기 토큰 비율 | Langfuse 생성 기록 | 관찰값 |
| 한 턴의 `project_knowledge_hop` 호출 수, 두 번 넘게 부른 턴의 비율과 그 턴의 지연·정답 여부 | Langfuse 추적 | 관찰값 |

`meeting`·`review` profile은 기존 표본에 해당 상태의 턴이 없어서, 같은 케이스에 실험 조건 `note_state`로 상태를 붙여 잰다(`benchmarks/chat/`). 회의 중 조건은 측정 대역이 범위 회의를 진행 중·분석 없음·전사 앞부분으로 준다. 케이스의 정답은 회의가 끝난 뒤 기준이므로, 회의 중 조건의 거짓 부재는 회의 중 조건끼리(강도 비교)만 견준다.

첫 글자 지연은 모델 응답 시간이 시간대마다 달라 날짜가 다른 회차끼리 견주면 차이가 구조 탓인지 가를 수 없다. 되돌리는 신호는 같은 시각에 함께 띄운 기준선과 견줘 판정한다.

결과는 보고서 한 장으로 이 spec 폴더의 `docs/`에 남긴다. 정답 여부는 [observability.md](../../docs/observability.md)대로 판정 모델 두 계열로 가르고, 둘이 엇갈린 턴은 따로 둔다.

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| profile별 그래프를 그대로 두고, 재개 때 같은 profile이 골라지는 것을 server 스냅샷에 맡긴다 | 범위가 바뀐 다음 턴에 다른 그래프가 같은 checkpoint를 읽는 문제는 남는다. 상태별 모델 강도를 두면 그래프 수가 profile 수만큼 늘어난다 |
| 오케스트레이터 노드 대신 profile마다 서브그래프를 둔다 | 도구가 같아서 나눌 것이 지시문·블록·모델뿐이다. 서브그래프는 같은 노드를 다섯 벌 만든다 |
| `knowledge` 탐색을 프로젝트가 없어도 늘 보인다 | 도구 목록이 범위와도 무관해져 캐시는 더 맞는다. 대신 프로젝트 없는 턴에서 모델이 부르고 거절당하는 왕복이 생긴다. 지금 숨기는 규칙은 상태가 아니라 범위 규칙이라 PRD의 「상태와 무관」을 깨지 않는다 |
| 번호 모양이면 모두 지운다 | 「E2E」, 「K3 리그」 같은 정상 낱말이 지워지고 문장에 빈칸이 생긴다 |
| 지시문으로만 막는다 | 지금 방식이다. 모델이 어기면 그대로 화면에 나가고, 어겼는지 셀 방법도 없다 |
| 상황 블록을 지도 자리(이력 앞)에 둔다 | 시각과 최근 전사가 턴마다 바뀌어 매 턴 이력 전체가 캐시에서 빠진다 |
| ai가 시각을 직접 찍는다 | 시간대를 ai가 따로 정하게 되어 server의 Asia/Seoul 표시(분석 요청 날짜, 초대 메일)와 갈릴 수 있다. 재개 때 시각이 바뀌어 같은 턴의 「오늘」이 달라진다 |
| 상황 블록에서 시각을 빼고 지도 자리에 둔다 | 시각 없이는 「오늘」·「방금」을 풀지 못한다. 최근 전사는 여전히 턴마다 바뀐다 |
| 검토 블록을 server 읽기 경로(검토 요약, 할 일 목록)가 생긴 뒤에 붙인다 | APP-927이 그 경로를 열기로 했지만, 기다리면 이 작업이 server 배포에 묶인다. 지금 읽을 수 있는 자료로도 검토 상태의 안내는 할 수 있다. 경로가 생기면 소스의 자료만 바꾸면 된다 |
| ai가 profile을 고르기 전에 server에 노트 상태를 묻는다 | 턴마다 왕복이 하나 늘고, 재개 때 값이 바뀌는 문제가 남는다(프로젝트 문서 architecture.md에서 이미 버린 안) |
| 상태 값을 ai 쪽 enum으로 받는다 | server가 값을 더하면 ai가 요청을 422로 거절한다. 판정에 쓰는 값 셋만 알면 된다 |

## 범위 밖

- 쓰기 도구와 `heymoa` provider: APP-929
- server가 `noteStates`를 찍어 보내는 일: APP-927. 이 작업은 필드가 없을 때도 지금과 같이 동작하므로 server를 기다리지 않는다
- 검토 요약(검토 상태, 남은 검토 항목)과 할 일의 담당·기한을 server 구조화 값으로 싣는 일: APP-927이 노트 하나의 정리 현황(이름 없는 화자 수, 담당·기한이 빈 검토 항목, 남은 검토 항목 수)을 한 번에 읽는 내부 경로를 연다. 그 경로가 검토 소스의 정식 자료다. 이 작업은 그 경로를 기다리지 않고 지금 읽을 수 있는 자료로 검토 소스를 만든다. 경로가 배포되면 검토 소스의 자료만 그쪽으로 바꾼다. 정책의 소스 이름과 블록 자리는 그대로라 그래프와 지시문은 고치지 않는다. 경로 이름이 확정되면 후속 이슈로 연다
- 화면 식별 값(`surface`): PRD에서 뺐다
- 관계 조회 재귀 쿼리와 여러 단계 한 번에 읽기: 이번 측정 결과를 보고 따로 정한다
- 실시간 회의 lane(`live_client.py`)의 컨텍스트: 채팅 lane만 바꾼다

## 실패와 되돌리기

| 실패 | 감지 | 영향 | 되돌리기 |
|---|---|---|---|
| 지시문을 합치며 답 품질이 떨어진다 | 바꾸기 전과 같은 셋으로 돌린 chatbot eval의 거짓 부재, 측정 보고서 | 모든 채팅 턴 | ai 이미지를 이전 버전으로 되돌린다. 저장 데이터를 바꾸지 않으므로 되돌릴 수 없는 지점이 없다 |
| 첫 글자 지연이 늘어난다 | server `agentchat.turn.first_content` p95, 대시보드 경보 | 모든 채팅 턴 | 보조 블록 크기를 먼저 줄인다. 원인이 아니면 `meeting` 강도를 내린다. 둘 다 정책 값이라 배포 하나로 바뀐다 |
| 그래프 하나로 합친 뒤 진행 중이던 승인이 재개되지 않는다 | 재개 요청 실패 로그, server의 실패 턴 정리 | 배포 순간 승인 카드를 띄워 둔 대화 | 배포 전 checkpoint로 그래프 하나에서 재개하는 단위 테스트를 둔다. 놓치면 그 턴은 실패로 끝나고 사용자가 다시 묻는다. 데이터는 바뀌지 않는다 |
| 화면 정리가 정상 글을 바꾼다 | 바꾼 횟수 지표, Langfuse에서 원문과 대조 | 그 턴의 글 일부 | 번호표에 있는 번호만 바꾸므로 범위가 좁다. 문제가 되면 해당 표면에서 장치를 빼는 배포 하나 |
| 이름 없는 화자 수를 잘못 센다 | 검토 profile 턴의 보조 블록을 Langfuse에서 확인 | 검토 안내 문장만 틀린다 | 소스를 정책에서 빼면 된다 |
| server가 엉뚱한 상태를 보내 profile을 잘못 고른다 | 턴 계측의 profile 키 분포 | 안내 절과 보조 블록이 상황과 다르다. 도구는 같으므로 할 수 있는 일은 줄지 않는다 | server가 필드를 빼면 범위로 고르는 지금 동작으로 돌아간다 |

**ai를 server보다 먼저 배포한다.** 요청 스키마의 기반 `presentation/schemas/base.py`의 `Wire`가 모르는 필드를 거절한다(`extra="forbid"`). 그래서 server(APP-927)가 먼저 `noteStates`나 `requestedAt`을 보내면 지금 ai는 모든 채팅 턴을 422로 거절한다. 반대로 ai가 먼저 나가면 `noteStates`가 없어 범위로 고르므로 지금과 같다. 이 순서는 프로젝트 문서 contract.md의 「발행자 먼저」와 반대다. 그 문서는 「옛 ai는 새 필드를 무시한다」고 가정했는데, 이 경로에서는 사실이 아니다. 그래서 이 필드에 한해 소비자를 먼저 배포한다. server 담당과 합의했고, APP-927 spec에도 같은 예외를 적는다. 같은 프로젝트의 내부 쓰기 경로(ai → server)는 원래대로 server를 먼저 배포한다.

## 열린 질문

- [x] `meeting`·`review` 상태의 측정 표본을 어디서 얻나. 결정: 새 케이스를 만들지 않고 기존 셋(`chat-agent-pool-201`)의 같은 케이스에 실험 조건으로 상태를 붙인다. 같은 케이스라 상태 없는 조건과 짝으로 견줄 수 있다(「측정」 절)

## 성공 기준

- [x] 단위 테스트: 노트 상태 조합마다 기대한 profile이 골라지고, `noteStates`가 없으면 지금과 같은 profile이 골라진다
- [x] 단위 테스트: 범위와 연동이 같으면 다섯 profile 모두에서 오케스트레이터에 묶이는 도구 이름 목록이 같다
- [x] 단위 테스트: 같은 노트를 `meeting`과 `review` 상태로 넣으면 렌더된 안내 절과 상황·보조 블록이 다르다
- [x] 단위 테스트: 상황·보조 블록이 이력 뒤에 오고 checkpoint 이력에 저장되지 않는다
- [x] 단위 테스트: 승인 대기 중 profile이 바뀐 재개 요청이 같은 그래프에서 재개된다
- [x] 단위 테스트: 대괄호 없는 번호가 답 본문, 진행 줄, 계획의 할 일 이름과 완료 줄에서 이름으로 바뀌고, 번호표에 없는 같은 모양의 글자는 그대로 남는다. 스트림을 조각으로 나눠도 한 번에 바꾼 결과와 같다
- [x] `prompts.yml`에 profile별로 겹치는 본문이 없다. 공통 규칙은 `chat/base`에만 있다
- [x] 첫 글자 지연 p95가 `profiles.yml`의 되돌리는 신호를 넘지 않고, 거짓 부재가 바꾸기 전보다 늘지 않는다. 같은 표본과 같은 회차 수로 잰다. 같은 시각 기준선과 견줘 거짓 부재 16·18(p=0.80), 첫 글자 p95 5743·5476ms([측정 보고서](docs/measurement.md))
- [x] 측정 보고서가 이 spec 폴더의 `docs/`에 남는다. 캐시 비율과 여러 단계 관계 질문은 관찰값이다
- [x] heymoa-ai 검사 넷(ruff, mypy, import-linter, pytest)이 통과한다

---

## Linear 원문 보존 (2026-10-18)

갱신: 2026-10-18

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-928/채팅-agent의-상태별-컨텍스트와-지시문-층)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

````markdown
## 배경

채팅 agent의 profile 하나가 지시문, 턴 앞 컨텍스트, 도구를 한꺼번에 정합니다. 지시문은 `chat/note`·`chat/project`·`chat/workspace` 세 벌이 각 80줄 안팎이고 대부분 겹치며, 세 profile의 도구 목록은 같습니다. profile은 `ChatPolicy.select_profile`이 `(noteIds 유무, projectIds 유무)`로만 골라서 회의 중과 검토 중을 가르지 못합니다. 기동 검사 `_reject_unreachable_profiles`도 이 조합 넷만 봐서, 지금 구조에 profile을 하나 더하면 기동이 막힙니다.

이 작업이 끝나면 노트 상태가 컨텍스트 블록, 안내 절, 모델 강도를 고르고 도구 목록은 상태와 무관하게 같아집니다. server 변경 없이 바로 시작합니다. 노트 상태 필드가 오지 않으면 지금처럼 범위로 고릅니다.

```mermaid
flowchart TB
    subgraph 지금
        P1["profile"] --> A1["지시문 세 벌"]
        P1 --> B1["지도"]
        P1 --> C1["도구"]
    end
    subgraph 바뀐 뒤
        S2["노트 상태"] --> P2["profile"]
        P2 --> A2["기본 지시문 + 안내 절"]
        P2 --> B2["상황 블록 + 보조 블록"]
        P2 --> M2["모델 강도"]
        C2["도구 · 고정"]
    end
```

## 하는 것

- [ ] **상태로 고르기**: 턴 요청의 노트 상태(선택 필드)를 `ChatTurn`으로 받습니다. profile 조건에 「회의 중인 노트가 있다」, 「검토 가능한 노트가 있다」 축을 더하고, 순서를 회의 중 → 검토 → 노트 → 프로젝트 → 워크스페이스로 둡니다. 기동 검사가 새 축까지 포함해 안 골라지는 profile을 막습니다
- [ ] **도구 고정**: profile이 도구 묶음을 고르지 않게 합니다. 오케스트레이터에 묶이는 도구와 provider 목록이 모든 profile에서 같습니다. 연동 키가 없는 provider를 숨기는 기존 규칙(`connected_providers`)은 남깁니다
- [ ] **상황 블록**: 지도(`TurnMap`) 앞에 요청자, 지금 시각, 범위 노트별 회의 진행 상태와 분석 흐름 상태를 싣습니다. 회의 진행 상태는 이미 지도에 있으니 분석 흐름 상태를 더합니다. 고정된 지시문과 도구 뒤에 두어 캐시가 맞게 합니다
- [ ] **보조 블록**: 정책 파일에 컨텍스트 소스를 선언하고 profile이 이름으로 고릅니다. 회의 중이면 최근 확정 전사 몇 줄, 검토 가능이면 검토 요약·이름 없는 화자 수·담당·기한이 빈 할 일 수입니다. 줄 수와 글자 수는 정책 값입니다
- [ ] **지시문 통합**: 세 벌을 기본 지시문 한 벌과 상태별 안내 절로 합칩니다. 맡기지 않는 구조의 `chat/scoped`도 같은 방식으로 맞춥니다
- [ ] **측정**: 바꾸기 전과 후를 같은 표본으로 잽니다. 첫 글자 지연, 오케스트레이터 호출의 캐시 읽기 토큰 비율, 한 턴의 `project_knowledge_hop` 호출 수(두 번 넘게 부른 턴의 비율과 그 턴의 지연·정답 여부)를 보고서 한 장으로 남깁니다

## 안 하는 것

* 쓰기 도구와 `heymoa` provider — <issue id="1b84f9bc-3bc8-4f1f-9cb7-3f85b8b352d8" href="https://linear.app/minswon/issue/APP-929/채팅-agent의-heymoa-쓰기-provider">APP-929</issue>가 맡습니다
* 노트 상태를 실어 보내는 server 변경 — <issue id="9ad0c19e-db86-47b7-a272-36737119eacd" href="https://linear.app/minswon/issue/APP-927/에이전트-쓰기용-내부-경로와-턴-노트-상태">APP-927</issue>이 맡습니다
* 관계 조회 재귀 쿼리와 여러 단계 한 번에 읽기 — 이 이슈의 측정을 보고 따로 정합니다
* 화면 식별 값(`surface`)

## 완료 기준

- [ ] 단위 테스트: 노트 상태 조합마다 기대한 profile이 골라지고, 상태 필드가 없으면 지금과 같은 profile이 골라집니다
- [ ] 단위 테스트: 모든 profile에서 오케스트레이터에 묶이는 도구 이름 목록이 같습니다
- [ ] 같은 노트를 회의 중과 검토 가능 상태로 물으면 상황 블록과 안내 절이 다릅니다. 렌더된 지시문을 테스트로 비교합니다
- [ ] 지시문 파일에서 profile별 중복 본문이 사라집니다
- [ ] 첫 글자 지연이 `profiles.yml`의 되돌리는 신호를 넘지 않습니다. 바꾸기 전 기준선과 같은 표본·같은 회차 수로 잽니다
- [ ] 측정 보고서가 남습니다. 캐시 비율과 여러 단계 관계 질문은 관찰값이고 관문이 아닙니다
- [ ] 검사 넷이 통과합니다

## 위험과 열린 질문

* 그래프가 지금 profile마다 따로 컴파일되고(`runner._graph_for`) 대화 하나가 checkpoint 하나를 씁니다. 도구가 고정되면 그래프를 하나로 두고 지시문·블록·모델만 실행 때 고르는 편이 재개 때 그래프가 어긋날 여지를 없앱니다. 모델 강도를 실행 때 바꿀 수 있는지와 함께 spec에서 정합니다
* 회의 중 profile의 모델은 실측으로 고릅니다
* 지시문을 합치면 답의 품질이 바뀔 수 있습니다. 기존 채팅 eval을 같은 셋으로 돌려 거짓 부재가 늘지 않는지 봅니다

---

* 선행: 없음
* 후속: <issue id="1b84f9bc-3bc8-4f1f-9cb7-3f85b8b352d8" href="https://linear.app/minswon/issue/APP-929/채팅-agent의-heymoa-쓰기-provider">APP-929</issue>
* PRD: docs `projects/PRO-56-인앱-에이전트-도구와-컨텍스트/prd.md`
* 프로젝트 문서: docs `projects/PRO-56-인앱-에이전트-도구와-컨텍스트/docs/` (architecture · contract · observability)
* 우선순위: 프로젝트 안에서 가를 근거가 없어 Medium으로 두었습니다

Source: PRO-56-I02 · docs `projects/PRO-56-인앱-에이전트-도구와-컨텍스트/docs/issues/PRO-56-I02-ai-state-context-layers.md` @ `5a5505e`
````

### Linear 댓글 원문

#### 댓글 93ec9162-e6ee-44c5-8d29-6b713e528c17

```json
{
  "id": "93ec9162-e6ee-44c5-8d29-6b713e528c17",
  "attachments": [],
  "createdAt": "2026-10-09T23:22:53.840Z",
  "updatedAt": "2026-10-09T23:22:53.814Z",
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
## ⑤ 완료

- 코드: `pro-56/인앱-에이전트-도구와-컨텍스트` 에 squash `59f983c3` (APP 브랜치와 트리 동일)
- docs: `docs/pro-56/specs` 에 `a605d0f` — spec(측정 절·열린 질문 해소·성공 기준 전부 체크), measurement 리포트, 계약 사본
- 검증: 전체 게이트 통과 (계약 테스트는 `DOCS_CONTRACT_REF=origin/docs/pro-56/specs` 기준 8/8)

### 측정 (같은 시간대, 공통 140턴)
| | 거짓 없음 | 첫 글자 p95 |
|---|---|---|
| 기준 `9559bdf` | 16 | 5743 ms |
| 새 지시문 `5722832a` | 18 | 5476 ms |

거짓 없음 차이는 유의하지 않음(p=0.80), 첫 글자 지연 퇴행 없음(짝 중앙값 −20 ms). 회의 effort 는 medium 유지.

### 후속
- 두 계열 채점(2-family grading)
- 화면 항목 2건: 「요약」 문구, 단계 카드의 회의 이름
```

#### 댓글 0b6cd528-e3c5-4783-86d2-2ca56fc58210

```json
{
  "id": "0b6cd528-e3c5-4783-86d2-2ca56fc58210",
  "attachments": [],
  "createdAt": "2026-10-06T11:34:14.689Z",
  "updatedAt": "2026-10-06T11:34:14.661Z",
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
**① 착수**

plan: `feat/app-928/state-context-layers` @ `d4af62de` — `docs/issues/APP-928-state-context-layers/plan.md` (spec `251b450` 기준)

순서는 아래와 같고, 단계마다 커밋 하나입니다.
1. 바꾸기 전 기준선(TTFT p95, 거짓 부재, 캐시 비율)을 chat-agent-pool-201로 잽니다.
2. 턴 요청에 `noteStates`와 `requestedAt`을 받습니다.
3. profile 고르기를 네 축으로 바꿉니다.
4. 도구를 카탈로그 한 벌로 고정합니다.
5. 그래프를 하나로 합치고 모델을 턴마다 고릅니다.
6. 지시문을 기본 지시문과 안내 절로 나눕니다.
7. 상황 블록을 이력 뒤에 넣습니다.
8. 보조 블록 두 소스를 넣습니다.
9. 바꾼 뒤 측정하고, `meeting` profile 강도를 조정합니다.

spec 이후 바뀐 것은 없습니다. 열린 질문 두 개는 답이 났습니다.
- 측정 표본: 기존 케이스를 복제해 상태만 붙입니다.
- 시간대: server가 `requestedAt`을 +09:00으로 싣습니다.

PRO 브랜치 `pro-56/인앱-에이전트-도구와-컨텍스트`를 `dev`에서 새로 만들었습니다.
```

#### 댓글 a97ef155-2ddd-483a-ba0f-fe351ad73154

```json
{
  "id": "a97ef155-2ddd-483a-ba0f-fe351ad73154",
  "attachments": [],
  "createdAt": "2026-10-06T11:25:42.074Z",
  "updatedAt": "2026-10-06T11:25:42.015Z",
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
**② 설계 확정**

spec: docs `docs/app-928/state-context-layers` @ `8040c92` — `projects/PRO-56-인앱-에이전트-도구와-컨텍스트/spec/APP-928/spec.md` (계약 제안 `docs/openapi.yaml`)

**정한 것**
- 턴·재개 요청에 선택 필드 `noteStates: [{noteId, meetingStatus, analysisFlowStatus}]`를 더합니다. 값은 server 공개 계약 문자열을 그대로 받고, ai는 enum으로 묶지 않습니다. 필드가 없으면 지금처럼 범위로만 고릅니다.
- profile은 다섯 개이고, 처음 맞는 것을 고릅니다.
  - 회의 중: `meetingStatus`가 IN_PROGRESS 또는 PAUSED
  - 검토: `analysisFlowStatus`가 REVIEWABLE
  - 노트 → 프로젝트 → 워크스페이스
  - `analysisFlowStatus`로는 회의 진행을 판정하지 않습니다.
- 도구는 카탈로그 한 벌로 고정합니다(meetings, knowledge 탐색과 linear, github). 프로젝트가 없을 때 knowledge를 숨기는 규칙과 연동 키 규칙은 범위 규칙이라 그대로 둡니다.
- 채팅 그래프를 하나로 합칩니다. 안내 절, 보조 블록, 모델 강도는 턴마다 profile에서 읽습니다. 그래서 승인 재개 때 profile이 바뀌어도 그래프가 어긋나지 않습니다.
- 지시문은 `chat/base`와 profile별 `chat/guide/<profile>`로 나눕니다.
- 상황 블록과 보조 블록은 이력 뒤, 이번 질문 앞에 둡니다. checkpoint에는 저장하지 않습니다. 시각과 최근 전사가 턴마다 바뀌어도 이력 캐시는 유지됩니다.
- 보조 블록은 둘입니다. 회의 중에는 최근 확정 전사를, 검토에는 분석 개요와 이름 없는 화자 수, 담당·기한이 빈 승인 할 일 수를 싣습니다. 이름 없는 화자는 APP-927이 더하는 `speakerAssigned`로 셉니다.
- 회의 중 profile의 모델 강도는 note와 같은 값으로 시작합니다. 첫 글자 지연과 거짓 부재를 잰 뒤 정합니다.
- 배포는 **ai가 먼저**입니다. ai 요청 스키마가 모르는 필드를 거절(`extra="forbid"`)하기 때문입니다. server 담당과 합의했습니다.

**일부러 안 한 것**
- 검토 요약과 할 일 담당·기한을 server 구조화 값으로 싣는 일: APP-927 내부 읽기 경로가 배포된 뒤 후속 이슈에서 소스 자료만 바꿉니다.
- 쓰기 도구와 heymoa provider: APP-929
- 화면 식별 값(`surface`), 관계 조회 재귀 쿼리

**열린 질문**
- 회의 중·검토 상태의 측정 표본을 어디서 얻을지
- 상황 블록 시각의 시간대
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-928",
  "uuid": "6e5220e8-de2f-4262-a54c-12aca6df318c",
  "title": "채팅 agent의 상태별 컨텍스트와 지시문 층",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-928/채팅-agent의-상태별-컨텍스트와-지시문-층",
  "gitBranchName": "feature/app-928-채팅-agent의-상태별-컨텍스트와-지시문-층",
  "createdAt": "2026-10-06T10:33:36.521Z",
  "updatedAt": "2026-10-09T23:22:54.911Z",
  "archivedAt": null,
  "completedAt": "2026-10-09T23:22:54.889Z",
  "startedAt": "2026-10-06T11:32:38.840Z",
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
      "id": "841d5d0d-03b4-46e4-a968-4efc0d78b848",
      "title": "[APP-928] 채팅 agent의 상태별 컨텍스트와 지시문 층",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-ai/pull/257"
    }
  ],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-06T10:33:36.521Z",
      "endedAt": "2026-10-06T11:32:38.860Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-06T11:32:38.860Z",
      "endedAt": "2026-10-09T23:22:54.906Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-09T23:22:54.906Z",
      "endedAt": null
    }
  ],
  "createdBy": "이민형",
  "createdById": "3977c146-6f60-4340-89c5-9d1331c41711",
  "assignee": "이민형",
  "assigneeId": "3977c146-6f60-4340-89c5-9d1331c41711",
  "project": "[PRO-56] 인앱 에이전트 도구와 컨텍스트",
  "projectId": "63a78939-3f66-4ad6-a11f-084c240ba211",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "696183c3-d16d-46db-be01-647f95ad40f6",
  "relations": {
    "blocks": [
      {
        "id": "APP-929",
        "title": "채팅 agent의 heymoa 쓰기 provider"
      }
    ],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-927",
        "title": "에이전트 쓰기용 내부 경로와 턴 노트 상태"
      },
      {
        "id": "APP-1049",
        "title": "인앱 에이전트 내부 경로 — 모듈 구조 위 재구현과 dev 병합"
      }
    ],
    "duplicateOf": null
  }
}
```
