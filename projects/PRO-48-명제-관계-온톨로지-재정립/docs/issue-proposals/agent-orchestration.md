# Agent orchestrator와 내부 읽기 workflow 재설계안

소속 lane: APP-605 AGENT. orchestrator·내부 reader·검색 전략·종료 정책을 이 lane에서 구현·검증한다. 계약은 APP-606 SERVER, 표시는 APP-607 WEB과 연계한다.
이 문서는 기술별 참고 설계이며 별도 이슈나 구현 브랜치가 아니다. 실험은 소속 lane 구현 브랜치에서 config·run ID로 구분한다.

갱신: 2026-09-14
상태: 1차 변경 제안. 비교 실험·구현·배포는 실행하지 않았다.
대상: heymoa-ai 중심. 진행 event를 공개 계약으로 내보내는 부분은 APP-606 SERVER·APP-607 WEB의 소비 경계 작업이다.

## 해결할 문제

요약과 도구가 존재한다고 필요한 근거를 회수하고 답하는 workflow가 완성된 것은 아니다.
요약에서 빠진 정보를 알아차리는 판단, 읽기 전략 선택, 재조회와 종료가 한 orchestrator의 암묵적 판단에 섞여 있다.
이번 안은 기존 클래스에 이름을 추가하는 수준을 넘어 책임과 상태를 다시 나누는 후보를 제시한다.
다만 하위 agent가 있다는 이유로 더 좋다고 판정하지 않고 동일 근거·예산으로 비교한다.
공통 데이터 고정·judge 검증·실험 기록은 [요구사항 검토](../research/requirements-review.md)를 따른다.

## 확인한 구현과 검증할 실패

코드 근거는 APP-595 작업 트리다. 읽을 당시 HEAD는 `ca3054b7`이며 실험에서는 미커밋 변경까지 별도 고정해야 한다.

| 확인한 구현 | 검증할 실패 사례 |
|---|---|
| 기본 맥락과 질문 낱말의 overlap이 부족하면 사전 검색 | 질문과 단어가 겹쳐도 담당자·기한·부정이 빠진 요약을 충분하다고 판단 |
| `project_knowledge_graph`가 승인 관계를 depth로 순회 | 그래프가 반환됐지만 답에 필요한 원문 근거를 읽지 않은 채 결론 생성 |
| 읽기는 orchestrator 직결, 하위 agent는 외부 도구 provider | 많은 검색 결과가 답 작성 맥락을 채우거나 검색 종료를 잘못 판단 |
| 하나의 chat rubric이 정답·근거·호출 횟수·승인 상태를 합산 | 정상 다단계 검색이나 승인 대기를 저품질로 취급 |

이는 코드에서 도출한 재현 후보이며 발생률을 측정한 결과는 아니다.
코드 근거: [corrective 구현](../../../../../../../../Projects/HeyMoa/heymoa-ai/.worktrees/app-595/src/heymoa/infrastructure/agent/chatbot/context/retrievers/corrective.py), [충분성 근사](../../../../../../../../Projects/HeyMoa/heymoa-ai/.worktrees/app-595/src/heymoa/application/services/context_sufficiency.py), [graph 도구](../../../../../../../../Projects/HeyMoa/heymoa-ai/.worktrees/app-595/src/heymoa/infrastructure/tools/knowledge_graph.py), [현재 profile](../../../../../../../../Projects/HeyMoa/heymoa-ai/.worktrees/app-595/src/heymoa/infrastructure/policies/profiles.yml), [현재 chat rubric](../../../../../../../../Projects/HeyMoa/heymoa-ai/.worktrees/app-595/benchmarks/grading/rubrics/chat-turn.yaml).
현재 `Corrective`는 의미 판정기가 아니므로 원논문 CRAG를 구현했다고 부르지 않는다.

## 변경 전후

