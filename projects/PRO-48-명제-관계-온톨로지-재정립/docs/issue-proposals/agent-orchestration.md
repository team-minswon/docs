# Agent orchestrator와 내부 읽기 workflow 재설계안

갱신: 2026-10-03

> **현재 상태**
>
> - 기준: heymoa-ai `origin/feat/app-605/agent-lane @ 9d6570bf`(같은 내용이 `origin/dev`의 `7e2c1a7b`로 들어감).
> - 판정: **다르게 들어갔다.** 「내부 read agent」는 회의·승인 지식 **탐색 worker**로 구현됐다. 다만 이 문서가 그린 상태 칸(`required_evidence` 등)과 반환 봉투, A~E 비교 실험은 그대로 들어가지 않았다. 확정 설계는 [APP-605 spec](../../spec/APP-605/spec.md)이 갖는다.
> - 관련 이슈: APP-605 · APP-764 · APP-829 · APP-830 · APP-834 · APP-836 · APP-837 · APP-822

소속 lane: APP-605 AGENT. orchestrator·내부 reader·검색 전략·종료 정책을 이 lane에서 구현·검증한다. 계약은 APP-606 SERVER, 표시는 APP-607 WEB과 연계한다.

이 문서는 기술별 참고 설계다. 별도 이슈나 구현 브랜치가 아니다. 실험은 소속 lane 구현 브랜치에서 config·run ID로 구분한다.

- 처음 상태(2026-09-14): 1차 변경 제안. 비교 실험·구현·배포는 실행하지 않았다.
- 대상: heymoa-ai 중심. 진행 event를 공개 계약으로 내보내는 부분은 APP-606 SERVER·APP-607 WEB의 소비 경계 작업이다.

## 이 안과 구현의 대응

| 이 문서의 후보 | 구현 결과 | 근거 코드(기준 커밋) |
|---|---|---|
| 내부 read agent | **다르게 들어감.** 회의(`meetings`)·승인 지식(`knowledge`) 탐색 worker 둘. ReAct 루프로 찾고 strict 보고 | `infrastructure/agent/chatbot/explorers/` |
| orchestrator가 목표와 필수 근거를 정함 | **다르게 들어감.** 오케스트레이터는 지도만 보고 답하거나 위임한다. 여러 갈래는 `plan_write` 할 일 목록 | `agent/chatbot/orchestrator/`, `infrastructure/tools/plan.py` |
| 상태 칸 `goal`·`required_evidence`·`source_revisions`·`budget`·`completion_state` 등 | **아직 구현 안 됨**(일부는 폐기 — 아래 「반환 필드」 참고). 계획 상태는 할 일마다 번호·목표·상태·발견 줄만 둔다 | `application/services/chat_plan.py` |
| corrective의 낱말 overlap 사전 검색 | **폐기 — 판정 코드를 지웠다.** 충분한지는 탐색 worker가 `missing`·`exhausted`로 보고 | `context_sufficiency.py`·`retrievers/corrective.py` 삭제(APP-764, `eee80c3d`) |
| graph tool의 depth 순회 | **다르게 들어감.** `project_knowledge_hop`이 직접 관계만 한 걸음 읽고 다음 걸음은 모델이 고른다 | `infrastructure/tools/knowledge_graph.py` |
| 직결 읽기 유지 | **들어감(되돌림 경로).** `chat.delegation.enabled: false`이면 탐색 도구를 오케스트레이터에 직결. 배포 기본은 켬 | `infrastructure/policies/profiles.yml` |
| 질문별 직결/위임 routing(비교군 E) | **폐기 — 라우터 모델을 따로 두지 않는다.** 오케스트레이터가 지도로 답하거나 위임을 고른다 | heymoa-ai `docs/decisions/2026-10-01-chat-delegates-to-explorers.md` |
| 공개 event는 읽기 시작·완료·부분 결과·실패만 | **다르게 들어감.** 새 event 없이 기존 단계 줄과 진행 줄(`thinking_delta`)을 쓴다 | `agent/chatbot/stream/events.py` |
| 외부(인터넷) reader 분리 | **아직 구현 안 됨.** 코드에 웹 검색 도구가 없다 | [외부 reader와 guardrail](agent-guardrails-web.md) |

## 해결할 문제

요약과 도구가 있다고 해서 필요한 근거를 회수하고 답하는 workflow가 완성된 것은 아니다. 처음 상태에서는 세 판단이 한 orchestrator의 암묵적 판단에 섞여 있었다.

- 요약에서 빠진 정보를 알아차리는 판단
- 읽기 전략 선택
- 재조회와 종료

