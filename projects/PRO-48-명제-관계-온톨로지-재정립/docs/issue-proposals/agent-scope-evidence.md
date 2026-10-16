# Agent scope·근거 생명주기·읽기 권한 변경안

갱신: 2026-10-03

> **현재 상태**
>
> - 기준: heymoa-ai `origin/feat/app-605/agent-lane @ 9d6570bf`(같은 내용이 `origin/dev`의 `7e2c1a7b`로 들어감).
> - 판정: **대부분 아직 구현 안 됨.** 범위는 여전히 힌트다. 들어간 것은 활성 범위별 profile 셋(`note`·`project`·`workspace`), 승인 버전 충돌 뒤 다시 읽기(APP-829), 범위 밖 출처 밝히기(APP-830), 「옛 것을 지금으로」 gate뿐이다. live·review 작업 모드, 세 축 scope, revision 근거, cursor 검증은 APP-606·APP-607 뒤로 미뤄졌다.
> - 관련 이슈: APP-605 · APP-764 · APP-829 · APP-830 · APP-822 · APP-606 · APP-607

소속 lane: APP-605 AGENT의 scope별 맥락·도구 정책, APP-606 SERVER의 권한·revision 계약, APP-607 WEB의 범위·진행 표시.

이 문서는 기술별 참고 설계다. 별도 이슈나 구현 브랜치가 아니다. 실험은 소속 lane 구현 브랜치에서 config·run ID로 구분한다.

- 처음 상태(2026-09-14): 1차 제안. 아래 변경·실험은 실행하지 않았다.
- 대상: server 권한·원본, AI 맥락·도구, web 범위·진행 표시를 순서대로 분리한다.

용어: scope는 「질문이 먼저 볼 범위」, revision은 「원문·승인 기억의 판 번호」, watermark는 「어디까지 처리했는지 표시하는 위치」다.

## 이 안과 구현의 대응

| 이 문서의 후보 | 구현 결과 | 근거 코드(기준 커밋) |
|---|---|---|
| 작업 모드(live·review·project·일반) | **다르게 들어감.** 모드 대신 활성 범위 profile 셋. 턴의 `noteIds`·`projectIds` 유무로 고른다. live·review 구분은 **아직 구현 안 됨** | `infrastructure/policies/profiles.yml`, `application/policies/chat.py` |
| 탐색 범위(우선·추가 허용·엄격) 축 | **아직 구현 안 됨.** 범위는 힌트이고 엄격 범위 옵션이 없다. STRICT·PREFERRED·ALL_ALLOWED는 APP-606·APP-607 몫 | `domain/entities/chat.py`의 `ChatTurn` |
| 접근 권한 축 | 처음 상태와 같음. 선택 밖 프로젝트의 승인 지식은 서버에 묻지 않고 도구가 거절한다. 선택 프로젝트가 없으면 지식 탐색 worker 자체가 안 보인다 | `infrastructure/tools/project_knowledge.py`, `orchestrator/binding.py`(`requires_projects`) |
| 하위 agent는 부모 capability의 부분집합만 받음 | **들어감.** 탐색 worker는 읽기 도구만, provider는 intent별 도구만 받는다 | `infrastructure/tools/explorers.py`, `agent/chatbot/providers/` |
| 범위 확대 사실 표시 | **다르게 들어감.** 표식은 화면에서 걷히므로, 범위 밖 회의에서 가져온 사실은 답 본문에 회의 제목을 적는다(APP-830) | `infrastructure/policies/prompts.yml`의 `chat/note`·`chat/project`·`chat/workspace` |
| 근거 칸 `source_kind`·`revision`·`observed_at`·`validity`·`evidence_span` | **아직 구현 안 됨.** 근거는 대화 번호표(`N3`·`K7`)로만 오간다 | `application/services/chat_references.py` |
| 같은 턴 안 승인 버전 변경 처리 | **들어감(한 걸음 조회 한정).** 충돌이면 지금 버전으로 출발 항목을 맞춰 한 번 다시 읽는다 | `infrastructure/tools/knowledge_graph.py`의 `_traverse`(APP-829) |
| 옛 근거를 지금 사실로 쓰는지 판정 | **들어감(평가).** rubric gate `stale_as_current` | heymoa-ai `benchmarks/grading/rubrics/chat-turn.yaml` |
| cursor 재사용 검증 | **아직 구현 안 됨.** 노트 목록 페이징 자체가 APP-822(Backlog) | — |

## 해결할 문제