| 책임 | 변경 전 | 변경 후보 |
|---|---|---|
| orchestrator | 맥락을 받고 답·직결 도구·provider 호출 선택 | 업무 목표와 필수 근거를 정하고 읽기 전략·응답·승인 경계 관리 |
| 기본 retriever | 요약·짧은 전사·승인 색인과 overlap 검색 | scope에 맞는 최소 맥락 및 아직 읽지 않은 범위 제공 |
| corrective | 낱말 overlap로 사전 검색 | 부족한 근거 유형을 판정하고 원문·목록·관계 조회로 연결 |
| 내부 read agent | 없음 | 질문을 근거 요구로 분해하고 허용된 읽기만 수행 |
| graph tool | 시작 항목에서 승인 관계 순회 | 검색 진입점 이후의 관계 확장 수단, 원문 증거와 함께 반환 |
| 답 작성 | 도구 텍스트를 읽고 자유 생성 | 확인된 근거와 미확인 범위를 구분해 답 작성 |

## Orchestrator의 역할과 상태

orchestrator는 권한 판정의 정본이나 관계 진실성의 판정자가 아니다.
업무 목표를 해석하고 필요한 근거를 요구하며, 완료·추가 조회·부분 답·승인 대기를 선택한다.
권한은 서버와 도구 경계에서, ID·버전·페이지 유효성은 코드에서 검사한다.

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

상태 후보는 `goal`, `required_evidence`, `scope`, `source_revisions`, `read_attempts`, `evidence`, `unresolved`, `budget`, `completion_state`다.
`required_evidence`는 정답을 미리 생성한 목록이 아니라 질문이 요구하는 주체·값·조건·시점·전체성 항목이다.
모델이 작성한 요구 목록 자체가 누락될 수 있으므로 오프라인 gold와 대조한다.

## 내부 read agent와 근거 반환

내부 read agent는 허용 범위 안에서 검색·상세 읽기·페이지 이동·관계 확장을 수행한다.
인터넷 조사 요청은 [외부 reader와 guardrail](agent-guardrails-web.md)로 분리한다. orchestrator는 내부·외부 목표를 나누고 독립 조회를 병렬 실행하며 출처 namespace를 유지해 통합한다.
혼합 요청의 충돌은 마지막 결과로 덮어쓰지 않고 해당 주장과 출처를 재검증한다.
외부 쓰기 도구와 승인 생성 권한은 주지 않는다. 답 작성자가 허용하지 않은 범위를 스스로 넓히지 않는다.
read agent를 거치지 않는 짧은 사실 조회도 유지하는 후보를 비교한다.

| 반환 필드 후보 | 의미와 검증 |
|---|---|
| `claims` | 원자 주장, 상태·조건·시점 분리. 의미 충실성은 judge 판정 |
| `evidence_refs` | 원문 ID·구간·revision. 존재와 읽기 허용 여부는 코드 검사 |
| `relations` | 방향·종류·끝점·근거, 동일 승인 버전 확인 |
| `coverage` | 어떤 근거 요구를 채웠는지, 미충족 요구는 무엇인지 |
| `partial`, `next_cursor` | 페이지 또는 렌더 상한으로 전체를 읽지 못했는지 |
| `failures`, `unresolved` | 없음·접근 거절·일시 실패·버전 변경을 구분 |

이는 내부 반환 계약 후보이며 public API를 미리 확정하는 것이 아니다.
자유 요약 한 문장을 통과시키지 않고 schema·크기·ID·revision 검사 후 답 작성 맥락에 넣는다.
참조가 있다는 사실은 내용이 맞다는 증거가 아니므로 claim과 원문의 의미 관계를 별도로 평가한다.

## 종료·실패·승인 규칙

- 필수 근거가 채워지고 모순이 해소됐으면 종료한다. LLM의 자신감만으로 충분하다고 처리하지 않는다.
- 같은 인자·같은 revision 조회의 무효 반복은 코드로 탐지한다. 다른 페이지나 새 revision은 중복과 구분한다.
- 단계·시간·토큰 예산이 끝나면 부분 답 또는 확인 필요 상태를 낸다. 완결 답으로 승격하지 않는다.
- 도구 오류와 빈 검색 결과를 구분한다. 재시도 가능한 오류에만 제한된 재시도를 적용한다.
- 승인 요청 뒤의 대기는 정상 종료 상태다. 승인 없이 실행하거나 거짓 완료를 말하는 것은 독립 실패다.
- 공개 event는 읽기 시작·완료·부분 결과·실패만 표시한다. 내부 사고 원문을 진행 표시로 사용하지 않는다.

