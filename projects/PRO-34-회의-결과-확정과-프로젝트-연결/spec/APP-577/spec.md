# 회의 명제 클러스터와 명제 기반 요약 영역

> 회의 뒤 명제 분석에 SUMMARY 영역이 생긴다. 코드가 명제와 관계 제안을 주제 클러스터로 묶고, 모델은 클러스터마다 명제 참조가 붙은 짧은 서술만 쓴다. 화면은 이 구조를 그래프로 그리고 요약을 그 위에 주석으로 얹을 수 있다.

- 이슈: [APP-577](https://linear.app/minswon/issue/APP-577)
- 프로젝트: [PRO-34 회의 결과 확정과 프로젝트 연결](../../prd.md)
- 영향받는 서비스: heymoa-ai. heymoa-server·heymoa-web 은 이 영역을 저장·표시하는 후속 이슈에서
- 계약 변경: `contracts/specs/openapi3-ai.yml` 의 `POST /internal/v1/meeting-analyses` 요청 영역 enum 과 callback `MeetingRegionBody` 에 SUMMARY 영역(clusters·headline·lead·paragraphs) 추가 (heymoa-ai 소유, 수기 기록)
- 근거 계약·ADR: `contracts/specs/openapi3-ai.yml` (영역 요청·부분 보관·재생성·재전달 규칙, APP-463) · [APP-579](https://linear.app/minswon/issue/APP-579) (관계 생성의 스키마·선별 수정, 이 spec 의 전제) · `contracts/specs/openapi3-server.yml` (구형 `/internal/v1/analyses` 결과를 web·챗봇이 읽는 경계, 이번에 바꾸지 않음) · [ADR-0001](../../../../adr/0001-tsid-external-id.md) (명제·발화 식별자) · [ADR-0008](../../../../adr/0008-analysis-results-table-is-idempotency-cache.md) (분석 결과 보관이 멱등 캐시)
- 읽은 문서: docs `origin/main @ a85a469`, `docs/pro-34/specs @ a27ddc0` (APP-461 spec 「그래프 정제와 프로젝트 간 연결」·「Agentic RAG의 그래프 읽기」, APP-463 spec 의 APP-579 구현 결과 문단)

## 문제

회의 뒤 명제 분석(`POST /internal/v1/meeting-analyses`)은 RELATIONS(회의 안 연결 제안)와 EVALUATION(회의 평가) 두 영역만 낸다. heymoa-ai `application/dto/meeting_analysis/result.py` 의 `AnalysisRegion` 이 그 둘이다. 요약은 없다.

회의 요약은 전사 전체를 받는 구형 `POST /internal/v1/analyses` 만 낸다. 그 경로는 요약 하나가 필요해도 overview·action_items·decisions 세 섹션을 각각 전사 전체로 병렬 호출한다(`infrastructure/policies/sections.yml`). PRO-34 뒤로 할 일·결정은 실시간 lane 의 명제와 승인에서 나오므로 뒤의 두 섹션은 같은 것을 전사에서 한 번 더 뽑는다. 서버 코드로 확인한 사실: 구형 결과는 챗봇 노트 컨텍스트(`GetInternalNoteContextService`)와 web 화면(`GetLatestAnalysisService` → `AnalysisController`) 둘이 읽고, `EndMeetingService` 는 회의 종료마다 조건 없이 분석 잡을 만들어 "명제 경로를 켠 회의" 를 가릴 스위치가 없다.

명제는 이미 노드·엣지다. 명제 7종(`domain/value_objects/proposal.py` `ProposalKind`)과 회의 관계 7종(`domain/value_objects/meeting_relation.py` `MeetingRelationKind`, 종류마다 허용되는 출발·도착 종류가 정의에 있다)이 RELATIONS 결과에 참조로 들어 있다. 그러나 주제 단위로 묶이지 않아 화면이 그릴 클러스터도, 그것을 골격으로 한 요약도 없다. APP-461 spec 「그래프 정제와 프로젝트 간 연결」이 정제(클러스터·개념 표현)를 범위로 잡았고 APP-565 는 프로젝트 간 연결까지만 넣었다. 회의 요약·정리 영역은 같은 spec 이 "화면이 요구할 때 별도 이슈" 로 미뤄 둔 자리다.

실측 — 분석 eval 전사 6건(heymoa-ai `tests/evaluation/analysis/cases/`)을 실시간 lane 으로 흘려 명제를 만들고 RELATIONS 를 실제 게이트웨이 모델로 돌렸다(세션 scratchpad, APP-579 브랜치 `85994cfc` 코드). 첫 회차는 6건 전부 실패였다 — 출력 스키마의 enum 설명이 `$ref` 옆에 붙어 게이트웨이가 400 으로 거절했고, 우회하자 6건 중 4건이 관계 하나의 종류·방향 오류로 영역 전체를 잃었다. 이것을 고친 것이 [APP-579](https://linear.app/minswon/issue/APP-579)(pro-34 `14748935`)다. 관계 출력은 종류별 칸이고 명제 라벨은 종류별(`D1`·`T1`·`I1`·`Q1`·`S1`·`N1`·`A1`), 어댑터는 라벨 초안만 옮기고 application 이 관계 하나 단위로 선별한 뒤 그래프 층이 정렬·차수 상한을 건다. 고친 뒤 회차(모델 출력은 회차마다 다르다):

| 회의 | 명제 | 안건 | 관계(선별 뒤) | 안건 뿌리 클러스터 | 뿌리 없는 클러스터 | 미분류 |
|---|---|---|---|---|---|---|
| anonymous-incident-triage | 6 | 0 | 0 | — | — | 6 |
| architecture-decision-no-actions | 7 | 1 | 6 | 7 | — | 0 |
| campaign-with-scattered-chitchat | 9 | 0 | 2 | — | 2·2 | 5 |
| long-commerce-release | 31 | 3 | 25 | 23·2 | 2 | 4 |
| mentioned-nonparticipants | 15 | 1 | 15 | 5 | 5·4 | 1 |
| pricing-decision-reversed | 5 | 0 | 3 | — | 4 | 1 |

명제 73개 중 미분류 17개(0.23). 안건이 선 회의는 클러스터가 안건 뿌리로 잡히고, 안건이 없거나(현황 보고만 있는 장애 triage) 관계 어휘가 닿지 않는 회의는 미분류가 대부분이다. 실시간 lane 의 AGENDA 가 "다음 회의 주제" 만이었던 것을 이 회의의 선언된 안건까지로 넓힌 것도 APP-579 다. 미분류 비율은 관계 제안 품질의 신호이지 요약의 실패가 아니다.

## 설계

### 흐름

```mermaid
flowchart LR
    IN["회의 입력<br/>명제 · 발화 · 관계 결과"] --> CL["클러스터 계산<br/>코드 · domain 규칙"]
    CL --> RENDER["클러스터별 번호표 렌더<br/>모든 명제가 어느 묶음엔가 있음"]
    RENDER --> LLM["서술 생성<br/>리드 · 단락 · 문장마다 참조"]
    LLM --> VAL["검증<br/>참조 필수 · 클러스터 밖 참조 거절 · 스키마 상한"]
    VAL --> OUT["SUMMARY 결과<br/>clusters + headline + lead + paragraphs"]
    OUT --> CB["callback · 보관 · 재전달<br/>기존 영역 규칙 그대로"]
```

### 영역과 의존

SUMMARY 는 `AnalysisRegion` 의 셋째 값이다. RELATIONS 결과를 입력으로 쓰므로 생성 순서는 RELATIONS → SUMMARY 이고, RELATIONS 가 실패하면 SUMMARY 는 그 사유를 실어 실패로 종결한다. 생성하지 않은 영역을 성공 빈 결과로 채우지 않는 APP-463 의 규칙 그대로다. EVALUATION 은 지금처럼 RELATIONS 없이도 돈다. SUMMARY 는 같은 요청에 RELATIONS 가 있어야 하고 보존 참조(`retainedResults`)로 대신할 수 없다 — 보존은 버전만 가리키고 본문을 다시 읽지 않는 것이 APP-463 의 규칙이라, SUMMARY 만 요청하면 접수에서 거절한다. 요청·부분 보관·재생성·재전달은 기존 `MeetingRun` 규칙과 `infrastructure/persistence/meeting_archive.py` 를 그대로 타며, 기존 두 영역의 결과와 보관 본문은 바이트 단위로 같아야 한다.

### 클러스터 계산

모델을 쓰지 않는다. 입력은 APP-579 의 그래프 층(`application/services/meeting_relation_graph.py`)이 낸 정렬·상한 적용 뒤의 관계와 그 표시(이슈↔결정 왕복, 소속 없는 안건)다. 규칙은 프레임워크 없이 참인 문장이라 domain 의 값 객체에 붙고, 순서(관계 결과를 받아 클러스터를 만들고 요약 입력을 조립)는 application 서비스(`application/services/meeting_generation.py` 옆)가 갖는다.

| 단계 | 규칙 |
|---|---|
| 노드 | 철회(RETRACTED)로 닫힌 명제는 뺀다. 해결(RESOLVED)된 질문은 남긴다 — 평가가 "해결된 질문의 의미를 유지" 하는 것과 같은 선 |
| 뿌리 | 안건(AGENDA) 명제 하나가 클러스터 하나의 뿌리다. BELONGS_TO 로 안건에 붙은 명제가 1차 구성원 |
| 연결 | BELONGS_TO 를 뺀 나머지 관계와 원장의 `resolves` 링크(질문 → 그것을 해결한 명제, 실시간 lane 이 표시)를 방향 무시하고 이어 붙인다(union-find). 안건에 직접 안 붙은 할 일도 그 결정이 안건에 붙어 있으면 같은 클러스터 |
| 뿌리 없는 성분 | 어느 안건에도 닿지 않는 연결 성분은 뿌리 없는 클러스터. 코드는 이름을 붙이지 않는다 |
| 클러스터 순서 신호 | 명제 수, 결정·할 일 수, 미결 수, 뿌리 안건의 발화 순을 코드가 세어 리드에 준다. 어느 클러스터가 중심인지 모델이 고르지 않는다 |
| 관계 없는 명제 | 관계가 하나도 없는 명제(소속 없는 안건 포함)는 마지막 묶음 하나로 모은다. 뿌리도 관계도 없는 클러스터라 골격이 비고 모델은 종류 순으로 나열만 한다. 요약이 명제를 빠뜨리지 않기 위한 자리이고, 관계 제안의 빈틈은 이 묶음의 크기로 보인다. 실측(안건 없는 회의 둘)에서 명제의 60% 가 여기 왔다 — 클러스터 밖에 두면 요약이 그만큼을 말하지 못한다 |
| 판정 | UNCERTAIN 판정 관계도 연결에 쓰되, 그 관계로만 들어온 구성원은 표시한다 |
| 다중 소속 | 한 명제가 두 안건에 BELONGS_TO 로 붙으면 발화 순 첫 안건의 클러스터에 두고 나머지는 `also` 로 남긴다 |
| 가운데 | 묶음마다 가운데 노드를 코드가 낸다 — 안건이 있으면 안건, 없으면 묶음 안에서 관계를 가장 많이 맺은 결정·이슈(동률이면 종류 순 → 발화 순), 관계 없는 묶음은 없음. 실측 여섯 회의에서 안건 없는 묶음의 가운데는 전부 결정 아니면 이슈였다. 묶음의 종류는 가운데의 kind 가 말한다 |
| 분할 | 상한(`summary_limits.max_cluster_members`)을 넘는 묶음은 모델이 같은 묶음에 단락 둘 이상을 써서 뜻으로 주제를 나눈다. 어느 명제가 어느 주제에 드는지는 모델이 따로 선언하지 않고 코드가 문장의 인용에서 도출한다(먼저 인용한 단락이 소속, 안건은 뿌리라 제외, 인용되지 않은 구성원은 관계 이웃 → 발화 순 이웃 곁). 선언이 둘이면 어긋난 쪽이 영역을 죽였다(실측: 같은 결정을 두 주제에). 나눈 단락마다 클러스터·단락을 만든다. 같은 안건이 하위 주제의 뿌리로 반복되고 그룹을 가로지르는 관계는 빠진다. 실측에서 안건 A1 아래 29 명제가 한 묶음이 되자 모델이 단락을 여럿으로 내 순번이 어긋났고, 관계 없는 묶음 9개도 한 단락이었다 — 둘 다 이 층이 덮는다. 강의형처럼 관찰이 이어지는 회의도 여기서 주제로 엮인다 |
| 안건 후보 | 묶음(가운데 + 주제 + 구성원)을 안건 후보로 쓰자는 것은 **설계 의도이지 실측된 것이 아니다.** 실측된 것은 "안건이 있으면 명제가 전부 그 아래 붙는다" 까지이고, 모델이 지은 주제가 안건 구실을 하는지는 사람의 승인율로만 알 수 있다. 안건 명제로 올리는 것은 원장 쓰기라 서버의 승인 흐름이고, 회의가 쌓인 뒤 반복되는 커뮤니티를 다음 회의 안건 후보로 올리는 것은 회의 간 맥락 이슈다 |
| 정렬 | 클러스터는 뿌리 안건의 첫 인용 발화 순, 안 명제는 종류 순(결정 → 할 일 → 이슈 → 질문 → 현황 → 인사이트) 뒤 발화 순. 같은 입력이면 같은 출력 |

클러스터는 명제·관계 참조만으로 구성한다. 새 노드·엣지를 만들지 않고, 승인 항목 식별자를 대체하지 않으며, 배치는 없다. APP-461 spec 의 "마인드맵의 배치를 새로운 관계 근거로 사용하지 않는다" 가 그대로 적용된다.

### SUMMARY 결과

```
clusters[]     ordinal · agenda(참조 | 없음) · center(참조 | 없음) · members[(참조, 종류, 판정 표시)] · relations[참조] · also[참조] · signals   ← 큰 묶음은 주제로 나뉘어 여럿이 되고, 관계 없는 명제 묶음은 agenda 없음 · relations 빈 목록
headline       text · clusters[ordinal]                                ← 모델. timeline 용 한 줄
lead           sentences[{ text, clusters[ordinal] }]                   ← 모델
paragraphs[]   ordinal · topic · slots · sentences[] · open[참조]
  slots        decisions[{ 참조, insights[참조] }] · actions[{ 참조, progress[참조] }] · issues[{ 참조, background[참조], resolved_by[참조] }] · observations[참조]   ← 코드
  sentences[]  { text, proposals[참조], relations[참조] }                ← 모델
```

- `clusters`·`slots`·`open` 은 코드가 채운다. `slots` 는 단락의 골격이다 — 결정 밑에 SUPPORTS_DECISION 으로 붙은 인사이트, 할 일 밑에 REPORTS_PROGRESS 로 붙은 현황, 이슈 옆에 BACKGROUND·RESOLVES, 어느 관계에도 안 붙은 인사이트·현황은 `observations`. 인사이트와 현황이 요약에서 사라지지 않는 자리다. `open` 은 결론 없이 남은 질문·이슈의 참조이고 서술이 아니다.
- `headline` 은 timeline 에 서는 한 줄이다. 길이 상한은 스키마, 클러스터 참조 하나 이상. 리드의 첫 문장을 잘라 쓰지 않는다 — 자리와 문체가 다르고 참조가 끊긴다.
- `topic` 은 뿌리 안건이 있으면 코드가 안건 본문을 넣고, 뿌리가 없거나 나눈 묶음이면 모델이 한 줄을 쓴다.
- `lead` 는 회의 전체 한두 문장이고 문장마다 어느 클러스터를 말하는지 번호가 붙는다. 구형 overview 가 서던 자리를 대신할 후보다.
- `paragraphs` 는 클러스터마다 하나이고 `ordinal` 로 짝이 맞는다. 문장마다 명제 참조가 하나 이상 붙고 관계 참조는 있을 때만 붙는다.
- 관계 참조는 (출발 참조, 도착 참조, 종류) 삼중항이다. 관계에는 식별자가 없고 APP-579 의 선별이 그 셋으로 중복을 합치므로 같은 실행의 RELATIONS 결과 안에서 유일하다. 모델에게는 클러스터 표 안의 번호(`R1`)로 보이고 코드가 삼중항으로 되돌린다.

이 구조는 그래프 그 자체다. 명제가 노드, 관계가 엣지, 클러스터가 묶음, 문장은 묶음과 노드에 달리는 주석이다. 화면은 좌표 없이 이 구조로 그린다. 요약 문장은 명제로 만들지 않는다(kind 를 붙이지 않는다) — 참조가 kind 를 이미 갖고, 요약이 승인되지 않은 사실로 원장에 섞이는 것을 막는다. 저장은 관계·평가와 같은 영역 결과 봉투이고 새 저장 자리를 만들지 않는다. 서버가 `headline` 만 노트 행에 비정규화할지는 서버 몫이다.

### 모델이 받는 것과 내는 것

모델은 클러스터마다 종류별 라벨(APP-579 의 `D1`·`T1`… 표와 같은 것)이 붙은 명제(본문·종류·상태)와 관계(종류·이유), 각 명제의 인용 발화, 코드가 채운 골격(`slots`)과 클러스터 순서 신호를 받는다. 모든 명제가 어느 묶음엔가 있어 모델에게 보인다. 회의 하나는 한 호출에 들어가므로 단락과 리드·헤드라인을 같은 호출에서 낸다. 단락을 다시 요약해 리드를 만드는 두 번째 층은 프로젝트 단위(회의가 쌓인 뒤)에서 필요하다. 전사 전체는 싣지 않는다. 입력 상한은 기존 `MeetingAnalysisPolicy.max_input_characters` 와 `require_input_budget` 이 본다.

모델은 문장마다 `text` 와 라벨 목록만 낸다. 라벨은 회의 전체 표(APP-579 의 종류별 표)의 것이고 검증이 클러스터 소속을 본다. 검증(`application/services/meeting_references.py` 의 `screen_relations`·`validate_evaluation` 옆에 같은 꼴로)은 라벨 없는 문장, 다른 클러스터의 라벨, 표에 없는 라벨을 거절한다. 문장 수와 길이는 출력 스키마가 막고 넘으면 기존 `MeetingCall` 의 재시도 뒤 실패다. 지시문에 숫자를 적지 않는다 — `sections.yml` 이 남긴 교훈("개수는 스키마가 막는다")과 같다.

호출 정책은 `MeetingAnalysisPolicy` 에 `summary: MeetingCall` 로 더하고 값은 `infrastructure/policies/meeting-analysis.yml` 이 갖는다. 상한 값은 목표가 아니라 한계선이고 eval 로 조정한다. 프롬프트는 `prompts.yml` 의 `meeting/summary` 이며 Langfuse 재등록 절차는 기존과 같다.

### 계약

`openapi3-ai.yml` 은 heymoa-ai 가 원본이므로 이 이슈가 먼저 고친다. 바뀌는 곳은 요청의 영역 enum 과 callback 의 영역 결과 본문(`MeetingRegionBody` 의 SUMMARY 변형) 두 곳이다. 서버는 SUMMARY 를 요청하기 전엔 결과를 받지 않으므로 배포 순서 제약이 없다. 구형 `/internal/v1/analyses` 와 그 결과를 읽는 서버·web 경계는 이번에 바꾸지 않는다.

### pair

APP-565 가 남긴 관계 확장 조회(`/internal/v1/projects/{projectId}/knowledge/relations`)와 채팅 접수 `requestedByUserId` 의 두 레포 왕복을 `tests/e2e/pair/` 에 더한다. 상한을 조이는 서버 프로파일은 `project-knowledge.traversal` 이다.

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| 구형 `/analyses` 요청에 섹션 선택 인자를 더해 overview 만 부르기 | 요약이 전사 기반으로 남아 명제·그래프와 이어지지 않는다. 세 병렬 호출은 줄지만 이 프로젝트가 만드는 지식 구조와 별개의 요약이 하나 더 생긴다 |
| 모델이 주제를 나누고 클러스터를 정하기 | 구조를 모델이 정하면 같은 입력에서 다른 출력이 나오고 화면이 믿을 구조가 없다. "크기와 구조는 코드, 뜻은 모델" 원칙에 어긋난다 |
| 종류만으로 묶기(결정끼리, 할 일끼리) | 형식 묶음이지 주제가 아니라 요약 골격이 안 된다 |
| Leiden 같은 커뮤니티 탐지를 회의 단위에 쓰기 | 회의 하나는 명제 수십 개라 과하다. 안건 뿌리 + 관계 성분이 같은 역할을 한다. 커뮤니티 탐지는 회의가 쌓인 프로젝트 단위에서 값을 낸다(범위 밖) |
| CLUSTERS 를 별도 영역으로 두기 | 요약이 클러스터 버전을 참조해야 하고 영역 둘의 요청·재생성 조합이 늘어 참조가 갈릴 수 있다. 골격과 서술은 한 결과 버전에 있어야 한다 |
| 클러스터를 APP-569 의 정제 제안으로 보내기 | 승인 검토 경로에 섞여 요약과 어긋난다. 클러스터는 승인 대상이 아니라 읽기·요약을 돕는 층이다 |
| 전사 전체를 요약 입력에 더하기 | 구형 overview 와 같은 비용이 들고 명제 밖 문장을 요약이 끌어들여 참조를 붙일 수 없다 |
| RELATIONS 실패 시 종류만으로 대체 클러스터를 만들어 요약은 내기 | 클러스터 규칙이 두 벌이 된다. 실패는 실패로 두고 재생성이 낫다 |

## 범위 밖

- 회의 진행을 보는 평가 축 확장(안건 소화·결론 도달·집중도·실행 연결). 클러스터 위에 서므로 이 이슈 뒤 별도 이슈. 수치는 코드가 세고 모델은 이유·제안만 쓴다는 방향까지 정했다.
- 프로젝트 단위 커뮤니티 탐지·계층 요약·global 읽기 도구. 회의가 쌓인 뒤의 일이고 별도 이슈.
- SUMMARY 결과의 서버 저장·조회, 챗봇 노트 컨텍스트 전환, 화면 표시. 서버·web 이슈. 번호는 사용자가 정한다.
- 구형 `/analyses` 를 끄거나 회의를 가려 부르는 것. 스위치가 없고 web·챗봇이 함께 갈아타야 한다. SUMMARY 가 쌓이고 web 이 읽을 준비가 된 뒤 한 번에 전환한다.
- 회의 유형별 틀. 입력(`application/dto/meeting_analysis/input.py` `MeetingInput`)에 유형이 없다. 단일 틀로 시작한다.
- 실시간 lane 의 안건(AGENDA) 생성은 이 이슈에서 **시작 선언만으로 좁혔다**(범위 안, Linear 이슈 상한으로 별도 이슈를 못 팠다). 안건은 명제가 아니라 틀이다 — 뜻은 모델이 고르고 위치는 코드가 거른다(회의 앞부분 밖의 AGENDA 는 버림). 실측에서 안건이 있던 회의 셋은 전부 시작 선언에서 나왔고 명제 100% 가 그 아래 붙었으며, 오분류(이슈·할 일 → 안건)는 회의 중간에서 났다. "다음 회의에서 X 를 논의한다" 는 그 회의에 대한 DECISION 이다. 근거와 되돌리는 조건은 heymoa-ai ADR `2026-09-10-agenda-is-user-set-topics-are-summary-output.md`.
- 새 관계 어휘. PRD 「현재와 목표」가 실제 회의 검증 전엔 넓히지 않기로 했다.

## 실패와 되돌리기

| 실패 | 감지 | 처리 |
|---|---|---|
| RELATIONS 실패 | 기존 영역 실패 코드 | SUMMARY 도 같은 사유로 실패 종결. 재생성은 새 요청 |
| 검증 거절(참조 없음·클러스터 밖 참조·상한 초과) | `validate_*` 와 출력 스키마 | `MeetingCall` 재시도 뒤 실패 종결. 부분 문장을 성공으로 싣지 않는다 |
| 관계 제안이 빈약해 관계 없는 묶음이 대부분 | 마지막 묶음(관계 빈 목록)의 구성원 비율과 명제당 관계 수. eval 이 둘 다 기록 | 실패가 아니라 신호다. 어휘가 질문을 안건 소속 밖으로는 못 잇고 인사이트가 결정에만 닿던 빈틈은 이 이슈에서 메웠다 — RESOLVES 가 질문도 받고(v2, 원장 `resolves` 와 같은 뜻), EXPLAINS(인사이트 → 이슈·질문)를 더했다. 인사이트끼리·결정끼리는 뜻이 느슨해 범람하므로 넣지 않았고, 상한은 도착 명제 하나당 2 다. cycle 은 어휘가 못 만들게 설계하지 않고 그래프 층이 순위 낮은 관계를 내린다 |
| 명제로 안 잡힌 맥락 | 감지 못 한다 | 실시간 lane 의 명제 회수율이 요약의 상한. 사용자가 이 위험을 받기로 했다 |
| 서버가 모르는 영역 값을 받음 | 서버가 SUMMARY 를 요청하기 전엔 나가지 않는다 | 계약 순서 제약 없음 |
| 멤버가 아닌 조회 주체(`requestedByUserId`)로 승인 지식을 읽음 | 서버가 404 `WORKSPACE_NOT_FOUND` 로 답한다(존재를 숨김). pair 에서 봤다 | 어댑터(`infrastructure/server/knowledge_request.py`)가 `ACCESS_DENIED` 로 옮겨 턴은 살고 목록 자리에 '읽지 못했다' 가 실린다. 그 전엔 `INVALID_RESPONSE`(계약 오류)로 보였다. 서버 계약 `openapi3-server.yml` 의 지식 조회 셋은 이 404 를 응답에 적지 않았다 — 서버 몫 |

되돌리기는 SUMMARY 요청을 안 보내는 것으로 끝난다. 기존 두 영역의 결과·보관 형식은 바뀌지 않으므로 데이터가 이미 바뀌어 못 돌리는 지점이 없다. Langfuse 에 `meeting/summary` 프롬프트를 올린 뒤 코드를 되돌리면 그 프롬프트는 읽히지 않는 이름으로 남을 뿐이다.

## 열린 질문

- [ ] SUMMARY 결과를 저장·조회하고(timeline 은 `headline`) 챗봇 노트 컨텍스트를 그쪽으로 돌리는 서버 이슈의 번호. 사용자가 정하면 서버 세션이 알린다. 서버가 확인한 사실 — 구형 `/analyses` 결과는 챗봇 컨텍스트와 web 화면 둘이 읽고, 회의 종료 서비스가 조건 없이 분석 잡을 만들어 회의를 가릴 스위치가 없다. 그래서 구형은 이번에 끄지 않는다.
- [x] 판정 셋의 재료 — APP-579 가 실시간 lane 출력을 굳힌 회의 셋을 `tests/fixtures/meeting_analysis/smoke/` 에 두었고 관계 생성 smoke(`tests/evaluation/meeting_analysis/`)가 그것으로 돈다. 요약 골든셋은 같은 셋에 위 6건을 더해 만들고, 여섯 회의를 실시간부터 다시 흘리는 실측은 마지막 확인으로만 쓴다(회차당 분 단위).
- [x] 문장 수·길이 상한의 첫 값 — `SummaryLimits`(heymoa-ai `application/policies/meeting_analysis.py`, 값은 `infrastructure/policies/meeting-analysis.yml` 의 `summary_limits`). 여섯 회의 smoke 가 상한에 걸린 출력을 내지 않아 첫 값을 그대로 두었다. `max_cluster_members` 는 나누는 문턱이지 결과 크기가 아니다 — 나눈 첫 그룹은 문턱을 넘을 수 있고 본문 길이는 단락 문장 수가 막는다.

## 성공 기준

- [x] 합성 fixture(안건 둘, 결정·할 일·이슈·질문·현황·인사이트 섞임, 안건에 직접 안 붙은 할 일 포함, 관계 없는 명제 포함)에서 클러스터가 명제·관계 참조만으로 구성되고, 안건에 직접 안 붙은 할 일이 결정을 통해 같은 클러스터에 들어가며, 관계 없는 명제는 마지막 묶음에 있고, 같은 입력에서 같은 출력이 나온다. — heymoa-ai `tests/unit/application/meeting_analysis/test_meeting_clusters.py`
- [x] 참조 없는 문장, 다른 클러스터의 참조, 표에 없는 라벨을 낸 모델 출력이 검증에서 거절되고 재시도 뒤 실패로 종결된다. `headline` 과 리드 문장은 클러스터 참조를 갖고 명제 본문을 새로 만들지 않는다. — `test_summary_screening.py`·`test_generation.py`(stage 로그가 validation 단계의 INVALID_OUTPUT 을 남김)
- [x] 결정에 붙은 인사이트와 할 일에 붙은 현황이 골격 `slots` 에 그 자리로 들어가고, 관계 없는 인사이트·현황은 `observations` 에 남아 요약에서 사라지지 않는다. — `test_meeting_clusters.py` 의 골격 케이스
- [x] RELATIONS 를 실패로 만든 실행에서 SUMMARY 가 같은 사유의 실패로 종결되고 EVALUATION 은 영향받지 않는다. — `test_generation.py`, 통합 `test_meeting_analysis_runs.py`(세 영역)
- [x] 기존 RELATIONS·EVALUATION 만 요청한 실행의 callback 본문과 보관 본문이 변경 전과 바이트 단위로 같다. — `test_meeting_archive.py` 의 digest 고정
- [x] `openapi3-ai.yml` 의 영역 enum·callback 본문이 구현과 같고, 접수 스키마가 SUMMARY 요청을 받는다. — `test_contract.py`(`DOCS_CONTRACT_REF=origin/docs/app-577/meeting-summary-region` 로 8건), 접수는 SUMMARY 단독 요청을 422
- [x] 판정 셋(회의 smoke 셋 + 위 실측 6건, 합쳐 6건 이상)에서 같은 회의의 구형 overview 와 쌍대 비교한 결과와 관계 없는 묶음의 비율이 기록된다. 비율의 기준선은 위 실측 0.23 이다. — `tests/evaluation/meeting_analysis/test_summary_smoke.py` 가 여섯 회의를 실제 모델로 돌려 `.cache/eval/meeting_summary_smoke.json` 에 남긴다. 마지막 회차: 14 passed, 4 skipped(나눌 묶음 없음), 관계 없는 묶음 비율 합산 0.17(98 명제), 안건 없는 회의는 0.36~0.57, 커머스 릴리스 30 명제 묶음이 16·9·5 로 나뉨
- [x] pair 에서 관계 확장 조회 왕복과 `requestedByUserId` 경로가 통과한다. — `tests/e2e/pair/test_knowledge_lane.py` 셋, 짝 전체 20 passed(`down -v` 뒤). 여기서 위 실패 표의 404 매핑을 발견했다

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-09-29, 250건 한도 정리).

### 거절 로그의 규칙 위치 — [APP-731](https://linear.app/minswon/issue/APP-731)

- 증상: `meeting_generation.py` 의 「회의 영역 출력 거절」 로그가 `exception_type=ValueError` 만 남겨, 2026-09-19 EVALUATION·09-27 SUMMARY 실패가 어느 규칙에 걸렸는지 알 수 없었다.
- 고친 방식: 거절 로그와 GENERATION_FAILED 로그에 `rule=` 을 싣는다. 값은 예외가 난 heymoa 코드의 안쪽 두 프레임(`모듈.함수:줄`)이라 공용 검사도 호출자까지 보인다. 스키마 거절(`ValidationError`)이면 `fields=필드위치:오류종류` 를 더하고, 입력 값은 빼며 `extra_forbidden` 의 키는 모델이 지어낸 것이라 `?` 로 가린다.
- 이슈와 달라진 것: 검증 메시지를 싣지 않았다. 우리 코드의 `raise ValueError` 는 모두 고정 문장이지만, 같은 `except ValueError` 로 들어오는 `ValidationError`·`date.fromisoformat`·`int` 같은 표준 라이브러리 예외는 거절한 모델 출력을 메시지에 담는다. 그래서 코드 위치를 규칙 식별자로 쓰고, 뜻을 알려면 그 배포의 줄 번호를 본다.
- heymoa-ai [PR #183](https://github.com/team-minswon/heymoa-ai/pull/183), dev `8d6473bb`. 2026-09-27 22:55 KST 운영 배포(`c6400f18`)에 함께 실렸다. 이 로그가 아래 APP-742 의 rule 분포 근거가 됐다.

### 관계 끝점 칸의 명제 라벨 통일 — [APP-732](https://linear.app/minswon/issue/APP-732)

- 증상: 「회의 관계 선별」 로그에서 버려진 관계 대부분이 「명제 번호가 모델 입력에 없습니다」였다. 09-21 32개 중 30개, 09-27 9개 중 9개(남은 관계 0).
- 원인: 입력 렌더와 선별의 번호표는 어긋나지 않았다. 렌더(`render_meeting` → `label_of`)와 되돌리기(`resolve_label`)가 같은 `proposal_tables(inputs)` 를 쓰고, 스모크 회의 여섯의 렌더 라벨을 전부 되돌리면 자기 명제로 돌아왔다(테스트로 추가). 버려진 번호는 모델이 잘못 낸 것이고, 한 종류만 받는 칸이 맨 정수를 받아서 다른 종류의 번호나 전역 번호도 모두 「표 밖 번호」로만 보였다. 운영 로그에 번호가 남지 않아 다른 종류 번호인지 전역 번호인지는 가리지 못했다.
- 고친 방식: 관계 끝점 칸이 모두 입력 라벨(`D1`)을 그대로 받고, 칸에 맞지 않는 종류는 기존 `kind.accepts` 가 버린다. 버리는 규칙은 완화하지 않았다. 표 밖 라벨의 사유는 `명제 D9 이 모델 입력에 없습니다(DECISION 2개)` 처럼 라벨과 표 크기를 남긴다. 프롬프트 `meeting/relations` 와 짝 검사용 가짜 모델도 바꿨다.
- heymoa-ai [PR #184](https://github.com/team-minswon/heymoa-ai/pull/184), dev `0f5247fd`. 2026-09-27 22:55 KST 운영 배포(`c6400f18`)에 함께 실렸다.
- 남은 것: 버림 비율이 실제로 줄었는지는 확인하지 않았다(과금 eval 미실행). 배포 뒤 「회의 관계 선별」 로그의 비율과 새 사유 문구로 봐야 한다.

### 요약 나누기 검증 실패의 합치기와 한 번 재생성 — [APP-742](https://linear.app/minswon/issue/APP-742)

- 증상: Loki 7일(2026-09-28 기준) 회의 뒤 분석 45건 중 12건에서 SUMMARY 만 `INVALID_OUTPUT`(validation)으로 실패했다. 같은 입력의 RELATIONS·EVALUATION 은 모두 성공했다. 11건이 시험 회의가 몰린 09-28 이다. 실시간 분석과는 무관하다 — 실패 12건 중 7건은 실시간 버림이 0이었고, 버림이 있던 21개 회의 중 16개는 요약이 성공했다.
- rule 분포: `meeting_summary_screening._within:144` 7, `screen_summary:46`(단락·클러스터 짝 불일치) 2, `_groups:109` 1, `summary.require_within:227`(클러스터 밖 인용) 1, 규칙 기록 전 1.
- 원인: 11건 중 8건이 구성원 8개(`max_cluster_members`) 초과 묶음을 단락 여럿으로 나누는 경로다. 소속은 처음 인용한 단락으로 정해지고, 뒤 단락 문장이 앞 단락 명제만 다시 인용하면 `ValueError` 로 요약 전체를 버렸다. `MeetingGeneration._attempt` 는 한 번만 시도해 그 회의의 요약이 빈 채로 남았다. 규칙은 09-10·09-14 뒤 바뀌지 않았고 긴 회의에서 드러났다.
- 고친 방식: 나눈 묶음의 검증(`_groups`·`_within`)이 깨지면 그 묶음만 단락 하나로 합친다. 모델 문장은 버리지 않고, 제목은 안건이 있으면 안건 본문, 없으면 나눈 주제를 「 · 」로 잇는다. 합친 뒤 클러스터 밖 인용은 그대로 거절한다. SUMMARY 가 validation 에서 거절되면 걸린 규칙 문장을 붙여 한 번 더 생성하되 `run_timeout_seconds` 안에서만 한다. 두 동작 모두 정책 값으로 켜고 끌 수 있어 벤치마크가 첫 시도 합격률을 따로 본다. 합친 단락은 6문장을 넘을 수 있으나 server 는 문장 수를 검사하지 않는다.
- heymoa-ai [PR #187](https://github.com/team-minswon/heymoa-ai/pull/187), dev `e1e804ab`. 2026-09-28 22:06 KST 운영 배포(deploy run 36425334471, `heymoa-ai:26` 2/2), 배포 뒤 10분 ai ERROR 0건. 같은 커밋에 영역 결과 카운터 `heymoa.meeting_analysis.region` 이 들어갔다.
- 판단: 모델 출력 실패는 확률적이라 건마다 ERROR 를 두지 않고 메트릭으로 본다. 제안 값은 영역별 성공률 SLI, 영역마다 30일 99% SLO, 1시간 실패율 10% 초과이면서 3건 이상이면 #alert 경보, rule 은 라벨이 아니라 로그에만 둔다. SLO·경보가 실제로 걸렸는지는 미확인이다.
- 남은 것: 배포 뒤 SUMMARY `INVALID_OUTPUT` 비율을 Loki 로 다시 재는 일. 이미 요약이 빈 회의는 다시 채우지 않는다.

---

## Linear 원문 보존 (2026-10-18)

갱신: 2026-10-18

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-577/회의-명제-클러스터와-명제-기반-요약-영역)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 배경

회의 뒤 명제 분석(`POST /internal/v1/meeting-analyses`)은 회의 안 연결 제안과 평가 두 영역을 내지만 요약이 없습니다. 요약은 전사 전체를 받는 구형 `/internal/v1/analyses` 만 내고, 그 경로는 요약 하나가 필요해도 요약·할 일·결정 세 섹션을 병렬로 돌립니다. 명제는 노드·엣지 구조로 이미 있지만 주제 단위로 묶이지 않아 화면이 그릴 수 있는 클러스터도, 그것을 골격으로 한 요약도 없습니다. 이 작업이 끝나면 회의 하나의 명제가 주제 클러스터로 묶여 화면이 그대로 그릴 수 있고, 클러스터를 골격으로 한 짧은 요약이 같은 실행에서 나옵니다.

## 하는 것

- [ ] 회의 명제와 관계 제안에서 주제 클러스터를 코드로 계산합니다(구조 계산에 모델을 쓰지 않습니다). 안건이 뿌리이고 나머지 관계로 이어 붙이며, 관계 없는 명제는 미분류로 따로 냅니다. 클러스터는 실제 명제·관계 참조로만 구성하고, 승인 항목 식별자를 대체하거나 배치를 새 관계의 근거로 쓰지 않습니다.
- [ ] `meeting-analyses` 에 SUMMARY 영역을 더합니다. 결과는 클러스터 구조 + 회의 리드 문장 + 클러스터마다 단락이고, 문장마다 명제·관계 참조가 붙습니다. 골격은 코드가 채우고 모델은 서술만 씁니다.
- [ ] 영역 요청·부분 보관·재생성·재전달의 기존 규칙을 그대로 탑니다. RELATIONS 결과를 입력으로 쓰므로 RELATIONS 실패면 SUMMARY 도 그 사유로 실패합니다. AI 소유 계약(`openapi3-ai.yml`)의 callback 에 새 영역을 반영합니다.
- [ ] 관계 확장 조회와 `requestedByUserId` 왕복을 지나는 pair 케이스를 더합니다(<issue id="36891ff2-c39a-41c0-b23c-15e9d0251262" href="https://linear.app/minswon/issue/APP-565/승인-지식-후속-다단계-읽기-graph-retriever와-프로젝트-간-연결정제-제안">APP-565</issue> 가 남긴 것).

## 안 하는 것

* 회의 진행을 보는 평가 축 확장(안건 소화·결론 도달·집중도·실행 연결). 클러스터 위에 서는 후속 이슈로 냅니다.
* 프로젝트 단위 커뮤니티 탐지·계층 요약과 global 읽기 도구. 회의 단위가 먼저이고 프로젝트 단위는 후속 이슈로 냅니다.
* SUMMARY 결과의 서버 저장과 조회 계약, 화면 표시. 서버·web 이슈가 맡습니다. <issue id="ec3fc0a1-e0dd-4748-be17-ea1edbd29ee3" href="https://linear.app/minswon/issue/APP-569/프로젝트-간-연결다음-프로젝트정제-제안의-저장과-조회-계약">APP-569</issue> 의 정제 제안 보관과는 별개입니다.
* 회의 유형별 틀. 입력에 유형이 없어 단일 틀로 시작합니다.
* 구형 `/analyses` 삭제. 명제 경로를 켠 회의에서 안 부르는 것은 서버 몫이고 되돌리기 경로로 남깁니다.

## 완료 기준

- [ ] 합성 fixture(안건 둘, 결정·할 일·이슈·질문·현황·인사이트 섞임, 안건에 직접 안 붙은 할 일 포함)에서 클러스터가 명제·관계 참조만으로 구성되고 미분류가 따로 표시되며, 같은 입력에서 같은 출력이 나옵니다.
- [ ] 요약의 모든 문장이 그 클러스터 안의 명제 참조를 갖고, 참조 없는 문장과 다른 클러스터의 참조는 검증에서 거절됩니다.
- [ ] 문장 수·길이 상한은 출력 스키마가 막고 값은 `meeting-analysis.yml` 정책에 있습니다.
- [ ] 기존 RELATIONS·EVALUATION 의 결과와 보관 형식이 바이트 단위로 같습니다.
- [ ] 실시간 eval 의 명제 출력으로 만든 골든셋에서 같은 회의의 구형 overview 와 쌍대 비교한 결과와 미분류 비율이 기록됩니다.
- [ ] pair 에서 관계 확장 조회 왕복이 통과합니다.

## 위험과 열린 질문

* 명제로 잡히지 않은 맥락은 클러스터에도 요약에도 없습니다. 실시간 lane 의 명제 회수율이 요약의 상한입니다.
* 관계 제안 품질이 클러스터를 좌우합니다. 미분류 비율을 신호로 eval 에 남깁니다.
* 명제 경로를 켠 회의에서 구형 `/analyses` 를 안 부를지, 그때 챗봇 노트 컨텍스트(overview·actionItems·decisions)를 무엇으로 갈아탈지는 서버와 정합니다.
* 우선순위는 판단 근거가 없어 Medium 으로 둡니다.

---

* 선행: 없음 (AI 생성은 서버 없이 시작. 저장 계약은 서버 후속 이슈와 맞춥니다)
* 후속: 평가 축 확장 이슈(미발행), 프로젝트 단위 커뮤니티 이슈(미발행)
* PRD: docs `projects/PRO-34-회의-결과-확정과-프로젝트-연결/prd.md`
* 근거: docs <issue id="995b79c1-f069-47e6-8bd2-d297ca8a5b16" href="https://linear.app/minswon/issue/APP-461/프로젝트-명제-연결개념-요약과-agent-맥락-조회">APP-461</issue> spec 「그래프 정제와 프로젝트 간 연결」·「Agentic RAG의 그래프 읽기」, <issue id="9c1a5404-13fa-4b0e-a28e-c60ae69d5ab1" href="https://linear.app/minswon/issue/APP-463/명제-기반-회의-맥락-보강-회의-안-연결-제안회의-평가">APP-463</issue> 의 `meeting-analyses` 영역 규칙
```

### Linear 댓글 원문

#### 댓글 9657ed5c-655f-484d-975e-2a446c59f429

```json
{
  "id": "9657ed5c-655f-484d-975e-2a446c59f429",
  "attachments": [],
  "createdAt": "2026-09-10T04:48:30.128Z",
  "updatedAt": "2026-09-10T04:48:30.077Z",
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
⑤ 완료

반영: heymoa-ai `pro-34/meeting-results-project-links` @ `bc79ea93` · docs `docs/pro-34/specs` @ `6dc4eeb`

**된 것**
- 회의 명제와 관계에서 주제 클러스터를 코드로 계산합니다(안건 뿌리 + BELONGS_TO 를 뺀 union-find, 관계 없는 명제는 마지막 묶음, 다중 소속은 `also`). `test_meeting_clusters.py` 가 같은 입력·같은 출력과 골격 칸 배치를 봅니다.
- `meeting-analyses` 의 SUMMARY 영역이 클러스터 구조 + 헤드라인 + 리드 + 클러스터별 단락을 냅니다. 문장마다 명제·관계 참조가 붙고, 참조 없는 문장·다른 클러스터의 라벨·표에 없는 라벨은 `screen_summary` 가 거절해 영역이 INVALID_OUTPUT 으로 끝납니다.
- RELATIONS → SUMMARY 순서를 타고 RELATIONS 실패면 SUMMARY 도 같은 사유로 실패합니다. EVALUATION 은 영향받지 않습니다. 기존 두 영역의 보관 본문은 digest 고정 테스트가 바이트로 지킵니다.
- 계약 미러(`openapi3-ai.yml`)에 영역 enum·`maxItems` 3·`MeetingSummaryBody` 와 하위 스키마를 더했습니다. `tests/contracts.py` 가 대조 ref 를 `DOCS_CONTRACT_REF` 로 받게 바꿨습니다 — 미러가 main 보다 먼저 PRO 에 들어가는 흐름이라 필요했습니다.
- APP-565 가 남긴 관계 확장 조회 왕복과 `requestedByUserId` 경로를 짝 검사로 덮었습니다(`tests/e2e/pair/test_knowledge_lane.py`).
- 검증: 검사 넷 3355 passed(`DOCS_CONTRACT_REF=origin/docs/pro-34/specs`), 짝 검사 20 passed, 요약 smoke eval 여섯 회의 14 passed·4 skipped(나눌 묶음 없음)·관계 없는 묶음 비율 0.17.

**안 된 것**
- SUMMARY 결과의 서버 저장·조회와 timeline `headline` 표시, 챗봇 노트 컨텍스트 전환은 서버 몫입니다. 이슈 번호가 아직 열려 있습니다.
- 구형 `/analyses` 는 끄지 않았습니다. web·챗봇이 함께 갈아타야 하고 회의를 가릴 스위치가 없습니다.
- Langfuse 에 `meeting/summary` 프롬프트 등록은 PRO-34 → `dev` 때 관계·평가·실시간 프롬프트와 함께 한 번에 합니다.
- 회의 진행 평가 축 확장과 프로젝트 단위 커뮤니티 탐지는 후속 이슈(미발행)입니다.

**설계와 달라진 것**
- **실시간 lane 의 AGENDA 를 시작 선언으로 좁혔습니다.** 첫 회차는 AGENDA 를 통째로 뺐는데, 실측에서 안건이 있던 회의 셋의 안건이 전부 실시간의 시작 선언이었고 명제 100% 가 그 아래 붙었습니다. 되살리되 `LiveContextPolicy.agenda_window_utterances` 밖의 근거로 만든 AGENDA 는 `AGENDA_OUT_OF_WINDOW` 로 버립니다. 근거는 [ADR](https://github.com/team-minswon/heymoa-ai/blob/pro-34/meeting-results-project-links/docs/decisions/2026-09-10-agenda-is-user-set-topics-are-summary-output.md) 에 있습니다.
- **큰 묶음의 분할 층을 더했습니다.** 안건 A1 아래 29 명제가 한 묶음이 되어 모델이 단락을 여럿으로 내다 요약이 거절됐습니다. `MeetingCluster.center` 와 `SummaryLimits.max_cluster_members` 를 두고, 나뉜 묶음은 같은 `cluster` 로 단락 여럿을 받습니다. 명제 소속은 필드로 받지 않고 **문장 인용에서 도출**합니다 — 목록을 따로 받았더니 같은 결정이 두 주제에 들어가 덮음 검사에 죽었습니다.
- **관계 어휘를 넓혔습니다.** RESOLVES 가 질문도 받고(원장 `resolves` 와 같은 뜻) EXPLAINS(인사이트 → 이슈·질문)를 더했습니다. cycle 은 단언으로 막지 않고 그래프 층이 순위 낮은 관계를 내립니다.
- **멤버가 아닌 조회 주체의 404 를 `ACCESS_DENIED` 로 옮겼습니다.** 서버는 존재를 숨기려 404 `WORKSPACE_NOT_FOUND` 로 답하는데 어댑터가 그것을 `INVALID_RESPONSE`(계약 오류)로 보고 있었습니다. 짝 검사에서만 드러났습니다. 서버 계약 `openapi3-server.yml` 의 지식 조회 셋은 이 404 를 응답에 적지 않았습니다 — 서버 몫입니다.

PRO-34 에는 APP-464(web)·APP-569·APP-563(server)이 남아 있어 PRO → `dev` 는 아직 하지 않았습니다.
```

#### 댓글 5383f590-83b8-4aa2-989f-dd588bee6514

```json
{
  "id": "5383f590-83b8-4aa2-989f-dd588bee6514",
  "attachments": [],
  "createdAt": "2026-09-09T23:53:38.842Z",
  "updatedAt": "2026-09-09T23:53:38.817Z",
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
① 착수

- spec: docs `docs/app-577/meeting-summary-region` @ `212b28e` — 오늘 결정(헤드라인·골격 칸·그래프 층 입력·RELATIONS 동반 요청·관계 참조 삼중항)을 반영했습니다.
- plan: heymoa-ai `feat/app-577/meeting-summary-region` 의 `docs/issues/APP-577-meeting-summary-region/plan.md`. base 는 `pro-34/meeting-results-project-links`(`14748935`, APP-579 포함)입니다.
- 순서: ① 계약 미러(docs PR) → ② 영역 값·DTO·정책 → ③ 클러스터 계산(코드) → ④ 출력 스키마·렌더·어댑터 → ⑤ 생성 순서·선별 → ⑥ 보관·callback·접수 → ⑦ smoke eval(여섯 회의) → ⑧ pair.
- 먼저 확인할 것: 게이트웨이 strict 스키마가 문장 상한(`maxLength`·`maxItems`)을 받는지 ④ 에서 smoke 한 건으로 봅니다. 거절하면 상한 검사를 선별로 옮기고 spec 을 고칩니다.
- 마지막 관문: 검증 전문 한 번 + eval 결과를 squash 본문에 기록한 뒤 `/moa:finalize APP-577`.
```

#### 댓글 31aeec88-6c34-4784-80a0-6a6defd7cd25

```json
{
  "id": "31aeec88-6c34-4784-80a0-6a6defd7cd25",
  "attachments": [],
  "createdAt": "2026-09-09T22:17:55.667Z",
  "updatedAt": "2026-09-09T22:17:55.630Z",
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
② 설계 확정

spec: docs `docs/app-577/meeting-summary-region` @ `3d1c86a`, `projects/PRO-34-회의-결과-확정과-프로젝트-연결/spec/APP-577/spec.md` (base `docs/pro-34/specs`)

**정한 것**
- `meeting-analyses` 에 SUMMARY 영역을 더합니다. 결과는 코드가 계산한 클러스터 구조(명제·관계 참조만, 안건 뿌리 + 관계 union-find, 미분류 따로) + 회의 리드 + 클러스터별 단락(문장마다 명제·관계 참조)입니다. 새 노드·엣지를 만들지 않아 화면은 그래프에 주석으로 얹습니다.
- 입력은 명제·관계·인용 발화이고 전사 전체는 안 씁니다. 상한은 출력 스키마가 막고 값은 `meeting-analysis.yml` 정책입니다. 단일 틀.
- RELATIONS → SUMMARY 순서이고 RELATIONS 실패면 SUMMARY 도 그 사유로 실패합니다. 기존 두 영역의 결과·보관 형식은 바이트 단위로 유지합니다.
- 판정: 실시간 lane 출력을 굳힌 회의 셋(APP-579 smoke fixture) + 실측 6건으로 골든셋, judge 는 등급 기준선, 구형 overview 와 쌍대 비교. 미분류 비율 기준선 0.23.

**일부러 안 한 것**
- 평가 축 확장, 프로젝트 단위 커뮤니티·global 읽기(후속 이슈), 서버 저장·화면(서버·web 이슈), 구형 `/analyses` 끄기(web·챗봇이 같이 읽고 회의를 가릴 스위치가 없어 SUMMARY 가 쌓인 뒤 한 번에 전환), 회의 유형별 틀.

**전제** — 실측에서 관계 생성이 운영 모델에서 전부 실패하던 것을 APP-579 가 고쳤습니다. 이 spec 은 그 위에 섭니다.

다음: `/moa:plan APP-577` (새 세션, `--ref docs/app-577/meeting-summary-region`).
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-577",
  "uuid": "d5438acd-2503-4c4b-ac02-e6c2f05a97e7",
  "title": "회의 명제 클러스터와 명제 기반 요약 영역",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-577/회의-명제-클러스터와-명제-기반-요약-영역",
  "gitBranchName": "feature/app-577-회의-명제-클러스터와-명제-기반-요약-영역",
  "createdAt": "2026-09-09T21:34:10.890Z",
  "updatedAt": "2026-09-15T13:49:47.952Z",
  "archivedAt": null,
  "completedAt": "2026-09-10T04:48:37.011Z",
  "startedAt": "2026-09-09T23:51:26.303Z",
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
  "attachments": [],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-09-09T21:34:10.890Z",
      "endedAt": "2026-09-09T23:51:26.328Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-09-09T23:51:26.328Z",
      "endedAt": "2026-09-10T04:48:37.035Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-09-10T04:48:37.035Z",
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
  "cycleId": "08dcd848-26c0-4f17-8c0d-863746397bfc",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-563",
        "title": "회의 뒤 분석 흐름의 서버 계기와 이력 — 화자 분리 완료 요청 · 담당·기한 구조화 · 검토에서 고르는 확정 · 구형 분석 생성 제거"
      },
      {
        "id": "APP-464",
        "title": "회의 뒤 검토 화면 — 요약 · 그래프 · 섹션별 항목 관리 · 수정 기록 · 전체 할 일"
      },
      {
        "id": "APP-463",
        "title": "명제 기반 회의 맥락 보강 — 회의 안 연결 제안·회의 평가"
      },
      {
        "id": "APP-461",
        "title": "프로젝트 명제 연결·개념 요약과 agent 맥락 조회"
      },
      {
        "id": "APP-565",
        "title": "승인 지식 후속 — 다단계 읽기 Graph Retriever와 프로젝트 간 연결·정제 제안"
      },
      {
        "id": "APP-569",
        "title": "회의 뒤 분석의 AI 판정 — 담당·기한 매핑 · 충돌 리트리버 · 회의 간 관계 연결 · 커뮤니티"
      },
      {
        "id": "APP-603",
        "title": "회의 요약의 안건 단위 전환"
      },
      {
        "id": "APP-605",
        "title": "에이전트 채팅 lane 고도화 — 탐색 구조 · 한국어 검색 · 웹과 Guardrail"
      },
      {
        "id": "APP-595",
        "title": "pro-34 AI 구현의 dev 반영 — PRO-46 충돌 해결 · AI 계약 대조 정리 · 흐름 기반 벤치마크·루브릭 · 전체 전사 대비 요약 손실 측정"
      },
      {
        "id": "APP-592",
        "title": "검토 화면 서버 계약 보강 — 회의 요약 조회 · 분석 제안 내용과 선택 · 이슈·질문 담당·기한"
      }
    ],
    "duplicateOf": null
  }
}
```
