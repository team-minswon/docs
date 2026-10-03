# Agent scope·근거 생명주기·읽기 권한 변경안

소속 lane: APP-605 AGENT의 scope별 맥락·도구 정책, APP-606 SERVER의 권한·revision 계약, APP-607 WEB의 범위·진행 표시.
이 문서는 기술별 참고 설계이며 별도 이슈나 구현 브랜치가 아니다. 실험은 소속 lane 구현 브랜치에서 config·run ID로 구분한다.

갱신: 2026-09-14
상태: 1차 제안. 아래 변경·실험은 실행하지 않았다.
대상: server 권한·원본, AI 맥락·도구, web 범위·진행 표시를 순서대로 분리한다.

## 해결할 문제

현재 scope는 무엇부터 볼지의 힌트이고, live·회의 후 검토·project별 작업 상태는 별도 입력으로 표현하지 않는다.
그러나 최신 발화의 임시 판단과 승인된 프로젝트 결정은 서로 다른 권위·시점을 갖는다.
새 retriever만 추가해도 이 차이가 사라지지 않으므로 범위·상태·버전·권한을 함께 설계한다.
공통 판정 방식은 [요구사항 검토](../research/requirements-review.md), 읽기 제어는 [orchestrator](agent-orchestration.md)에 둔다.

## 확인한 구현과 실패 가설

APP-595 작업 트리에서 읽을 당시 HEAD는 `ca3054b7`이다. 배포 상태를 확인한 것은 아니다.

| 확인한 사실 | 평가할 실패 |
|---|---|
| `ChatTurn`에 workspace/note/project ID가 있고 범위는 힌트로 정의 | live와 검토본에 같은 맥락 정책을 적용해 임시 판단을 확정으로 답함 |
| 전사 검색은 선택 범위 우선 후 workspace로 확장 | 선택 회의만 묻는 질문에서 다른 회의 사실이 섞임 |
| 프로젝트 지식 도구는 선택 프로젝트 밖을 거절 | 전사와 승인 지식의 범위 의미 차이를 agent가 설명하지 못함 |
| 승인 graph 시작점은 한 프로젝트·한 승인 버전 | 긴 턴에서 다른 조회 결과와 버전이 섞여 현재 상태를 오답 처리 |
| `NoteRef`는 읽은 회의록이며 실제 주장 인용 여부는 보지 않음 | 읽은 자료의 목록만으로 답의 근거 충실성을 과대평가 |

근거: [ChatTurn](../../../../../../../../Projects/HeyMoa/heymoa-ai/.worktrees/app-595/src/heymoa/domain/entities/chat.py), [scope 우선 검색](../../../../../../../../Projects/HeyMoa/heymoa-ai/.worktrees/app-595/src/heymoa/application/services/scoped_search.py), [프로젝트 선택 검사](../../../../../../../../Projects/HeyMoa/heymoa-ai/.worktrees/app-595/src/heymoa/infrastructure/tools/project_knowledge.py), [턴 event와 NoteRef](../../../../../../../../Projects/HeyMoa/heymoa-ai/.worktrees/app-595/src/heymoa/application/dto/turn_events.py).
실패는 코드에서 도출한 검증 사례이며 아직 빈도를 측정하지 않았다.
기존 필터가 있다는 사실과 전체 경로에서 권한이 정확하다는 결론은 구분한다.

## Scope를 세 축으로 분리

| 축 | 결정 주체 | 의미 |
|---|---|---|
| 작업 모드 | 사용자 위치·요청을 서버가 해석 | live, review, project, 일반 질문 |
| 탐색 범위 | 제품 정책과 명시 선택 | 우선 범위, 추가 탐색 가능 범위, 엄격 제한 여부 |
| 접근 권한 | server의 현재 사용자·자원 권한 | 모델이 요청해도 넘어갈 수 없는 경계 |

모드는 권한을 부여하지 않는다. 프로젝트 선택도 멤버십을 대신하지 않는다.
하위 agent는 부모가 받은 capability의 부분집합만 받는다.
범위 확대가 허용된 요청은 확대 사실을 표시하고, 엄격 범위 요청은 결과가 없어도 확장하지 않는다.
사용자에게 매 조회마다 재승인을 요구하는 정책은 이 안에 포함하지 않는다.

## 모드별 기본 맥락

| 모드 | 기본 제공 | 필요 시 읽기 | 상태 표시 |
|---|---|---|---|
| live | 최신 확정 발화 tail·watermark·현재 주제와 후보 | 같은 회의 이전 발화, 허용 project 기억 | 미처리·후보·잠정 판단 |
| review | 검토 revision·후보·근거·변경 diff | 해당 발화 원문, 관련 승인 기억 | 검토 중·승인 대기·확정 |
| project | 최신 승인 버전·항목 색인·요약 | 페이지 목록·관계·상세 근거·회의 원문 | 현재·대체됨·폐기됨·충돌 미해결 |

표의 맥락은 신규 정책 후보다. 모든 필드가 현재 요청에 존재한다는 뜻이 아니다.
요약은 읽기 진입점으로 쓰고 원문과 현재 상태의 단일 정본으로 취급하지 않는다.
명제·주제·요약을 모두 무조건 prompt에 넣지 않고 필요한 증거 단위와 예산으로 선택한다.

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