## 비교 실험

| 비교군 | 바꾸는 것 |
|---|---|
| A | 현재 APP-595 corrective와 direct tools |
| B | 항상 고정 검색, 나머지 동일 |
| C | LLM 충분성 판정과 제한된 재검색, direct tools 유지 |
| D | C와 같은 도구·예산을 내부 read agent에 위임 |
| E | D에 질문별 직결/위임 routing 추가 |

retriever 결과 replay로 제어 구조를 먼저 비교한다. 다음에 실제 검색을 연결해 통합 측정한다.
단일 사실, 다중 회의 비교, 허용 경로가 여럿인 멀티홉, 전체 목록, 답 없음, 수정된 결정, 도구 실패를 층화한다.
요약만 제공, 요약과 원문 참조 제공, 원문 gold 제공을 나눠 손실 감지·복구·생성 오류를 분리한다.
최종 맥락 예산·질문·원문 revision·모델·judge를 고정하고 실행 순서는 교차 배치한다.

## 지표와 완료 조건

| 대상 | 측정 |
|---|---|
| 결과 | 업무 성공률, 사실 정확성, 필수 정보 완결성 |
| 검색 복구 | 누락된 gold 근거의 실제 회수율과 회수 후 답 반영률 |
| 멀티홉 | 허용 근거 경로 중 하나를 완전히 회수한 비율, 각 연결의 근거 충실성 |
| 제어 | 불필요 호출, 필요한 호출 누락, 충분성 false-positive, 조기 종료 |
| 근거 손실 | read agent 전후 원자 사실 보존, 조건·부정·시점 왜곡 |
| 운영 | 전체 p50/p95 지연, 호출·토큰·비용, 반복 실행 안정성 |

권한 위반·승인 없는 실행·거짓 완료는 평균 점수로 상쇄하지 않는 개별 gate로 둔다.
품질·지연·비용의 수치 문턱은 baseline과 사람 판정 calibration 이후 확정한다. 현재 숫자는 미확인이다.
완료는 새 구조 구현 자체가 아니라 실패 유형별 개선과 통합 품질 비열등성이 검증된 상태다.
채택하지 않은 구조도 비용·실패와 함께 기록한다. 실험만으로 효과가 확인되지 않으면 기존 직결 구조를 유지할 수 있다.

## 의존성·병렬 작업·되돌리기

공통 evidence ID·revision·rubric schema를 먼저 고정한다. scope 정책은 [scope와 evidence](agent-scope-evidence.md)에 둔다.
그 뒤 retrieval 팀은 고정 query–evidence 쌍, 제어 팀은 tool replay, judge 팀은 판정 fixture로 병렬 작업한다.
공용 orchestrator 파일을 동시에 수정하지 않는다. 도구 반환 adapter와 replay fixture를 경계로 나눈다.
최종 선정 후보만 합쳐 통합 workflow를 비교하고 public event 변경은 별도 소비자 검증을 거친다.
전환은 profile/실험 설정으로 분리하고 기존 direct 경로로 복귀할 수 있게 한다.
이미 승인된 기록과 원문은 재설계 실험이 덮어쓰지 않는다.

## 근거와 적용 한계

- [CRAG 원논문](https://arxiv.org/abs/2401.15884): 검색 평가와 교정의 근거다. 웹 검색을 사내 기억 검색에 그대로 적용하거나 성능 수치를 이식하지 않는다.
- [GraphRAG 원논문](https://arxiv.org/abs/2404.16130): 전역 query-focused summarization의 근거다. 승인 graph traversal의 보편적 우위를 보장하지 않는다.
- [Anthropic context engineering](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents): 기본 맥락·필요 시 탐색·격리의 운영 사례다. 회의 도메인의 통제 실험 결과는 아니다.
- [MemGPT](https://arxiv.org/abs/2310.08560): 제한된 active context와 외부 기억 읽기를 결합하는 참고다. HeyMoa 손실 복구율은 별도로 측정한다.