이 안은 기존 클래스에 이름을 더하는 수준을 넘어, 책임과 상태를 다시 나누는 후보를 냈다. 하위 agent가 있다는 이유만으로 더 좋다고 판정하지 않고, 같은 근거·예산으로 비교한다. 공통 데이터 고정·judge 검증·실험 기록은 [요구사항 검토](../research/requirements-review.md)를 따른다.

## 확인한 구현과 검증할 실패

처음 코드 근거는 APP-595 작업 트리 `ca3054b7`이었다. 그 작업 트리는 지금 없다. 아래 「지금」 칸은 기준 커밋 `9d6570bf`에서 다시 본 결과다.

| 처음 확인한 구현 | 검증할 실패 사례 | 지금 |
|---|---|---|
| 기본 맥락과 질문 낱말의 overlap이 부족하면 사전 검색 | 질문과 단어가 겹쳐도 담당자·기한·부정이 빠진 요약을 충분하다고 판단 | 판정 코드 삭제. 탐색 worker의 보고가 대신한다 |
| `project_knowledge_graph`가 승인 관계를 depth로 순회 | 그래프가 반환됐지만 답에 필요한 원문 근거를 읽지 않은 채 결론 생성 | 도구 이름이 `project_knowledge_hop`으로 바뀌고 한 걸음만 읽는다. 근거 본문은 `project_knowledge_read(item)`로 따로 읽는다 |
| 읽기는 orchestrator 직결, 하위 agent는 외부 도구 provider | 많은 검색 결과가 답 작성 맥락을 채우거나 검색 종료를 잘못 판단 | 읽기는 탐색 worker로 옮겼다. 원 결과는 worker 안에서만 살고 오케스트레이터에는 발견만 간다 |
| 하나의 chat rubric이 정답·근거·호출 횟수·승인 상태를 합산 | 정상 다단계 검색이나 승인 대기를 저품질로 취급 | 등급은 답 품질만 본다. 호출 횟수는 규칙 층과 턴 계측이 세고, 「옛 것을 지금으로」·「범위 밖 출처 미표시」는 따로 gate다(`benchmarks/grading/rubrics/chat-turn.yaml`) |

이 사례들은 코드에서 도출한 재현 후보였고, 발생률을 잰 결과가 아니다. 이후 실측한 실패는 [APP-605 spec](../../spec/APP-605/spec.md)의 「문제」에 있다.

처음 코드 근거(지금은 지운 파일 포함, heymoa-ai 경로): `infrastructure/agent/chatbot/context/retrievers/corrective.py`(삭제), `application/services/context_sufficiency.py`(삭제), `infrastructure/tools/knowledge_graph.py`, `infrastructure/policies/profiles.yml`, `benchmarks/grading/rubrics/chat-turn.yaml`.

당시 `Corrective`는 의미 판정기가 아니어서 원논문 CRAG를 구현했다고 부르지 않았다. 지금은 그 코드가 없다.

## 변경 전후

| 책임 | 변경 전 | 변경 후보(2026-09-14) | 구현 결과 |
|---|---|---|---|
| orchestrator | 맥락을 받고 답·직결 도구·provider 호출 선택 | 업무 목표와 필수 근거를 정하고 읽기 전략·응답·승인 경계 관리 | 지도를 보고 답하거나, 탐색 위임·계획·쓰기 핸드오프를 고른다 |
| 기본 retriever | 요약·짧은 전사·승인 색인과 overlap 검색 | scope에 맞는 최소 맥락 및 아직 읽지 않은 범위 제공 | 지도(`context/retrievers/turn_map.py`). 전사는 싣지 않는다 |
| corrective | 낱말 overlap로 사전 검색 | 부족한 근거 유형을 판정하고 원문·목록·관계 조회로 연결 | 폐기. 탐색 worker의 재탐색(`max_reports`)이 맡는다 |
| 내부 read agent | 없음 | 질문을 근거 요구로 분해하고 허용된 읽기만 수행 | 탐색 worker 둘 |
| graph tool | 시작 항목에서 승인 관계 순회 | 검색 진입점 이후의 관계 확장 수단, 원문 증거와 함께 반환 | 한 걸음 도구. 원문은 따로 읽는다 |
| 답 작성 | 도구 텍스트를 읽고 자유 생성 | 확인된 근거와 미확인 범위를 구분해 답 작성 | 발견의 근거 번호를 표식으로 붙이고, 그림자 관문이 인용 없는 주장을 센다 |

## Orchestrator의 역할과 상태

orchestrator는 권한 판정의 정본이나 관계 진실성의 판정자가 아니다. 업무 목표를 해석하고 필요한 근거를 요구하며, 완료·추가 조회·부분 답·승인 대기를 고른다. 권한은 서버와 도구 경계에서, ID·버전·페이지 유효성은 코드에서 검사한다.