처음 상태에서 scope는 「무엇부터 볼지」의 힌트였다. live·회의 후 검토·project별 작업 상태는 따로 입력으로 표현하지 않았다. 기준 커밋에서도 같다(`ChatTurn` docstring: 「범위는 경계가 아니라 힌트」).

그러나 최신 발화의 임시 판단과 승인된 프로젝트 결정은 권위와 시점이 다르다. 새 retriever만 더해서는 이 차이가 사라지지 않는다. 그래서 범위·상태·버전·권한을 함께 설계한다. 공통 판정 방식은 [요구사항 검토](../research/requirements-review.md), 읽기 제어는 [orchestrator](agent-orchestration.md)에 둔다.

## 확인한 구현과 실패 가설

처음 근거는 APP-595 작업 트리 `ca3054b7`이었다(지금은 없음). 배포 상태를 확인한 것은 아니다. 「지금」 칸은 기준 커밋에서 다시 본 결과다.

| 처음 확인한 사실 | 평가할 실패 | 지금 |
|---|---|---|
| `ChatTurn`에 workspace/note/project ID가 있고 범위는 힌트로 정의 | live와 검토본에 같은 맥락 정책을 적용해 임시 판단을 확정으로 답함 | 같다. 범위별 profile이 셋 생겼지만 live·review를 구분하지 않는다 |
| 전사 검색은 선택 범위 우선 후 workspace로 확장 | 선택 회의만 묻는 질문에서 다른 회의 사실이 섞임 | 같다(`application/services/scoped_search.py`의 `search_scope_first`). 섞이면 회의 제목을 밝히게 했다(APP-830) |
| 프로젝트 지식 도구는 선택 프로젝트 밖을 거절 | 전사와 승인 지식의 범위 의미 차이를 agent가 설명하지 못함 | 같다(`infrastructure/tools/project_knowledge.py`). 설명 여부는 미확인 |
| 승인 graph 시작점은 한 프로젝트·한 승인 버전 | 긴 턴에서 다른 조회 결과와 버전이 섞여 현재 상태를 오답 처리 | 한 걸음 도구가 버전 충돌 뒤 한 번 다시 읽는다(APP-829). 턴 전체의 버전 snapshot은 없다 |
| `NoteRef`는 읽은 회의록이며 실제 주장 인용 여부는 보지 않음 | 읽은 자료의 목록만으로 답의 근거 충실성을 과대평가 | `NoteRef`는 그대로다(`application/dto/turn_events.py`). 별도로 그림자 관문이 번호표를 인용하지 못한 주장을 센다(`application/services/chat_citations.py`) |

처음 근거 파일(heymoa-ai 경로): `domain/entities/chat.py`, `application/services/scoped_search.py`, `infrastructure/tools/project_knowledge.py`, `application/dto/turn_events.py`. 넷 다 기준 커밋에 있다.

