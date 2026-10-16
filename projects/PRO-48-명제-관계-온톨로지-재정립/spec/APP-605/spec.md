# 탐색 worker 기반 Agent 실행 구조

> **현재 상태** (갱신: 2026-10-03)
>
> - 기준: heymoa-ai `origin/feat/app-605/agent-lane @ 9d6570bf`. 같은 내용이 `origin/dev`에 squash 커밋 `7e2c1a7b`(PR #237)로 들어갔다. 단계 줄·진행 줄의 말(APP-848)은 뒤이어 PR #245(`006d8472`)로 들어갔다.
> - 판정: **설계대로 들어갔다.** 얇은 오케스트레이터, 회의·승인 지식 탐색 worker, 계획 갈래(`plan_write`), 한 걸음 조회, 계획 문장 진행 줄, 승인 버전 충돌 뒤 다시 읽기, 범위 밖 출처 밝히기가 모두 코드에 있다.
> - 남은 것: 승인이 낀 특수 순서의 저장본 불일치([APP-837](https://linear.app/minswon/issue/APP-837), Backlog)와 서버 조회 보강([APP-822](https://linear.app/minswon/issue/APP-822), Backlog)은 **아직 구현 안 됨**.
> - 관련 이슈: APP-605(부모, In Progress) · APP-764 · APP-829 · APP-830 · APP-834 · APP-836(모두 Done) · APP-837 · APP-822

> 오케스트레이터는 지도만 보고 답하거나 조회를 맡긴다. 맡은 탐색 worker가 도구를 한 걸음씩 부르며 근거를 찾고, 번호가 붙은 발견으로 보고한다. 여러 갈래 질문은 할 일 목록으로 나눠 함께 돌린다.

용어 풀이:

| 용어 | 뜻 |
|---|---|
| 오케스트레이터(orchestrator) | 사용자 질문을 받고 최종 답을 쓰는 모델 노드. 조회는 직접 하지 않고 맡긴다 |
| 탐색 worker(explorer) | 오케스트레이터가 맡긴 조회를 도구 루프로 수행하고 결과를 구조화해 보고하는 하위 agent |
| 지도(turn map) | 턴 앞에 싣는 짧은 색인. 범위 회의·노트 목록·승인 항목 색인 |
| profile | 활성 범위(사용자가 지금 있는 페이지)마다 고르는 모델·지시문·도구 묶음 |
| 진행 줄(`thinking_delta`) | 답 본문과 따로 화면에 흐르는 진행 표시 |
| checkpoint | LangGraph가 대화 상태를 저장하는 자리 |

## 이슈와 근거

- 이슈: [APP-605](https://linear.app/minswon/issue/APP-605) — 구현 조각 [APP-764](https://linear.app/minswon/issue/APP-764), 이어서 고친 [APP-829](https://linear.app/minswon/issue/APP-829)·[APP-830](https://linear.app/minswon/issue/APP-830)·[APP-834](https://linear.app/minswon/issue/APP-834)·[APP-836](https://linear.app/minswon/issue/APP-836), 남은 한계 [APP-837](https://linear.app/minswon/issue/APP-837)
- 프로젝트: [PRO-48 명제·관계 온톨로지와 AI 문답·검색 구조 재정립](../../prd.md)
- 영향받는 서비스: heymoa-ai. 뒤 조각에서 heymoa-server·heymoa-web
- 계약 변경: 없음. 문답 스트림은 기존 도구 카드와 진행 줄 이벤트를 그대로 쓴다. typed 참조와 실행 표시 필드는 뒤 조각에서 [APP-606](https://linear.app/minswon/issue/APP-606)·[APP-607](https://linear.app/minswon/issue/APP-607)과 함께 정한다
- 근거 계약·ADR: [통신 계약의 소유와 동기화 방향](../../../../contracts/README.md) · [AI 내부 REST](../../../../contracts/specs/openapi3-ai.yml)의 agent-chats 경로 · [문답 스트림 이벤트](../../../../contracts/specs/asyncapi-web-server.yml) · [ADR-0012 agent-chat SSE relay](../../../../adr/0012-agent-chat-sse-relay.md) · heymoa-ai `docs/decisions/2026-10-01-chat-delegates-to-explorers.md`
- 읽은 문서: docs `origin/main @ 767d813` · PRD `origin/docs/pro-48/proposition-relation-ontology @ d0a55c0`
- 확인한 구현: heymoa-ai `origin/feat/app-605/agent-lane @ 9d6570bf`(이전 판은 `179fb0ad`에서 확인). 그래프 위상의 정본은 heymoa-ai `docs/design/agent-graphs.md`의 「채팅 그래프」다
- 외부 근거: Anthropic 「Building effective agents」·「How we built our multi-agent research system」, OpenAI Agents SDK `docs/multi_agent.md`, Adaptive-RAG(arXiv 2403.14403), LLMCompiler(arXiv 2312.04511), CRAG(arXiv 2401.15884), GraphRAG·DRIFT·LazyGraphRAG(Microsoft Research), ALCE(arXiv 2305.14627), RouteLLM·FrugalGPT, langchain-ai/open_deep_research. 수치는 요약을 거쳐 옮겼으므로 인용할 때 원문 표와 대조한다

## 문제

착수 때 문답 Agent는 오케스트레이터 모델 하나가 답도 쓰고, 읽기 도구도 직접 부르고, 쓰기는 하위 agent에 넘겼다. 그때 코드에서 확인한 사실은 다음과 같다. 「지금」 칸은 기준 커밋 `9d6570bf`에서 다시 본 결과다.

| 착수 때 사실 | 착수 때 자리 | 지금 |
|---|---|---|
| 오케스트레이터가 직결 읽기 도구 셋(노트 읽기·전사 검색·승인 지식)과 핸드오프 둘(linear·github)을 한 모델에 바인딩하고 병렬 호출을 허용했다 | `infrastructure/policies/profiles.yml`, `agent/chatbot/orchestrator/model.py` | 읽기는 탐색 worker로 옮겼다. 직결은 `chat.delegation.enabled: false`일 때만 쓴다 |
| 라우터는 한 메시지의 호출 전부가 한 갈래에 속할 때만 보냈다. 읽기와 핸드오프가 섞이면 멀쩡한 읽기까지 거절 갈래로 갔다 | `agent/chatbot/orchestrator/routing.py`, `agent/chatbot/branches/refusal.py` | 규칙은 그대로다. 아래 「쓰기 위임」 참고 |
| 하위 agent는 `task` 문자열 하나만 받아 범위와 번호표를 보지 못했고, 결과는 요약 한 줄로 올라왔다 | `agent/chatbot/branches/handoff/prep.py`, `providers/nodes/summary.py` | 쓰기 provider는 그대로다. 탐색 worker는 번호표를 같이 쓴다 |
| 리트리버가 오케스트레이터 모델 노드 안에서 돌아, 도구를 두 번 오가는 턴은 근거를 세 번 조립했다 | `orchestrator/model.py`, `application/services/turn_context.py`, `context/retrievers/corrective.py` | `corrective.py`는 지웠다. 지도는 첫 왕복에 한 번 조립한다(`context/retrievers/turn_map.py`) |
| 근거 충분성을 질문 낱말이 근거 블록에 겹치는 비율로 판정했다 | `application/services/context_sufficiency.py` | 파일을 지웠다(APP-764, `eee80c3d`) |
| 범위에 붙인 회의의 전사는 렌더 상한 안이면 통째로 실렸다 | `context/retrievers/scoped.py` | 파일을 지웠다. 전사는 턴 앞에 싣지 않는다 |
| 답의 주장이 무엇을 인용했는지 대조하지 않았다 | `infrastructure/runtime.py`의 `read_notes` | 그림자 관문을 더했다(`application/services/chat_citations.py`) |
| 채팅에서 회의 중 명제를 읽는 도구가 없었다 | `infrastructure/tools/` | `proposals_search`·`proposal_open`을 더했다(`infrastructure/tools/proposals.py`) |

구현하면서 다음을 실측과 답 판독으로 확인했다.

- 전사를 통째로 실은 턴에서 모델이 실린 근거를 전부로 믿고 「없다」고 답했다(거짓 부재).
- 여러 회의의 담당 일을 모으는 질문을 탐색 하나에 맡기면 한 회의를 얕게 보고 끝났다.
- 전사 검색이 조각 통째에 앞뒤 줄을 붙여 싣자 결과 상한에 조각 넷만 실려 정답이 밀려났다.
- 채팅의 지연 목표로 실시간 lane의 처리 지연 목표(15초)를 옮겨 쓰고 있었다. 채팅의 목표로 정한 적은 없다.

섞인 호출이 거절되는 빈도와 과소 조회 빈도는 이번에도 따로 재지 않았다(미확인).

## 설계

### 구조

```mermaid
flowchart TD
    O["오케스트레이터<br/>지도만 받음"]
    O -->|"조회를 맡김<br/>호출마다 따로"| EM["회의 탐색 worker"]
    O -->|"조회를 맡김"| EK["승인 지식 탐색 worker<br/>선택 프로젝트가 있을 때"]
    O -->|"할 일 목록<br/>plan_write"| PL["계획 갈래<br/>의존이 풀린 할 일을 함께 보냄"]
    PL --> EM
    PL --> EK
    O -->|"쓰기"| HP["provider 서브그래프<br/>linear · github, 승인 게이트"]
    O -.->|"맡김을 끈 profile만"| DT["직결 도구 갈래<br/>direct_tools"]
    O -->|"임자 없음 · 섞임"| RF["거절 갈래<br/>refusal"]
    EM --> T1["회의 도구<br/>요약 · 전사 검색 · 전사 한 걸음<br/>명제 검색 · 명제 열기"]
    EK --> T2["승인 지식 도구<br/>읽기 · 개념 요약 · 관계 한 걸음"]
    Note1["전사 통째와 명제 지도는<br/>오케스트레이터에 싣지 않는다"] -.- O
```

갈래는 모두 오케스트레이터로 돌아오고, 최종 답은 오케스트레이터만 쓴다(`agent/chatbot/builder.py`). 원 도구 결과는 탐색 worker 안에서만 산다. 오케스트레이터 이력과 checkpoint에는 발견만 남는다.

### 한 턴의 흐름

```mermaid
sequenceDiagram
    participant U as 사용자
    participant O as 오케스트레이터
    participant P as 계획 갈래
    participant M as 회의 탐색 worker
    participant K as 승인 지식 탐색 worker
    U->>O: 질문과 활성 범위
    O-->>U: 도구 앞 계획 문장은 진행 줄로
    alt 여러 갈래 질문
        O->>P: 할 일 목록
        P->>M: 의존이 풀린 할 일
        P->>K: 의존이 풀린 할 일
        M-->>P: 근거 번호가 붙은 보고
        K-->>P: 근거 번호가 붙은 보고
        P-->>O: 할 일마다 발견 줄
    else 한 갈래 질문
        O->>M: 질문과 찾을 것
        M-->>O: 발견
    end
    Note over M,K: 탐색 하나가 실패해도 그 할 일만 실패로 남고 턴은 이어진다
    O-->>U: 근거 표식을 걷어낸 답
```

지도로 답할 수 있으면 오케스트레이터는 도구를 부르지 않고 곧장 답한다.

### 활성 범위와 profile

profile은 사용자가 지금 있는 페이지마다 하나다. 계약이 범위를 턴의 `noteIds`·`projectIds`로만 싣기 때문에 그 둘의 유무로 고른다. 순서대로 처음 맞는 profile이 이긴다(`application/policies/chat.py`의 `select_profile`).

| profile | 고르는 조건 | 지시문 | 탐색 worker |
|---|---|---|---|
| `note` | `noteIds` 있음(프로젝트가 같이 붙을 수 있음) | `chat/note` | 회의 · 승인 지식 |
| `project` | `projectIds`만 있음 | `chat/project` | 승인 지식 · 회의 |
| `workspace` | 둘 다 없음 | `chat/workspace` | 회의 |

profile마다 오케스트레이터·탐색 worker·provider의 모델과 추론 강도는 `infrastructure/policies/profiles.yml`이 갖는다. 지시문 본문은 `infrastructure/policies/prompts.yml`에 있다.

범위는 경계가 아니라 힌트다. 먼저 볼 곳이고, 넓혀서 찾은 것은 근거 줄에 드러난다(`domain/entities/chat.py`의 `ChatTurn`). 권한 경계로서의 범위(STRICT 등)는 아직 구현 안 됨이다(「범위 밖」 참고).

### 오케스트레이터와 지도

턴 앞에 싣는 근거는 지도 하나다(`context/retrievers/turn_map.py`). 지도에는 다음이 섹션으로 들어간다.

- 범위 회의의 번호·제목·날짜·상태와 요약 첫머리
- 노트 목록
- 선택 프로젝트의 승인 항목·할 일 색인

지도는 첫 왕복에 한 번 조립해 턴 안에서 재사용한다. 전사는 회의가 짧아도 싣지 않는다. 명제 지도도 싣지 않는다. 턴마다 회의 피드를 처음부터 읽었기 때문이다. 명제는 탐색 worker가 `proposals_search`로 찾는다.

회의록·프로젝트·승인 항목은 id 대신 대화 번호표(`ChatReferences`, `N3`·`P1`·`K7` 모양)로 보인다. 도구가 번호를 id로 되돌린다. 번호표는 오케스트레이터와 탐색 worker가 같이 쓴다. 그래서 발견에 붙은 번호가 답의 인용 표식으로 이어진다.

### 탐색 worker

```mermaid
stateDiagram-v2
    [*] --> 탐색
    탐색 --> 도구: 조회를 불렀다
    도구 --> 탐색
    탐색 --> 재탐색: 보고했지만 못 찾은 하위 질문이 남았고 더 찾을 곳이 있다
    재탐색 --> 탐색
    탐색 --> [*]: 보고했다
    note right of 탐색
        마지막 걸음에는 보고 도구만 묶어
        상한에 닿아도 찾은 것이 남는다
    end note
```

탐색 worker는 ReAct 루프(생각과 도구 호출을 번갈아 하는 반복)다(`agent/chatbot/explorers/`). 한 걸음은 다음 순서다.

1. 목표를 하위 질문으로 나눈다.
2. 찾는다(검색 후보 줄).
3. 고른다.
4. 한 걸음 읽는다.
5. 대조한다.

남은 하위 질문은 사람·날짜·관계 같은 단서를 따라 다음 조회를 정한다. 끝은 모델이 strict 스키마 도구 `report_findings`로 보고할 때다. 스키마는 `explorers/report.py`가 갖는다.

| 보고 단위 | 칸 |
|---|---|
| 발견마다 | 사실 · 근거 번호 · 확신(`certainty`) · 결론에 닿은 경로(`chain`) · 번복 전 값(`previous`) |
| 보고 전체 | 찾아본 범위 · 못 찾은 하위 질문(`missing`) · 더 찾을 곳 없음(`exhausted`) |

보고를 받으면 코드가 발견을 항목 단위로 읽는다. 이 대화에 없는 번호나 번호 없는 발견만 버리고(`dropped_findings`로 센다) 나머지를 오케스트레이터에 넘긴다.

| worker | 도구 | 보이는 조건 |
|---|---|---|
| 회의(`meetings`) | `meeting_summary` · `transcripts_search` · `transcript_hop` · `proposals_search` · `proposal_open` | 늘 |
| 승인 지식(`knowledge`) | `project_knowledge_read` · `project_knowledge_summary` · `project_knowledge_hop` | 선택 프로젝트가 있을 때 |

### 한 걸음 조회

조회는 넓게 찾고 좁게 연다. 다음에 어디를 열지는 모델이 고른다.

| 도구 | 하는 일 | 근거 코드 |
|---|---|---|
| `transcripts_search` | 질의 여럿을 받아 질의마다 벡터·트라이그램 검색을 RRF(순위 역수 합 융합)로 합친다. 찾은 조각마다 질의와 가장 많이 겹치는 줄 하나를 후보로 싣는다 | `infrastructure/tools/transcripts.py`, `infrastructure/policies/retrieval.py`의 `TRANSCRIPT_SEARCH`, `application/services/passages.py` |
| `transcript_hop` | 고른 시각의 줄과 그 앞뒤를 연다. 같은 회의에서 찾는 것과 가까운 줄을 이웃으로 붙인다 | `services/passages.open_windows` |
| `project_knowledge_hop` | 출발 항목의 직접 관계만 한 번 읽는다. 이웃을 승인 항목 색인 임베딩의 유사도로 정렬해 상위만 싣는다 | `infrastructure/tools/knowledge_graph.py` |
| `proposals_search` → `proposal_open` | 명제 색인에서 찾고, 고른 명제의 판 이력과 인용 발화 앞뒤 전사를 연다 | `infrastructure/tools/proposals.py` |

`notes`로 좁힌 전사 검색이 0건이면 색인이 있는지 확인한다. 없으면 「색인이 아직 없다」고 알린다. 0건을 「그런 말이 없었다」로 읽으면 색인 전 회의에서 거짓 부재가 되기 때문이다.

#### 승인 버전 충돌 뒤 다시 읽기 (APP-829)

`project_knowledge_hop`이 읽는 사이 승인 버전이 바뀌면 서버가 충돌(`CONFLICT`)로 답한다. 이때 도구는 턴을 끊지 않고 한 번만 다시 읽는다(`infrastructure/tools/knowledge_graph.py`의 `_traverse`).

```mermaid
flowchart TD
    A["한 걸음 읽기"] -->|"성공"| R["이웃 정렬 후 싣기"]
    A -->|"버전 충돌"| B["출발 항목마다<br/>지금 버전 항목을 함께 조회"]
    B -->|"조회 하나라도 실패"| F1["나머지 조회를 거두고<br/>그 실패로 답함"]
    B --> C{"지금 버전에 남은<br/>출발 항목"}
    C -->|"없음"| G["사라졌다고 알림"]
    C -->|"버전이 서로 다름"| CH["바뀌었다고 알림<br/>더 쫓지 않음"]
    C -->|"한 버전으로 맞음"| D["지금 버전으로 한 번 다시 읽기"]
    D -->|"또 충돌"| CH
    D -->|"성공"| R2["이웃 싣기<br/>빠진 출발 항목은 따로 알림"]
```

- 지금 버전에서 끝난 항목(`current=false`)도 사라진 항목과 같게 뺀다.
- 최신판 조회는 task group으로 함께 돌고, 첫 실패에서 나머지를 취소해 읽기 자리를 쥐고 기다리지 않는다.

### 계획과 실행

여러 회의·여러 자료·이어지는 단계가 걸린 질문은 오케스트레이터가 `plan_write`(strict)로 할 일 목록을 만든다(`infrastructure/tools/plan.py`). 목록은 그래프 상태에 두고 메시지 이력에 쌓지 않는다. 오케스트레이터는 할 일마다 번호·목표·상태·발견 줄만 읽는다. 다시 부르면 목록을 바꾸되, 끝난 할 일의 발견은 지킨다.

실행 순서는 코드가 정한다(`application/services/chat_plan.py`, `agent/chatbot/branches/plan.py`). 의존이 풀린 대기 할 일을 동시 상한까지 함께 보낸다. 할 일의 `notes`는 탐색 안의 전사·명제 검색을 그 회의로 좁힌다.

```mermaid
stateDiagram-v2
    [*] --> 대기
    대기 --> 실행: 의존이 풀림
    실행 --> done: 탐색이 보고함
    실행 --> failed: 보고가 없음
    대기 --> blocked: 앞 할 일이 실패함 또는 서로 기다림
    done --> [*]
    failed --> [*]
    blocked --> [*]
```

### 상한

상한은 모두 안전장치다. 헛도는 호출과 부하를 끊으려는 값이고, 품질을 조절하는 값으로 쓰지 않는다. 넘으면 실행하지 않고 안내하거나 보고하게 한다. 값은 `infrastructure/policies/profiles.yml`이 갖는다. 아래 「현재 값」은 기준 커밋에서 읽은 것이다.

| 정책 키 | 무엇을 막나 | 현재 값 |
|---|---|---|
| `chat.plan.max_todos` · `max_replans` · `max_parallel_workers` | 할 일 수, 목록을 다시 쓰는 횟수, 함께 도는 worker 수 | 8 · 3 · 4 |
| `explorers.<이름>.max_steps` | 탐색 worker 하나의 걸음 수 | meetings 16 · knowledge 12 |
| `explorers.<이름>.max_hop_depth` | 한 걸음 도구를 이어 타는 깊이 | 6 |
| `explorers.<이름>.max_reports` | 못 찾은 하위 질문이 남은 보고를 다시 찾게 돌려보내는 횟수 | 3 |
| `chat.max_concurrent_reads` | 한 턴 안에서 함께 도는 서버·DB 읽기 수. 넘는 읽기는 기다린다 | 6 |
| `chat.orchestrator_steps` | 갈래 왕복 수의 상한(LangGraph super-step 기준이라 왕복으로는 약 절반) | 50 |

### 실패 격리

- 탐색 하나의 실패는 그 할 일만 failed로 남긴다.
- 도구 하나의 바깥 실패는 그 호출에만 오류로 답한다. 함께 부른 다른 호출과 다른 탐색은 계속 돈다.
- 질의 하나가 실패해도 턴은 죽지 않는다.
- 다시 불러도 결과가 안 바뀌는 실패(색인 없음 같은 것)는 연속 실패로 세지 않는다.
- 같은 도구를 같은 인자로 다시 부르면 실행하지 않고 이미 알렸다고 답한다(지시문 `chat/duplicate`).

### 인용

오케스트레이터는 근거에서 가져온 사실을 적은 줄 끝에 번호표를 표식으로 붙인다(`[N3]` 모양). 표식이 어디에 남는지가 요점이다.

| 자리 | 내용 |
|---|---|
| 스트림 | 걷어낸 본문. 청크 경계에 걸린 표식도 꼬리를 붙잡아 걷는다(`agent/chatbot/citation_marks.py`) |
| 저장되는 답(`message_end.content`) | 걷어낸 본문 |
| checkpoint | 표식 있는 전문. 다음 턴 모델과 그림자 관문이 읽는다 |
| 그림자 관문 | 답의 주장 가운데 번호표를 인용하지 못한 것을 세어 trace에 남긴다. 답을 막지 않는다(`application/services/chat_citations.py`) |

인용이 실제 번호표를 가리키는지까지는 코드가 본다. 원문이 그 주장을 뒷받침하는지는 오프라인 평가의 판정 모델이 잰다. 두 보장을 한 지표로 합치지 않는다.

**범위 밖 출처 밝히기 (APP-830).** 표식은 화면에서 걷히므로, 범위 밖 회의에서 가져온 사실은 답 본문에 출처 회의 제목을 적는다. 규칙은 범위별 지시문 셋(`chat/note`·`chat/project`·`chat/workspace`)의 답 절에 있고, 문장이 빠지면 실패하는 시험이 있다. 배경: APP-829가 계획 문장을 진행 줄로 옮기자 그 문장이 대신 하던 출처 밝히기가 답에서 사라졌다.

### 쓰기 위임

Linear·GitHub 쓰기는 지금처럼 provider 서브그래프와 승인 게이트를 지난다(`agent/chatbot/providers/`). 탐색 위임과 핸드오프가 한 메시지에 섞이면 라우터가 거절 갈래로 보내고, 거절 본문에 부를 수 있는 이름 목록을 붙인다(`orchestrator/routing.py`, `branches/refusal.py`). 섞인 호출에서 읽기만 실행하는 동작은 직결 구조(`direct_tools` 갈래)에만 있다.

### 스트림과 지연

스트림 계약은 그대로이고 새 이벤트는 없다.

```mermaid
flowchart TD
    S["오케스트레이터 응답 조각"] --> H{"앞머리 80자 안에서<br/>도구 호출이 왔나"}
    H -->|"예"| T["계획 문장으로 보고<br/>진행 줄 thinking_delta"]
    H -->|"아니오, 80자를 넘거나<br/>호출 없이 끝남"| A["답 본문 token으로 흘림"]
    A --> L{"넘긴 뒤 도구를 불렀나"}
    L -->|"예"| N["narration_leaked로 셈"]
    L -->|"아니오"| E["끝"]
```

- 앞머리 길이는 정책 `rendering.plan_hold_chars`이고 현재 값은 80자다(`profiles.yml`, `orchestrator/model.py`의 `holds_as_plan`).
- 저장되는 답(`message_end.content`)은 실제로 흘린 토큰을 이은 것이다(APP-836, `stream/events.py`·`visible_text.py`). 승인으로 끊겼다 이어지는 턴도 앞 조각에서 흘린 글을 재개 조각에 넘긴다.
- 예외 하나가 남아 있다. 한 응답 안에서 도구 호출 조각이 글보다 먼저 오고, 그 글이 80자를 넘고, 같은 턴에 승인이 끼면 저장본과 흘린 토큰이 다를 수 있다. 배포 중인 Responses API는 글을 먼저 내서 재현되지 않는다. **아직 구현 안 됨**: [APP-837](https://linear.app/minswon/issue/APP-837)(Backlog, 모델 경로를 Responses API 밖으로 바꿀 때 착수).
- 탐색 worker 안의 도구 호출은 단계 줄로 선다. 탐색 위임 자체는 줄로 서지 않는다(`ToolSpec.step_line`). 핸드오프와 보고 도구도 줄로 내지 않는다(`runner._hides_card`). 줄의 말과 고정 진행 줄은 [APP-848 spec](../APP-848/spec.md)이 정한다.

지키는 지연 기준은 첫 표시(진행 줄을 포함한 첫 프레임) p95 5초 하나다. 턴 전체 시간은 관찰값이고, 복잡한 질문은 탐색 걸음이 길어져도 된다. 지표는 첫 표시 `first_token_ms`와 답 본문 첫 글자 `first_answer_ms`로 나눠 남긴다. 짝 검사(pair test, 가짜 모델로 server·ai를 함께 띄우는 시험)는 `message_start`부터 첫 `thinking_delta`·첫 `token`·끝 프레임까지를 잰다(`tests/e2e/pair/latency.py`).

### 전환

`chat.delegation.enabled`가 구조를 고른다. 배포 기본은 **켬**이다(`profiles.yml`의 `delegation: { enabled: true, direct_prompt: chat/scoped }`).

| 값 | 오케스트레이터가 보는 도구 | 지시문 | 계획 도구 |
|---|---|---|---|
| `true`(배포) | 탐색 위임 · 계획 · 핸드오프 | profile별(`chat/note` 등) | 보임 |
| `false` | 그 profile의 탐색 worker 도구를 직결 · 핸드오프 | `chat/scoped` | 안 보임 |

인용 고쳐 쓰기(`chat.repair.enabled`)는 구현돼 있고 배포 기본은 **끔**이다(`repair: { enabled: false, ... }`).

## 검토한 다른 안

착수 때의 설계는 실행 모드 셋과 Read Skill이었다. 구현 중 사용자가 멀티 에이전트, ReAct 루프, 도구 호출 기반 리트리버를 요구해 지금 구조로 바꿨다. 결정과 되돌리는 조건은 heymoa-ai `docs/decisions/2026-10-01-chat-delegates-to-explorers.md`에 있다. 상태 칸은 기준 커밋에서 본 결과다.

| 대안 | 상태 | 왜 안 골랐나 |
|---|---|---|
| 실행 모드 셋(DIRECT·FIXED_DAG·DYNAMIC)과 답 모델이 첫 호출에서 계획을 제출하는 구조(착수 때 설계) | 폐기 | 사용자 결정으로 바꿨다. 계획을 답 모델 한 번의 제출로 고정하면, 첫 결과를 보고 다음 조회를 정하는 다단계 질의가 DYNAMIC의 상한 있는 증분에만 갇힌다. 지금은 루프가 걸음마다 다음 조회를 정하고, 여러 갈래는 `plan_write`로 나눈다 |
| Read Skill 코드 검색 사다리(정확한 ID → 어휘·밀집 검색 → 그래프 확장을 코드가 차례로) | 폐기 | 사용자가 도구 호출 기반 리트리버를 요구했다. 사다리는 어느 단계에서 멈출지를 코드 신호로 정해야 했는데, 그 판정을 모델이 후보 줄을 읽고 고르는 쪽으로 옮겼다 |
| 관계를 코드가 깊이 3까지 한 번에 펼침 | 폐기 | 어느 가지를 따라갈지를 코드가 정했다. 지금은 한 걸음씩 유사도로 정렬해 싣고 다음 걸음은 모델이 고른다 |
| typed EvidenceEnvelope(범위·판·claim·hop·coverage·중단 이유를 담는 봉투) | 폐기 | 탐색 worker의 strict 보고(`report_findings`)가 근거 번호·확신·경로·못 찾은 것을 담아 같은 자리를 맡는다 |
| 범위 회의 전사를 통째로 싣기(착수 때 동작) | 폐기 | 실린 근거를 모델이 전부로 믿어 거짓 부재를 냈다 |
| 명제 지도를 턴 앞에 싣기 | 폐기 | 턴마다 회의 피드를 처음부터 읽었다. `proposals_search` → `proposal_open`으로 옮겼다 |
| 여러 갈래 질문도 탐색 하나에 맡김 | 폐기 | 여러 회의의 담당 일을 모으는 질문에서 한 회의를 얕게 보고 끝났다 |
| 전사 검색이 조각 통째와 앞뒤 줄을 실음 | 폐기 | 결과 상한에 조각 넷만 실려 정답이 밀렸다. 후보는 한 줄씩 싣고 맥락은 `transcript_hop`으로 연다 |
| 지연 목표 15초(실시간 lane 목표를 옮겨 씀) | 폐기 | 채팅에서 사용자가 기다리는 것은 첫 표시다. 첫 표시 p95 5초 하나로 바로잡았다 |
| 읽기 하위 agent를 두지 않고 오케스트레이터에 모든 읽기 도구를 직결(착수 때 추천) | 되돌림 경로로 남김 | 하위 agent 왕복 비용을 피하려던 안이다. 오케스트레이터 맥락이 원 도구 결과로 커지고 지도·발견만 보게 할 수 없다. `chat.delegation.enabled: false` 뒤에 남겼다 |
| 라우터 모델을 앞에 따로 두고 그 뒤에 플래너 | 폐기 | 즉답에도 호출이 하나 더 붙는다. 작은 복잡도 분류기는 세 등급 정확도가 낮았다(Adaptive-RAG) |
| 인용 관문이 답을 막음(답을 모았다가 통과 뒤 흘림) | 구현했으나 배포 끔 | 첫 글자 지연이 답 전체 생성 시간만큼 는다. 고쳐 쓰기(`chat.repair.enabled`)로 구현해 두었다 |
| 인용 번호를 사용자에게 그대로 보임 | 폐기 | 번호는 모델과 코드 사이의 말이다. 화면이 번호를 링크로 그리려면 계약 변경이 필요하다 |
| 근거 충분성을 질문 낱말 겹침으로 판정 | 폐기 | 요약이 담당·기한·부정을 잃어도 충분하다고 봤다. 판정 코드를 지웠고, 충분한지는 탐색 worker가 `missing`·`exhausted`로 보고한다 |

## 범위 밖

모두 **아직 구현 안 됨**이다.

| 항목 | 이유·담당 |
|---|---|
| typed Anchor와 STRICT·PREFERRED·ALL_ALLOWED 범위 | server 저장·권한 해소·승인 재개가 필요하다. APP-606·APP-607과 함께 한다 |
| 서버 조회 보강(회의 분석 항목 단위 인용, 전사 줄 순번, 명제 커버리지, 노트 목록 페이징) | [APP-822](https://linear.app/minswon/issue/APP-822)(heymoa-server, Backlog) |
| 명제 관계 읽기 | 명제 검색과 열기는 들어왔다. 실시간 관계 스위치가 꺼져 있어(APP-737) 관계를 읽는 경로가 운영에서 채워지지 않는다 |
| 한국어 검색 방식 비교(APP-578·APP-580 인수분) | 검색 모듈의 독립 조각이다. [한국어 검색 참고 설계](../../docs/issue-proposals/korean-retrieval.md) |
| 전역 질문(프로젝트·워크스페이스 전반 주제) | 판정용 질문과 gold가 없다 |
| Web 조회, 다층 cache, 외부 반출 Guardrail | 코드에 웹 검색 도구가 없다. [웹·guardrail 참고 설계](../../docs/issue-proposals/agent-guardrails-web.md) |
| 쓰기 위임 구조 변경 | 쓰기는 한 스레드에 두는 것이 안전하다 |
| 프로젝트 사이 관계의 생성·승인 | PRO-36 |

## 실패와 되돌리기

| 실패 | 감지 | 처리 |
|---|---|---|
| 탐색 worker 하나·질의 하나가 실패함 | 할 일 상태 failed, 도구 오류 응답 | 그 할 일·그 호출만 실패로 남기고 턴은 이어간다 |
| 탐색이 걸음 상한에 닿음 | 마지막 걸음에 보고 도구만 묶음 | 찾은 것까지 보고한다 |
| 보고의 근거 번호가 이 대화에 없음 | `dropped_findings` | 그 발견만 버린다. 비율이 늘면 탐색 worker의 추론 강도를 올린다 |
| 계획 문장이 앞머리 한도를 넘겨 답으로 샘 | `narration_leaked` | 센다. 저장되는 답은 흘린 토큰 그대로라 스트림과 어긋나지 않는다(APP-837의 순서 예외만 남음) |
| 승인 버전이 한 걸음 조회 사이에 바뀜 | 서버 `CONFLICT` | 지금 버전으로 출발 항목을 맞춰 한 번 다시 읽는다. 사라졌거나 또 바뀌면 알리고 턴은 잇는다(APP-829) |
| 인용 표식이 화면에 샘 | 걷어낸 본문의 표식 검사 | 걷는 코드를 고친다 |
| 색인이 없는 회의에서 「없다」로 답함 | 0건일 때 색인 확인 | 「색인이 아직 없다」로 알린다 |
| 같은 goal로 위임을 반복함 | 턴당 위임 수 | 지시문으로만 막는다. 오케스트레이터 수준의 반복 탈출은 없다(아직 구현 안 됨) |
| 질문과 답으로 갈린 담당 배정(「누가 하나요?」 → 「제가 할게요」)을 못 찾음 | 답 판독 | 분석이 없는 회의에서 아직 못 찾는다. 지시문 예시를 더했고(APP-834) 서버 조회 보강은 APP-822 |

되돌리는 조건은 ADR이 상태로 갖는다.

```mermaid
stateDiagram-v2
    [*] --> 맡김: 배포 기본
    맡김 --> 직결: 같은 셋에서 첫 표시 p95가 5초를 넘음
    맡김 --> 직결: 거짓 부재가 직결보다 늘어남
    맡김 --> 강도_올림: dropped_findings 비율이 늘어남
    맡김 --> 계획_도구_거둠: 계획 턴의 첫 표시 p95가 5초를 넘거나 계획 없는 턴보다 거짓 부재가 늘어남
```

직결로 돌리는 것은 `chat.delegation.enabled: false` 한 줄이다. 이 구조는 저장 데이터를 바꾸지 않는다. 승인 지식·명제·회의록을 쓰지 않고, 탐색 worker의 원 결과는 checkpoint에 남지 않는다. 되돌릴 수 없는 지점은 없다.

## 열린 질문

- [ ] 합본 201의 판정자 등급은 조건마다 한 회차라 개선 폭을 판정하지 못했다. 회차를 늘려 재거나 보류 셋처럼 세 회차로 맞댄다
- [ ] 보류 셋의 판정자 등급은 한 계열(gemini, `google/gemini-2.5-flash`) 판정이고 판정자 검증을 거치지 않았다. Codex 계열과 일치를 본다
- [ ] 그림자 관문을 막는 쪽(고쳐 쓰기 켬)으로 바꿀지. 첫 글자 지연이 답 전체만큼 늦어지는 값과 근거 없는 주장 비율을 맞대 정한다
- [ ] 큰 워크스페이스에서 지도(노트 목록·승인 항목 색인)의 예산. 턴 앞 토큰이 튀는지 운영 지표로 본다
- [ ] 오케스트레이터 수준의 위임 반복 탈출이 필요한지. 턴당 위임 수가 튀는지 본다
- [ ] 외부 근거 수치를 보고서에 인용할 때 원문 표와 대조한다

## 성공 기준

측정 근거는 heymoa-ai의 다음 보고서와 이슈별 artifact다.

| 셋 | 보고서 | 조건 |
|---|---|---|
| 보류 셋 | `docs/reports/chat/20261001T170822Z-app764-agents-holdout-s2/` | 40건, 튜닝에 쓰지 않은 합성 셋(`synthetic-holdout-cases-40`), 3회차, 판정자 `google/gemini-2.5-flash`(검증 안 함) |
| 합본 201 | `docs/reports/chat/20261001T202316Z-app764-agents-pool201-829/` | 201건 내부 합성 셋(`chat-agent-pool-201`), 한 회차 |
| 이슈별 | heymoa-ai `docs/issues/APP-829-…`·`APP-830-…`·`APP-834-…`·`APP-836-…`의 `artifact.html`과 각 이슈 spec 의 「구현 기록」([APP-829](../APP-829/spec.md)·[APP-830](../APP-830/spec.md)·[APP-834](../APP-834/spec.md)·[APP-836](../APP-836/spec.md)) | — |

- [x] 보류 셋에서 판정자 등급이 단일 구조 4.56 → 새 구조 4.92로 오르고 케이스별 12-2(p≈0.013)로 갈린다
- [x] 보류 셋에서 근거 없는 주장 비율이 10% → 3%로 준다
- [x] 첫 표시 p95가 5초 안이다(보류 셋 12.8초 → 3.5초. 합본 201에서 APP-829 뒤 4.2초, [APP-829 구현 기록](../APP-829/spec.md#구현-기록))
- [x] 근거 충분성 판정에 질문 낱말 겹침이 남아 있지 않다(`context_sufficiency.py` 삭제)
- [x] 오케스트레이터에 전사 통째와 명제 지도가 실리지 않는다
- [x] 승인 버전 충돌 뒤 한 걸음 조회를 이어 간다(APP-829, `tools/knowledge_graph.py`의 `_traverse`)
- [x] 저장되는 답이 흘린 토큰과 같다(APP-836). 도구 조각이 먼저 오는 승인 턴만 예외로 APP-837에 남았다
- [ ] 합본 201에서 판정자 등급이 오른다. gemini 판정 단일 구조 4.82 → APP-829 4.95, Codex 판정 APP-764 4.29 → APP-830 4.84로 관찰했지만 조건마다 한 회차라 판정하지 못했다
- [ ] 합본 201에서 범위 밖 출처 미표시가 준다. Codex 판정 23(APP-764) → 35(APP-829) → 7(APP-830)로 관찰했고 한 회차다
- [ ] 정답 회수가 떨어지지 않는다. 184 대 179~183으로 회차 흔들림 범위 안이라 차이를 판정하지 못했다
- [ ] 턴 전체 p95는 기준이 아니다. 17초 → 30~40초로 늘어난 것을 관찰값으로 남긴다
- [ ] 질문과 답으로 갈린 담당 배정을 찾는다. 아직 못 찾는다(APP-822)
- [ ] `chat.delegation.enabled: false` 상태에서 채팅 짝 검사가 통과한다. 이 상태로 짝 검사를 돌린 기록을 확인하지 못했다(미확인)
- [ ] 권한 밖 노출·허위 인용·판 혼합이 다른 점수와 합치지 않고 개별 gate로 보고된다. APP-606·APP-607의 typed 참조 뒤에 판정한다

---

<!--
규약
- 날짜를 쓰지 않는다. git이 안다. (예외: 맨 위 「현재 상태」의 갱신일은 구현 대조 시점을 밝히려고 둔다)
- 상태·담당·진행률을 쓰지 않는다. Linear이 정본이다.
- 계약 스키마를 베끼지 않고 가리킨다. 필드 목록뿐 아니라 식별자 형식과 정규식도 마찬가지다.
  무엇이 원본이고 무엇이 미러인지는 docs contracts/README.md 의 owner·source 표가 정한다.
- 검증한 적 없는 상수·임계·버전을 확정된 값처럼 적지 않는다. 코드 심볼을 가리킨다.
- 구현 코드 블록을 쓰지 않는다. 그건 plan과 코드의 몫이다.
- 절 제목은 명사구로 쓴다. 의문문으로 달지 않는다.
- 이 파일은 docs 레포의 projects/PRO-N-<이름>/spec/APP-nnn/spec.md 에 저장한다.
-->