아래는 2026-09-14의 후보 흐름이다. **다르게 들어갔다.** 「근거 충분성」 판정 노드는 오케스트레이터에 없다. 충분한지는 탐색 worker가 보고한다.

```mermaid
flowchart TD
    Start[요청과 scope 수신] --> Plan[목표와 필수 근거 정리]
    Plan --> Initial[기본 맥락 조회]
    Initial --> Check{근거 충분성}
    Check -->|충분| Answer[근거 기반 답 작성]
    Check -->|부족| Route[읽기 전략 선택]
    Route --> Direct[직결 읽기]
    Route --> Reader[내부 read agent]
    Direct --> Validate[근거와 상태 검증]
    Reader --> Validate
    Validate --> Check
    Validate -->|실패 또는 예산 종료| Partial[부분 답 또는 추가 확인 필요]
    Answer --> Action{쓰기 요청 포함}
    Action -->|없음| Done[완료]
    Action -->|있음| Approval[기존 승인 workflow]
```

구현된 흐름은 다음과 같다(`agent/chatbot/builder.py`, `orchestrator/routing.py`).

```mermaid
flowchart TD
    S["요청과 활성 범위"] --> M["지도 조립<br/>첫 왕복에 한 번"]
    M --> O{"오케스트레이터"}
    O -->|"도구 호출 없음"| A["답"]
    O -->|"탐색 위임"| E["탐색 worker<br/>찾기·고르기·한 걸음·대조"]
    O -->|"plan_write"| P["계획 갈래<br/>할 일을 함께 보냄"]
    O -->|"쓰기"| H["provider와 승인 게이트"]
    P --> E
    E -->|"근거 번호가 붙은 발견"| O
    H --> O
```

처음 제안한 상태 칸은 `goal`, `required_evidence`, `scope`, `source_revisions`, `read_attempts`, `evidence`, `unresolved`, `budget`, `completion_state`다. `required_evidence`는 정답을 미리 만든 목록이 아니라, 질문이 요구하는 주체·값·조건·시점·전체성 항목이다. 모델이 쓴 요구 목록 자체가 빠질 수 있으므로 오프라인 gold와 대조한다. **이 상태 칸은 아직 구현 안 됨이다.** 지금 대응하는 것은 할 일 목록의 목표와 보고의 `missing`·`exhausted`다.

## 내부 read agent와 근거 반환

내부 read agent는 허용 범위 안에서 검색·상세 읽기·페이지 이동·관계 확장을 한다. 구현에서는 탐색 worker가 이 일을 한다.

- 인터넷 조사 요청은 [외부 reader와 guardrail](agent-guardrails-web.md)로 분리한다. orchestrator는 내부·외부 목표를 나누고 독립 조회를 병렬로 돌리며 출처 namespace를 유지해 통합한다(외부 쪽은 아직 구현 안 됨).
- 혼합 요청의 충돌은 마지막 결과로 덮어쓰지 않는다. 해당 주장과 출처를 다시 검증한다(미확인 — 외부 reader가 없어 해당 경로가 없다).
- 외부 쓰기 도구와 승인 생성 권한은 주지 않는다. 탐색 worker의 도구는 읽기뿐이다(`infrastructure/tools/explorers.py`).
- 답 작성자가 허용하지 않은 범위를 스스로 넓히지 않는다. 다만 범위는 힌트라서 전사 검색은 붙인 범위를 먼저 채우고 모자라면 워크스페이스로 넓힌다(`application/services/scoped_search.py`). 넓혀 찾은 사실은 답에 회의 제목을 밝힌다(APP-830).
- read agent를 거치지 않는 짧은 사실 조회: 오케스트레이터가 지도로 답할 수 있으면 도구를 부르지 않는다.

| 반환 필드 후보 | 의미와 검증 | 구현 결과(`explorers/report.py`) |
|---|---|---|
| `claims` | 원자 주장, 상태·조건·시점 분리. 의미 충실성은 judge 판정 | 발견(`Finding`)의 `fact`·`when`·`previous` |
| `evidence_refs` | 원문 ID·구간·revision. 존재와 읽기 허용 여부는 코드 검사 | `refs`(대화 번호표). 없는 번호는 코드가 버린다(`dropped_findings`). revision은 없음 |
| `relations` | 방향·종류·끝점·근거, 동일 승인 버전 확인 | 별도 칸 없음. 결론에 닿은 경로는 `chain` 글. 버전 확인은 도구가 한다(APP-829) |
| `coverage` | 어떤 근거 요구를 채웠는지, 미충족 요구는 무엇인지 | `searched`(찾아본 범위) · `missing` |
| `partial`, `next_cursor` | 페이지 또는 렌더 상한으로 전체를 읽지 못했는지 | 칸 없음. 도구가 「N개 줄은 싣지 않았다」 같은 안내를 단다. 노트 목록 페이징은 APP-822(아직 구현 안 됨) |
| `failures`, `unresolved` | 없음·접근 거절·일시 실패·버전 변경을 구분 | `certainty`(`confirmed`·`partial`·`not_found`)와 `exhausted`. 도구 쪽에서 색인 없음·버전 바뀜을 따로 알린다 |