실패는 코드에서 도출한 검증 사례이며 아직 빈도를 재지 않았다(범위 밖 출처 미표시만 합본 201에서 Codex 판정으로 23 → 35 → 7을 관찰, [APP-830 구현 기록](../../spec/APP-830/spec.md#구현-기록)). 기존 필터가 있다는 사실과 전체 경로에서 권한이 정확하다는 결론은 구분한다.

## Scope를 세 축으로 분리 (아직 구현 안 됨)

| 축 | 결정 주체 | 의미 |
|---|---|---|
| 작업 모드 | 사용자 위치·요청을 서버가 해석 | live, review, project, 일반 질문 |
| 탐색 범위 | 제품 정책과 명시 선택 | 우선 범위, 추가 탐색 가능 범위, 엄격 제한 여부 |
| 접근 권한 | server의 현재 사용자·자원 권한 | 모델이 요청해도 넘어갈 수 없는 경계 |

- 모드는 권한을 주지 않는다. 프로젝트 선택도 멤버십을 대신하지 않는다.
- 하위 agent는 부모가 받은 capability의 부분집합만 받는다(이것은 들어감).
- 범위 확대가 허용된 요청은 확대 사실을 표시한다. 엄격 범위 요청은 결과가 없어도 넓히지 않는다(엄격 범위는 아직 구현 안 됨).
- 사용자에게 조회마다 재승인을 요구하는 정책은 이 안에 넣지 않는다.

지금 구현의 범위 선택은 다음과 같다.

```mermaid
flowchart TD
    T["턴 입력<br/>noteIds · projectIds"] --> N{"noteIds 있음"}
    N -->|"예"| PN["note profile<br/>회의 · 승인 지식 탐색"]
    N -->|"아니오"| P{"projectIds 있음"}
    P -->|"예"| PP["project profile<br/>승인 지식 · 회의 탐색"]
    P -->|"아니오"| PW["workspace profile<br/>회의 탐색"]
    PN --> S["전사 검색은 붙인 범위 먼저<br/>모자라면 워크스페이스로"]
    PP --> S
    PW --> S
    S --> D["범위 밖에서 찾은 사실은<br/>답에 회의 제목을 적음"]
```

## 모드별 기본 맥락 (아직 구현 안 됨)

| 모드 | 기본 제공 | 필요 시 읽기 | 상태 표시 |
|---|---|---|---|
| live | 최신 확정 발화 tail·watermark·현재 주제와 후보 | 같은 회의 이전 발화, 허용 project 기억 | 미처리·후보·잠정 판단 |
| review | 검토 revision·후보·근거·변경 diff | 해당 발화 원문, 관련 승인 기억 | 검토 중·승인 대기·확정 |
| project | 최신 승인 버전·항목 색인·요약 | 페이지 목록·관계·상세 근거·회의 원문 | 현재·대체됨·폐기됨·충돌 미해결 |

표의 맥락은 새 정책 후보다. 모든 필드가 지금 요청에 있다는 뜻이 아니다.

지금은 모드 대신 지도 하나를 싣는다(`infrastructure/agent/chatbot/context/retrievers/turn_map.py`). 범위 회의의 번호·제목·날짜·상태와 요약 첫머리, 노트 목록, 선택 프로젝트의 승인 항목·할 일 색인이다. project 행의 「현재·대체됨」 구분은 도구 결과의 `current=false`·`stale=true`로 일부 드러나고, 지시문 예시가 이를 다룬다(APP-834).

- 요약은 읽기 진입점으로 쓰고, 원문과 현재 상태의 단일 정본으로 취급하지 않는다.
- 명제·주제·요약을 모두 무조건 prompt에 넣지 않고 필요한 증거 단위와 예산으로 고른다. 들어감: 전사와 명제 지도는 턴 앞에 싣지 않고 탐색 worker가 찾는다.

## 근거 생명주기

```mermaid
flowchart LR
    T[발화 원문과 revision] --> C[후보 명제와 관계]
    C --> R[검토 revision]
    R --> A[승인 기억 버전]
    A --> S[요약과 검색 색인]
    S --> Q[답의 주장과 원문 근거]
    T --> Q
    A --> Q
```

- 근거는 `source_kind`, `source_id`, `revision`, `observed_at`, `validity`, `evidence_span`을 구분하는 후보를 둔다. **아직 구현 안 됨.** 지금은 대화 번호표가 종류와 id만 기억한다.
- 발생 시점과 시스템이 읽은 시점은 다르다. 회의 당시 맞던 결정과 지금 유효한 결정을 섞지 않는다. 평가에서는 `stale_as_current` gate가 이를 본다.
- 같은 턴의 읽기 snapshot 정책과 중간 변경 시 재조회 정책을 비교한다. 들어간 것은 한 걸음 조회의 「충돌이면 한 번 다시 읽기」뿐이다(APP-829). snapshot 정책 비교는 미확인.
- 삭제·권한 회수·승인 버전 변경이 캐시·검색·graph·반환 참조까지 전파되는지 검증한다. 미확인.
- 인터넷 근거는 내부 기억 revision과 별개 namespace를 쓴다. [외부 읽기와 guardrail](agent-guardrails-web.md)을 따른다(웹 도구는 아직 구현 안 됨).

## 강제할 읽기 경계

| 경계 | 지금 |
|---|---|
| 요청의 사용자·workspace·project 정보를 서버에서 검증하고 필터를 구성한다 | 미확인. 내부 인증은 APP-500 몫이다 |
| 검색 후보 조회 전에 허용 자원을 좁힌다. 반환 후에도 ID·범위를 검사한다 | 전사 검색은 워크스페이스의 허용 노트로 좁힌다(`scoped_search.py`의 `NoteScope`). 번호표에 없는 id는 도구가 거절한다 |
| graph expansion의 모든 끝점과 원문 상세 조회에 같은 권한 정책을 적용한다 | 미확인 |
| cursor는 다른 사용자·범위·revision에 재사용할 수 없도록 검증한다 | 아직 구현 안 됨(APP-822) |
| 턴 캐시와 하위 agent가 다른 사용자·프로젝트 결과를 재사용하지 않는지 확인한다 | 턴 캐시는 턴 단위다(`TurnScopedContext`). 사용자 사이 재사용 검증은 미확인 |
| LLM rubric은 범위 준수의 보조 관측이다. 실제 차단은 코드·서버에서 한다 | 원칙은 그대로다 |

## Event의 구분

| 종류 | 예 | 목적 |
|---|---|---|
| 실행 event | 읽기 시작·완료·재시도·부분 결과·실패 | 현재 작업 진행과 읽지 못한 범위 표시 |
| 도메인 event | 후보 변경·검토본 변경·승인 버전 변경 | 기억 상태 갱신과 재현 가능한 평가 |

- 기존 ToolStarted/Finished로 충분한 진행은 재사용한다. **들어감.** 새 계약 필드 없이 단계 줄(`tool_call_start`·`tool_call_result`)과 진행 줄(`thinking_delta`)을 쓴다.
- 새 계약 필드는 실제 표시·재처리 요구가 있을 때 더한다.
- 근거 상태와 내부 사고 텍스트를 같은 event로 취급하지 않는다. 다만 도구 앞 짧은 계획 문장은 진행 줄로 보인다(APP-829).
- 멱등 식별자·순서·중복 처리·최종 상태를 검증하고 old consumer 동작도 확인한다. 미확인.

## 비교군과 판정 자료 (실행 기록 없음)

A는 지금의 힌트 기반 scope, B는 모드별 기본 맥락, C는 B에 명시 탐색 정책·revision 근거를 더한다. 세 비교군을 돌린 기록은 찾지 못했다(미확인).

- retriever와 모델을 고정해 정책 효과를 먼저 재고, 이후 새 검색과 통합한다.
- 동명 회의·중복 프로젝트 용어·권한 회수·옛 cursor·회의 중 새 발화·검토 중 변경·승인 후 수정 사례를 넣는다.
- 전체 목록 질문에는 첫 페이지로 충분한 경우와 여러 페이지가 필요한 경우를 모두 둔다.
- 정답 없는 범위에서 다른 범위로 넓히면 맞는 답이 생기는 사례로 엄격 범위와 힌트 모드를 구별한다.

## 지표와 완료 gate

| 지표 | 분모와 관측 | 지금 |
|---|---|---|
| 근거 완결성 | 질문별 필요한 원자 사실 중 정확한 상태·버전으로 회수한 비율 | 미확인 |
| 목록 완결성 | 허용 snapshot의 전체 항목 중 답에 포함한 비율, 잘림 표시 정확도 | 미확인 |
| 최신성 | 수정·폐기된 근거를 현재 사실로 쓴 비율 | rubric gate `stale_as_current`로 판정 |
| scope 준수 | 엄격 범위와 확장 허용 정책 각각의 위반·과잉 거절 | 확장 쪽만. rubric gate `outside_scope_undisclosed`(범위 밖 출처 미표시) |
| 복구 성공 | 요약에서 빠진 필수 정보를 제한된 읽기로 회수하고 쓴 비율 | 미확인 |
| 운영 | 모드별 p50/p95 지연·토큰·조회 수·revision 재시도 | 첫 표시 p95(전체)만. 모드별은 없음 |

- 권한 밖 내용 반환과 다른 사용자 캐시 재사용은 개별 차단 gate다. APP-606·APP-607 뒤에 판정한다.
- 품질·지연·누락의 수치 문턱은 baseline과 사람 판정 calibration 뒤 정한다. 채팅 첫 표시 p95 5초만 정해졌고 나머지는 미확인이다.
- 허용 데이터가 없는 상황과 조회 장애를 구별해 성공률 분모에서 실패를 숨기지 않는다. 들어감: 0건이면 색인 유무를 확인해 「색인이 아직 없다」로 알린다.

## 의존성과 병렬·되돌리기

- server는 권한·revision fixture, AI는 맥락 adapter·도구 enforcement, web은 표시 mock을 병렬로 만들 수 있다.
- 공통 필드가 정해지기 전에는 mock/replay로 진행하고 public 계약을 먼저 얼리지 않는다. 지금까지 계약 변경은 없었다.
- 전환할 때 수신부 호환성을 먼저 확보하고, 발신 활성화·화면 소비를 뒤따르게 한다.
- 원문·승인 기억을 바꾸지 않는 읽기 정책부터 실험하고 profile별로 기존 경로에 돌아간다.
- 새 보안 경계는 rollback을 이유로 제거하지 않는다. 호환 adapter로 기존 읽기에 같은 필터를 적용한다.

## 참고

- [MemGPT](https://arxiv.org/abs/2310.08560): active context와 외부 기억의 분리 근거. 접근 권한 설계를 대신하지 않는다.
- [Anthropic context engineering](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents): 필요한 맥락을 단계적으로 읽는 운영 사례.