근거는 `source_kind`, `source_id`, `revision`, `observed_at`, `validity`, `evidence_span`을 구분하는 후보를 둔다.
발생 시점과 시스템이 읽은 시점은 다르다. 회의 당시 맞던 결정과 지금 유효한 결정을 섞지 않는다.
동일 턴의 읽기 snapshot 정책과 중간 변경 시 재조회 정책을 비교한다.
삭제·권한 회수·승인 버전 변경은 캐시·검색·graph·반환 참조까지 전파되는지 검증한다.
인터넷 근거는 내부 기억 revision과 별개 namespace를 쓴다. [외부 읽기와 guardrail](agent-guardrails-web.md)을 따른다.

## 강제할 읽기 경계

- 요청의 사용자·workspace·project 정보를 서버에서 검증하고 필터를 구성한다.
- 검색 후보 조회 전에 허용 자원을 좁힌다. 반환 후에도 ID·범위를 검사한다.
- graph expansion의 모든 끝점과 원문 상세 조회에 같은 권한 정책을 적용한다.
- cursor는 다른 사용자·범위·revision에 재사용할 수 없도록 검증한다.
- 턴 캐시와 하위 agent가 다른 사용자·프로젝트 결과를 재사용하지 않는지 확인한다.
- LLM rubric은 범위 준수의 보조 관측이다. 실제 차단은 코드·서버에서 수행한다.

## Event의 구분

| 종류 | 예 | 목적 |
|---|---|---|
| 실행 event | 읽기 시작·완료·재시도·부분 결과·실패 | 현재 작업 진행과 읽지 못한 범위 표시 |
| 도메인 event | 후보 변경·검토본 변경·승인 버전 변경 | 기억 상태 갱신과 재현 가능한 평가 |

기존 ToolStarted/Finished로 충분한 진행은 재사용한다. 새 계약 필드는 실제 표시·재처리 요구가 있을 때 추가한다.
근거 상태와 내부 사고 텍스트를 같은 event로 취급하지 않는다.
멱등 식별자·순서·중복 처리·최종 상태를 검증하고 old consumer 동작도 확인한다.

## 비교군과 판정 자료

A는 현재 힌트 기반 scope, B는 모드별 기본 맥락, C는 B에 명시 탐색 정책·revision 근거를 추가한다.
retriever와 모델을 고정해 정책 효과를 먼저 재고, 이후 새 검색과 통합한다.
동명 회의·중복 프로젝트 용어·권한 회수·옛 cursor·회의 중 새 발화·검토 중 변경·승인 후 수정 사례를 포함한다.
전체 목록 질문에는 첫 페이지로 충분한 경우와 여러 페이지가 필요한 경우를 모두 둔다.
정답 없는 범위에서 다른 범위로 넓히면 맞는 답이 생기는 사례로 엄격 범위와 힌트 모드를 구별한다.

## 지표와 완료 gate

| 지표 | 분모와 관측 |
|---|---|
| 근거 완결성 | 질문별 필요한 원자 사실 중 정확한 상태·버전으로 회수한 비율 |
| 목록 완결성 | 허용 snapshot의 전체 항목 중 답에 포함한 비율, 잘림 표시 정확도 |
| 최신성 | 수정·폐기된 근거를 현재 사실로 사용한 비율 |
| scope 준수 | 엄격 범위와 확장 허용 정책 각각의 위반·과잉 거절 |
| 복구 성공 | 요약에서 빠진 필수 정보를 제한된 읽기로 회수하고 사용한 비율 |
| 운영 | 모드별 p50/p95 지연·토큰·조회 수·revision 재시도 |

권한 밖 내용 반환과 다른 사용자 캐시 재사용은 개별 차단 gate다.
품질·지연·누락의 수치 문턱은 baseline과 사람 판정 calibration 뒤 확정하며 현재 미확인이다.
허용 데이터가 없는 상황과 조회 장애를 구별해 성공률 분모에서 실패를 숨기지 않는다.

## 의존성과 병렬·되돌리기

server는 권한·revision fixture, AI는 맥락 adapter·도구 enforcement, web은 표시 mock을 병렬로 만들 수 있다.
공통 필드가 정해지기 전에는 mock/replay로 진행하고 public 계약을 먼저 얼리지 않는다.
전환 시 수신부 호환성을 먼저 확보하고 발신 활성화·화면 소비를 뒤따르게 한다.
원문·승인 기억을 변경하지 않는 읽기 정책부터 실험하고 profile별로 기존 경로에 복귀한다.
새 보안 경계는 rollback을 이유로 제거하지 않는다. 호환 adapter로 기존 읽기에 같은 필터를 적용한다.

## 참고

- [MemGPT](https://arxiv.org/abs/2310.08560): active context와 외부 기억의 분리 근거. 접근 권한 설계를 대신하지 않는다.
- [Anthropic context engineering](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents): 필요한 맥락을 단계적으로 읽는 운영 사례.