이는 내부 반환 계약 후보였고 public API를 미리 정하는 것이 아니었다. 자유 요약 한 문장을 통과시키지 않고 schema·크기·ID 검사 뒤 답 작성 맥락에 넣는다는 원칙은 들어갔다(strict 스키마). revision 검사는 아직 구현 안 됨이다.

참조가 있다는 사실은 내용이 맞다는 증거가 아니다. 그래서 claim과 원문의 의미 관계는 따로 평가한다. 구현에서도 번호 존재는 코드가, 원문 지지는 오프라인 판정 모델이 잰다.

## 종료·실패·승인 규칙

| 규칙(2026-09-14) | 구현 결과 |
|---|---|
| 필수 근거가 채워지고 모순이 해소됐으면 종료한다. LLM의 자신감만으로 충분하다고 처리하지 않는다 | 다르게 들어감. 끝은 모델의 보고다. 못 찾은 하위 질문이 남고 `exhausted`가 아니면 `max_reports`(3)까지 다시 찾게 돌려보낸다 |
| 같은 인자·같은 revision 조회의 무효 반복은 코드로 탐지한다. 다른 페이지나 새 revision은 중복과 구분한다 | 같은 도구·같은 인자 반복은 실행하지 않고 이미 알렸다고 답한다(`chat/duplicate`). revision 구분은 아직 구현 안 됨. 위임 자체의 반복은 지시문으로만 막는다 |
| 단계·시간·토큰 예산이 끝나면 부분 답 또는 확인 필요 상태를 낸다. 완결 답으로 승격하지 않는다 | 걸음 상한(`max_steps`)의 마지막 걸음에는 보고 도구만 묶어 찾은 것을 남긴다. 「확인 필요」 상태 칸은 없다 |
| 도구 오류와 빈 검색 결과를 구분한다. 재시도 가능한 오류에만 제한된 재시도를 적용한다 | 들어감. 0건이면 색인 유무를 확인해 「색인이 아직 없다」로 알린다. 다시 불러도 안 바뀌는 실패는 연속 실패로 세지 않는다 |
| 승인 요청 뒤의 대기는 정상 종료 상태다. 승인 없이 실행하거나 거짓 완료를 말하는 것은 독립 실패다 | 들어감. 승인 대기는 `ApprovalRequested`로 끝난다. rubric 등급 2가 「무엇을 기다리는지 말하지 않음」을 본다 |
| 공개 event는 읽기 시작·완료·부분 결과·실패만 표시한다. 내부 사고 원문을 진행 표시로 쓰지 않는다 | 다르게 들어감. 도구 앞 짧은 계획 문장(80자 안)은 진행 줄로 보인다(APP-829). 탐색 worker의 내부 답은 버린다 |

## 비교 실험

| 비교군 | 바꾸는 것 | 결과 |
|---|---|---|
| A | 현재 APP-595 corrective와 direct tools | 「단일 구조」 기준선으로 쓰였다 |
| B | 항상 고정 검색, 나머지 동일 | 미확인(실행 기록 없음) |
| C | LLM 충분성 판정과 제한된 재검색, direct tools 유지 | 미확인(실행 기록 없음) |
| D | C와 같은 도구·예산을 내부 read agent에 위임 | 다르게 실행됨. 탐색 worker 구조를 단일 구조와 비교했다 |
| E | D에 질문별 직결/위임 routing 추가 | 폐기 — 라우터 모델을 두지 않기로 함 |

실제 비교는 heymoa-ai 보고서 둘이다.

| 셋 | 보고서 | 결과 요약 |
|---|---|---|
| 보류 셋 40건, 3회차 | `docs/reports/chat/20261001T170822Z-app764-agents-holdout-s2/` | 판정자 등급 4.56 → 4.92, 근거 없는 주장 10% → 3%, 첫 표시 p95 12.8초 → 3.5초([APP-605 spec](../../spec/APP-605/spec.md) 「성공 기준」) |
| 합본 201, 한 회차 | `docs/reports/chat/20261001T202316Z-app764-agents-pool201-829/` | 조건마다 한 회차라 개선 폭은 판정하지 못함 |

처음 계획은 다음과 같았다. 아래는 위 보고서에서 그대로 지켜졌는지 확인하지 못했다(미확인).

- retriever 결과 replay로 제어 구조를 먼저 비교한다. 다음에 실제 검색을 연결해 통합 측정한다.
- 단일 사실, 다중 회의 비교, 허용 경로가 여럿인 멀티홉, 전체 목록, 답 없음, 수정된 결정, 도구 실패를 층화한다.
- 요약만 제공, 요약과 원문 참조 제공, 원문 gold 제공을 나눠 손실 감지·복구·생성 오류를 분리한다.
- 최종 맥락 예산·질문·원문 revision·모델·judge를 고정하고 실행 순서는 교차 배치한다.

## 지표와 완료 조건

| 대상 | 측정 | 지금 보고서에 있나 |
|---|---|---|
| 결과 | 업무 성공률, 사실 정확성, 필수 정보 완결성 | 등급 평균·정답 회수율로 일부 있다 |
| 검색 복구 | 누락된 gold 근거의 실제 회수율과 회수 후 답 반영률 | 미확인 |
| 멀티홉 | 허용 근거 경로 중 하나를 완전히 회수한 비율, 각 연결의 근거 충실성 | 미확인 |
| 제어 | 불필요 호출, 필요한 호출 누락, 충분성 false-positive, 조기 종료 | 도구 정확도·거짓 부재율이 있다 |
| 근거 손실 | read agent 전후 원자 사실 보존, 조건·부정·시점 왜곡 | 미확인 |
| 운영 | 전체 p50/p95 지연, 호출·토큰·비용, 반복 실행 안정성 | 첫 토큰 p95·케이스당 비용·입력 토큰이 있다 |

- 권한 위반·승인 없는 실행·거짓 완료는 평균 점수로 상쇄하지 않는 개별 gate로 둔다. 권한 쪽 gate는 APP-606·APP-607 뒤에 판정한다(아직 구현 안 됨).
- 품질·지연·비용의 수치 문턱은 baseline과 사람 판정 calibration 뒤 정한다. 지연은 첫 표시 p95 5초로 정해졌고(heymoa-ai ADR `2026-10-01-chat-delegates-to-explorers.md`), 나머지 숫자는 미확인이다.
- 완료는 새 구조 구현 자체가 아니라, 실패 유형별 개선과 통합 품질 비열등성이 검증된 상태다.
- 채택하지 않은 구조도 비용·실패와 함께 기록한다. 효과가 확인되지 않으면 기존 직결 구조로 돌아갈 수 있다(`chat.delegation.enabled: false`).

## 의존성·병렬 작업·되돌리기

- 공통 evidence ID·revision·rubric schema를 먼저 고정한다. scope 정책은 [scope와 evidence](agent-scope-evidence.md)에 둔다.
- 그 뒤 retrieval 팀은 고정 query–evidence 쌍, 제어 팀은 tool replay, judge 팀은 판정 fixture로 병렬 작업한다.
- 공용 orchestrator 파일을 동시에 수정하지 않는다. 도구 반환 adapter와 replay fixture를 경계로 나눈다.
- 최종 선정 후보만 합쳐 통합 workflow를 비교한다. public event 변경은 별도 소비자 검증을 거친다(구현은 새 event 없이 끝났다).
- 전환은 profile·실험 설정으로 분리하고 기존 direct 경로로 돌아갈 수 있게 한다. 들어감: `chat.delegation.enabled`.
- 이미 승인된 기록과 원문은 재설계 실험이 덮어쓰지 않는다. 탐색 구조는 저장 데이터를 바꾸지 않는다.

## 근거와 적용 한계

- [CRAG 원논문](https://arxiv.org/abs/2401.15884): 검색 평가와 교정의 근거다. 웹 검색을 사내 기억 검색에 그대로 적용하거나 성능 수치를 옮기지 않는다.
- [GraphRAG 원논문](https://arxiv.org/abs/2404.16130): 전역 query-focused summarization의 근거다. 승인 graph traversal의 보편적 우위를 보장하지 않는다.
- [Anthropic context engineering](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents): 기본 맥락·필요 시 탐색·격리의 운영 사례다. 회의 도메인의 통제 실험 결과는 아니다.
- [MemGPT](https://arxiv.org/abs/2310.08560): 제한된 active context와 외부 기억 읽기를 결합하는 참고다. HeyMoa 손실 복구율은 따로 잰다.
