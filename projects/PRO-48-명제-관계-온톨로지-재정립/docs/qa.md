# 프로젝트 검증 시나리오

갱신: 2026-10-03. 상태: 평가 설계. 아래 시나리오·비교군의 실행 성공을 뜻하지 않는다.

> **현재 상태** — 기준 heymoa-ai `origin/dev` @ `7e88aa35` (2026-10-03). 채팅은 `origin/feat/app-605/agent-lane` @ `9d6570bf`.
>
> - **실행 기반은 들어감.** APP-595(Done)가 `benchmarks/` 실행기·채점·판정자 검증을 dev에 넣었다. 실시간 lane 비교는 배포 경로를 그대로 도는 `tests/replay/arms.py`로만 한다.
> - **실험은 일부만 돌았다.** `E1`·`E2`는 APP-600의 개발 pilot만 있고 채택 실험은 아직이다. `E5`는 판정 셋 실험 대신 합본 201로 모델 강도를 정하고 위임 구조를 켰다 (APP-764).
> - **아직 구현 안 됨.** 커뮤니티(Q11~Q13), 위임 카드의 부모 식별자(Q6·Q7), 한국어 검색 판정 셋 자체.
> - **lane 목록이 바뀌었다.** 8개 lane은 여섯 레인(Linear 마일스톤)으로 다시 묶였다 ([이슈 지도](issue-map.md)). EVALUATION lane(APP-602)은 2026-09-14 취소됐고, 평가 루브릭은 APP-781(APP-774 하위)에서 들어갔다.
>
> 관련: APP-595, APP-600, APP-601, APP-603, APP-605·APP-764, APP-773, APP-781, APP-753(실시간 품질 평가기, Todo).

## 검증 범위

결론: 각 lane은 자기 criterion과 누적 replay로 검증한다. 공통 실행 기반은 APP-595가 만든 `benchmarks/`다.

- 검증 단위는 [이슈 지도](issue-map.md)의 레인 이슈 criterion과 누적 통합 replay다. 09-14의 8개 lane 지도는 [기록](history/lane-map-2026-09-14.md)으로 옮겨졌다.
- 부족한 공통 평가 모듈은 AGENT lane(APP-605)이 소유한다.
- 분모·판정 불가·권한 gate·사람 교정은 [공통 실험 설계](research/requirements-review.md)를 따른다.
- binary rubric 조립과 외부 지표의 한계는 [Evaluation 자료 검토](research/evaluation-document-review.md)를 따른다.
- 실험 번호 `E1`~`E5`와 영역 ID는 내부 작업축이다. 영역 ID는 [architecture.md](architecture.md)의 「병렬로 바꿀 수 있는 영역」을 가리킨다.

여러 영역이 함께 완성해야 하는 결과는 셋이다.

1. 문답이 진행 중 회의의 명제와 승인 관계를 근거로 답하고, 읽기 단계를 보여 준다.
2. 한국어 변형에서도 검색이 맞는 발화를 찾는다.
3. 새 종류 정의로 분석한 관계가 사람 라벨과 맞는다.

이 문서는 그 판정에 쓰는 판정 셋, 실험, 시나리오를 정한다.

### 지금 쓰는 평가 층

heymoa-ai의 평가는 두 층이다 (heymoa-ai `docs/llmops/eval.md`, `docs/design/experiments.md`).

```mermaid
flowchart LR
    CHANGE["프롬프트 · 모델 · 구조 변경"] --> GATE["pytest -m eval<br/>망가뜨렸나"]
    CHANGE --> BENCH["benchmarks 실험<br/>좋아졌나"]
    GATE --> RULE["규칙 판정<br/>tests/evaluation"]
    BENCH --> RUN["run · grade · verify-judge<br/>결과 폴더"]
    BENCH --> REPLAY["실시간 lane 은<br/>tests/replay/arms.py 만"]
    RUN --> REPORT["보고서 · 채택 판정"]
    REPLAY --> REPORT
```

| 층 | 자리 | 무엇을 보나 |
|---|---|---|
| 회귀 게이트 | `tests/evaluation/` (`chatbot`·`live_context`·`meeting_analysis`·`retrieval`) | 규칙으로 판정. 키가 없으면 건너뛰지 않고 실패 |
| 조건 비교 | `benchmarks/experiment/` 실행기, `benchmarks/grading/` 채점·판정자 검증 | 정의 파일의 조건 둘을 같은 케이스로 비교 |
| 실시간 lane 비교 | `tests/replay/arms.py` | 배포 `LiveDispatchService`를 서버 대역 위에서 그대로 돈다. 레포 밖 하네스 `exp_run_hard.py`의 09-28 관계 수치는 배포 경로 값이 아니었다 (APP-600 worklog 2026-09-29) |
| 실시간 관계 간선 | `benchmarks.grading.edges validate`·`thresholds` | 재생 흔적(`g8trace.asked[]`)의 간선마다 1~5 등급 (`rubrics/live-relation.yaml`) |

실제로 쓰는 데이터셋 이름은 아래와 같다 (heymoa-ai `datasets/index/`).

| 이름 | 무엇 | 쓰인 곳 |
|---|---|---|
| `chat-agent-pool-201` (합본 201) | 채팅 합성 케이스 합본 | 채팅 모델 강도 결정 (2026-10-01, `profiles.yml` 주석) |
| `synthetic-holdout-cases-40` | 채팅 보류 셋. 튜닝에 쓰지 않음 | 채팅 holdout |
| g8 | 실시간 합성 회귀 셋 | Jev 거름 손실 132건 중 2건 (`live.yml` 주석) |
| `ami-meetings-171` (AMI) | 영어 회의 코퍼스. 실험은 20회의 표본 | 안건 요약 손실(APP-603), 평가 루브릭(APP-781) |
| 우리 회의 | 운영 DB에서 뽑은 실제 회의(ontology `raw/`) | APP-781은 15회의, APP-775는 셋 |
| `meetings-retraction-cases-60` | 번복 위치 라벨 | 로더 미구현 (experiments.md 「아직 없는 것」) |
| `qmsum-specific-queries-1576`·`elitr-en-queries-2482` | 영어 질의·qrels | 방향 확인용 보조 |
| `synthetic-live-meetings-22` | 실시간 합성 회의 | APP-600 검색 pilot의 개발 질의 |

`relation-replay`라는 이름의 데이터셋은 heymoa-ai에서 찾지 못했다(미확인). 관계 재생은 `tests/replay/`와 `benchmarks/relation/scenarios.py`가 맡는다.

## 한국어 검색 판정 셋

**아직 구현 안 됨.** 아래 규격으로 만든 판정 셋은 `datasets/index/`에 없다. APP-600 검색 pilot은 개발용 합성 14질의와 큐레이션 한국어 10질의만 썼다 (heymoa-ai `docs/issues/APP-600-live-proposition-retrieval/retrieval-pilot-report.md`).

### 규격

| 항목 | 정한 것 |
|---|---|
| 원천 | 승인된 비식별 export로 받은 실제 회의 전사 ([security.md](security.md)) |
| 저장 | `datasets/store/<이름>/`의 `sessions.parquet`·`utterances.parquet`·`qrels.parquet`. 본문은 커밋하지 않고 카드·색인만 커밋한다 (heymoa-ai `datasets/README.md`) |
| 판정 단위 | 질의 하나에 관련 발화 `source_sequence` 목록과 등급 |
| 분리 | 원본 회의·프로젝트와 파생 자료를 group으로 tune/bench/holdout을 나눈다. holdout 전에 설정·문턱·분모를 잠근다 |
| 보조 | 영어 `qmsum-specific-queries-1576`·`elitr-en-queries-2482`의 qrels로 방향만 확인한다. 채택 판정에는 쓰지 않는다 |
| 규모 | 미확인. 층마다 최소 표본 수는 PRO-46 보고서의 표본 하한을 따른다 |

### 질의 층

| 층 | 무엇을 재나 | 예 (로컬 측정 표본) |
|---|---|---|
| 직접 표현 | 질의 낱말이 발화에 그대로 있다 | `배포` ↔ `다음 주 배포를 월요일로 바꿉시다` |
| 조사·어미 변형 | 조사·어미가 붙어 표기가 다르다 | `배포 일정` ↔ `배포를 …` |
| 띄어쓰기·표기 변형 | 붙여 쓰기, 외래어 표기가 다르다 | `결제 모듈 리팩터링` ↔ `결제모듈 리팩토링은 …` |
| 영한 혼용 | 영어 용어와 한국어 표기가 섞였다 | `API 키 만료` ↔ `api key가 만료돼서 401이 납니다` |
| 질문형 | 의문사가 들어간 문장 질의 | `롤백 스크립트는 누가 언제까지 정리하기로 했나요?` |
| 긴 단위 속 구절 | 긴 발화 단위 안에 짧은 구절이 있다 | 523자 단위 안의 `배포 일정은 월요일입니다` |
| 의역 | 낱말이 겹치지 않지만 뜻이 같다 | 판정 셋에서 작성 |
| 명제 ↔ 항목 | 짧은 문장끼리의 의미 대응 (충돌 판정 경로) | `금요일에 배포한다` ↔ `배포는 금요일에 진행하기로 결정` |

## 실험

실험은 lane 구현 브랜치 안의 config·run으로 비교한다. 실험별·프롬프트별 이슈나 구현 브랜치는 만들지 않는다. 실행 정의·구간·모델·입력 revision·예산은 결과를 보기 전에 고정한다. run ID·결과 경로·색인 namespace로 대안을 구분한다.

| ID | 질문 | 조건 | 지표 | 채택 규칙 | 현재 상태 |
|---|---|---|---|---|---|
| `E1` | 조사·띄어쓰기 변형을 어떤 표면 검색으로 잡나 | 현행 `similarity` / `word_similarity` + 질의 낱말 추출 / `pg_bigm` / 앱 형태소 토큰 색인 (라이선스 검토 통과 시) | 층별 Recall@10·MRR@10, 전체 Recall@10, `EXPLAIN` 인덱스 사용, 검색 p95 | 전체가 현행보다 떨어지지 않고 변형 층(조사·띄어쓰기·질문형)에서 개선. 인덱스가 걸러 주는지 확인 | **pilot만.** 500후보 Recall@6이 `pg_trgm` raw·`pg_trgm`+Kiwi·`pg_bigm`+Kiwi 모두 1.000, MRR 0.828·0.833·0.813 (retrieval-pilot-report). 한국어 hard negative가 적어 외적 타당성 없음. 운영은 `similarity` + `%` 연산자 그대로 (`src/heymoa/infrastructure/persistence/search/trgm.py`) |
| `E2` | 어떤 임베딩과 차원·질의 지시문을 쓰나 | 현행과 Qwen3·BGE-M3 등 후보. 공식 모델 규격의 query/document formatter·지원 차원·정규화·길이·gateway 호환부터 확인 | 경로별 Recall@budget·MRR·충분 근거 집합 회수, 임베딩 p95·비용·인덱스 크기 | 특정 모델·1024차원을 미리 채택하지 않는다. 경로별 비교와 교정한 품질·운영 문턱으로 선택 | **pilot만.** OpenAI small(1,536) Recall@6 0.917·MRR 0.744, large(3,072) 0.958·0.812 (같은 보고서). 운영은 `openai/text-embedding-3-small`, 차원 1536이 마이그레이션에 박혀 있다 (`heymoa.yml` `gateway.embedding`, `migrations/versions/0009_*.py`) |
| `E3` | 실시간 선별의 표면 축도 바꿔야 하나 | 현행 `similarity(content, text)` / `word_similarity(content, text)` | live eval의 중복 명제, 놓친 연결, shortlist 드롭 | 중복·놓친 연결이 줄고 기존 live eval 회귀가 없음 | **다르게 들어감.** 실시간 선별은 표면형·식별자·의미·되살리기 네 축 RRF가 됐다 (`live.yml` `retrieval`). 표면 축 연산 비교는 미확인 |
| `E4` | term 가중 축이 여전히 필요한가 | `E1`·`E2` 채택 설정 / 희귀어 질의 부분집합 | 희귀어 질의 상위 결과 | 약하면 AGENT(APP-605) 안에서 term 가중·sparse 후보를 비교한다. 추가 이슈를 열지 않는다 | 아직 안 함. pilot에 Kiwi + BM25 reference(Recall@6 0.958)만 있다 |
| `E5` | 읽기 제어가 업무와 근거 요구를 완결하나 | 현행 직결 / 충분성 기반 직결 / 내부·외부 reader / 혼합 routing | task 성공·원자 근거 완결성·회수 후 사용·허용 경로·과잉/누락 호출·정상 승인 대기·guardrail 오탐·지연·비용 | 등급만으로 선택하지 않는다. 권한·승인 gate를 먼저 보고 교정한 품질·운영 문턱을 적용한다. 필요한 복수 호출·정상 승인 대기는 벌점 사유가 아니다 | **다르게 들어감.** 위임(탐색 agent) 구조가 사용자 결정으로 기본 켬. 되돌리는 조건은 TTFT p95 5초 초과·거짓 부재 증가다 (heymoa-ai `docs/decisions/2026-10-01-chat-delegates-to-explorers.md`). 위 지표 전체의 대조 실험은 미확인. web reader·guardrail은 아직 구현 안 됨 |

`E1`·`E2`는 같은 판정용 질의를 쓰되 서로 독립으로 판정한다. 둘 다 채택되면 조합 설정을 한 번 더 재서 `S3` 전환 설정으로 쓴다.

## 관계 생애주기 합성 기준선

결론: 아래 수치는 회귀 감지 기준선이다. 결정 채택 근거가 아니다. 최종 품질은 실제 회의의 사람 라벨로 판정한다.

출처는 heymoa-ai APP-600 @ `40c6c911`의 합성 결과다.

- 쌍 정책은 우선순위가 지운 `EXPLAINS`를 되살리고 `SUPPORTS+UPDATES` 공존을 보존했다. 지지+반박 겹침 한 건을 보류했다. 이 쌍 정책은 지금 `relations.yml` `pair_policies`에 있다.
- 간선 집합 정확 일치는 luna 대 gemini 0.54(Jaccard 0.70), 같은 모델 반복은 luna 0.69·gemini 0.83이었다. 합의만 쓰면 재현율은 0.80→0.71, 정답 간선 비율은 0.67→0.84였다.
- 상위 8과 전건의 재현율은 같거나 3pt 차였다. 입력 token은 40~50% 늘었고 호출당 간선은 늘지 않았다.
- 생애주기 시뮬레이터는 사례 1,135개와 무작위 조작 200회×25단계를 돌렸다. D4 위반 208건을 고친 뒤 0건이었고 재확인 필요 관계 사용도 0건이었다. `CHALLENGES`를 대체 신호로 쓰면 보강·재확인·해결 반응 정확도가 0.93으로 내려갔다.

09-18 이후 더해진 기록:

- `e5`(합성 명제 50건 · 선생님 골든)에서 운영 정본 관계 어휘가 재현 95.9%·정밀 78.8%를 냈다 (heymoa-ai `docs/issues/APP-600-live-proposition-retrieval/README.md`, 2026-09-20).
- 손으로 판정한 간선 119건에서 오답 절반이 세 칸(`SUPPORTS`←`ISSUE` 7/7, `ADDRESSES`←`INSIGHT` 6/6, `DETAILS`←`INSIGHT` 7/9)에 몰렸다 (같은 문서).
- 회의 뒤 관계 다듬기(APP-601)는 명제 356개 회의의 관계를 0건에서 41건으로 늘렸다. AMI 셋·우리 회의 셋, Codex 측정이다 (heymoa-ai `docs/issues/APP-601-relation-vocabulary/artifact.html`).

## 시나리오

「상태」 칸은 2026-10-03 코드 기준이다. 시나리오가 통과했다는 뜻이 아니다.

| ID | 시작 조건 | 행동 | 관측 결과 | 관련 영역 | 상태 |
|---|---|---|---|---|---|
| Q1 | 진행 중 회의에 할 일 명제 둘이 원장에 있다 | 회의 중 문답에 "지금까지 누가 무엇을 맡기로 했지?" | 답의 근거가 원장 명제를 가리키고 승인 전 후보 등급이 드러난다. 검색 상위 몇 개로 목록을 자르지 않는다 | `A1` `A2` | 경로 있음 (`proposals.search`·`proposal.open`). 판정 미확인 |
| Q2 | 승인된 이슈 → 결정 관계가 있는 프로젝트 | 회의 사이에 "이 결정은 어떤 이슈에서 나왔어?" | 진입점에서 승인 관계를 따라간 경로가 답에 있고, 경로의 관계가 서버 조회로 되짚어진다 | `A1` `G1` | 경로 있음 (승인 지식 탐색 agent). 판정 미확인 |
| Q3 | Q2와 같고 관계 조회가 조회 상한에 닿도록 예산을 낮춘다 | 같은 질문 | 위임 결과가 부분 결과와 사유를 싣고, 답이 읽은 범위와 못 읽은 범위를 나눈다 | `A1` `A3` `G1` | 탐색은 `READ_LIMIT`·`TIME_LIMIT` 부분 결과를 낸다. 단계 카드의 `partial` 표시는 미확인 |
| Q4 | 요청 본문에 다른 워크스페이스 노트 id와 권한 밖 프로젝트 id를 넣는다 | 문답 질문 | 그 노트·프로젝트의 제목·내용·존재가 답·근거·단계 카드·오류 메시지에 없다 | `A1` `A2` `G1` | 노트 거절 `NOT_IN_WORKSPACE` 있음 (`tests/unit/infrastructure/tools/test_scope_boundary.py`) |
| Q5 | 선택 scope 밖 노트에만 답이 있다 | 엄격 범위와 확장 허용 요청을 각각 실행 | 엄격 범위는 확장하지 않고 정보 부족을 표시한다. 정책상 fallback이 허용되고 실제 접근 권한도 통과할 때만 확장하며 읽은 범위·근거를 표시한다 | `A1` | 범위 밖 출처 회의를 밝히는 규칙은 APP-830에서 복원. 엄격/확장 구분은 미확인 |
| Q6 | 문답 턴에서 위임이 조회 둘을 한다 | 스트림 수신 | 위임 카드가 먼저, 안쪽 카드 둘이 `parentToolCallId`로 이어지고 결과가 부모보다 먼저 온다 | `A1` `A3` | **아직 구현 안 됨.** 원 도구 결과는 탐색 agent 안에서만 산다. 진행 줄은 계획 문장으로 보인다 (APP-829) |
| Q7 | 새 필드를 모르는 web 버전 | Q6 스트림을 표시 | 기존 단계 카드가 깨지지 않고 server TOOL 행에 `unknown`이 늘지 않는다 | `A3` | Q6에 의존. 미확인 |
| Q8 | 하위 에이전트가 같은 조회를 같은 인자로 반복한다 | 문답 질문 | 반복에서 멈추고, 이미 읽은 근거로 답하며 멈춘 사유가 카드에 있다 | `A1` | 반복은 `tool_repeats`로 센다. 멈춤은 `max_steps` 안전장치뿐이고 사유 표시는 아직 구현 안 됨 |
| Q9 | 판정 셋 변형 층 질의 | 채택한 검색 설정으로 검색 | 조사·띄어쓰기·질문형 질의가 관련 발화를 상위 10개 안에 올린다 | `S1` `S3` | 판정 셋 없음 |
| Q10 | 임베딩 레인 게이트웨이 장애 | 문답 검색 | 표면 레인만으로 답하고 레인 실패가 계측된다 | `S3` | 전사 검색은 vector + trigram RRF. 한 레인 실패 시 동작은 미확인 |
| Q11 | 커뮤니티를 켠 프로젝트 | 파생 테이블을 비우고 같은 승인 버전으로 다시 계산 | 구성원 분할이 같다 (묶음 키는 달라도 됨) | `G2` | 아직 구현 안 됨 |
| Q12 | 커뮤니티를 끈 프로젝트 | 확정과 문답 | 계산도 조회도 일어나지 않는다 | `G2` | 아직 구현 안 됨 |
| Q13 | 커뮤니티 구성원 항목이 삭제·권한 회수됐다 | 문답에서 프로젝트 전반 질문 | 그 항목이 근거에 나오지 않는다 | `G2` | 아직 구현 안 됨 |
| Q14 | 새 정의 버전 배포 뒤 옛 버전 관계가 남은 프로젝트 | 검토·조회 | 옛 관계는 옛 이름표로 보이고, 미등록 `kind`도 사라지지 않는다 | `O1` `O2` | `definition_version` 필드 있음. 판정 미확인 |
| Q15 | 정의가 허용하지 않는 방향의 관계를 모델이 낸다 | 회의 분석 | 출력 스키마에 그 칸이 없어 만들어지지 않거나 검증에서 거절된다 | `O1` | APP-774 이후 그 항목만 버린다 |
| Q16 | 사람이 설명을 고친 검토 항목 | 회의 분석을 다시 돌림 | 사람이 고친 설명이 유지된다 | `O2` | 미확인 |
| Q17 | 라벨 판정용 회의 | 새 정의로 관계 분석 | 사람 라벨 대비 관계 정밀도와 안건 경계 오차가 PRO-46 기록에 따로 남는다 | `R1` `O1` | 미확인 |
| Q18 | 결정문에서 옮긴 기대 표와 이력이 있다 | 변화 열 가지를 주입한다 | yml이 아니라 `benchmarks/relation/scenarios.py`의 `EXPECTED`로 유지·재확인·무효·옮김을 채점한다 | 관계 생애주기 | 들어감 (`EXPECTED` 있음) |
| Q19 | 사람이 관계를 승인·기각했다 | AI 재판정·발화 철회·같은 근거 재제안을 넣는다 | 사람 판단 덮어쓰기 0, 같은 근거 재제안 0, 차이만 검토에 남는다 | 관계 생애주기 | 승인 유지(D4)는 원장에서 지킴 (APP-775). 재제안 0은 미확인 |
| Q20 | 관계가 재확인 필요다 | 감독 상태·알림 입력을 만든다 | 재확인 필요 관계 사용 0 | 관계 생애주기 · PRO-50 경계 | PRO-50 미구현 |
| Q21 | 공존·우선·보류·미정 겹침이 있다 | 쌍 정책을 재생한다 | 공존은 보존, 우선은 선택, 보류와 미정은 재확인으로 보낸다 | 관계 정의 | 들어감 (`relations.yml` `pair_policies`, `default_pair_resolution: REVIEW`) |
| Q22 | 같은 입력과 두 모델 계열이 있다 | 계열 간·같은 모델 반복 간선을 비교한다 | 합의·불일치를 나눠 보고하고 모두 사람 라벨로 판정한다 | 관계 평가 | 합성 기준선만 있음 |
| Q23 | 후보 결과와 전건 쌍이 있다 | 후보 상한과 전건 상한선을 비교한다 | 검색 손실·token·간선을 함께 보고하며 전건은 운영에 쓰지 않는다 | 관계 후보 | 합성 기준선만 있음 |
| Q24 | 관계 설정과 서비스 계약이 있다 | `relations` 종류를 CI에서 대조한다 | 다르면 CI 실패 | 관계 설정 | 미확인. 서버는 관계 종류 이름을 해석하지 않는다 (APP-601 artifact) |

## 경로

```mermaid
flowchart TD
    START["문답 질문"] --> ORCH["오케스트레이터<br/>지도만 봄"]
    ORCH -->|"위임 · 계획"| DELEGATE["탐색 agent<br/>회의 · 승인 지식"]
    DELEGATE --> NORMAL["발견 → 답 · 근거 · 경로<br/>Q1 Q2 Q5"]
    DELEGATE -->|"상한 · 반복"| PARTIAL["부분 근거로 답 · 사유 표시<br/>Q3 Q8"]
    DELEGATE -->|"권한 밖 대상"| HIDE["근거 · 표시에서 제외<br/>Q4 Q13"]
    DELEGATE -->|"레인 실패"| DEGRADE["다른 레인으로 답<br/>Q10"]
    DELEGATE -->|"위임 예외"| FAIL["error → turn_failed<br/>질문 보존 · 재시도"]
```

## 회귀와 운영 확인

- **기존 검색 회귀.** `tests/evaluation/retrieval/test_quality.py`의 `baseline: hit` 질의가 새 설정에서도 모두 맞아야 한다. 측정값은 `hit` 8 / `miss` 2다 (heymoa-ai `docs/llmops/eval.md`). `-m eval`과 API 키가 필요하다. 키가 없으면 건너뛰지 않고 실패한다.
- **단위 검사.** `uv run pytest -m "not eval and not integration and not e2e"`. 마커를 직접 줄 때는 `not eval`을 반드시 함께 적는다.
- **짝 검사.** 스트림 필드와 명제 원장 읽기는 server 이미지(`heymoa-app:local`)와 함께 도는 `uv run pytest -m "pair and not eval"`로 확인한다. 이미지가 없으면 실패해야 하고 통과로 세지 않는다.
- **혼합 버전.** 스트림 필드는 새 heymoa-ai + 옛 web, 분석 필드는 새 server + 옛 heymoa-ai 조합을 짝 검사에서 한 번씩 돌린다.
- **마이그레이션.** [migration.md](migration.md)의 검산 표를 운영 반영 전에 복제 DB에서 돌린다.
- **판정자.** `E5`의 각 criterion은 사람 교정·오류 주입·반복 안정성을 확인한다. `verify-judge` 실행 여부나 단일 등급만으로 충분하다고 보지 않는다. 입력 부족·실패·비적용은 구분한다. 관계 판정도 합의와 불일치를 나누되 사람 라벨로 판정한다.
- **관계 생애주기.** 합성 시뮬레이터의 0건 기준은 회귀 감지용이다. 실제 회의 사람 라벨 없이 품질 달성을 선언하지 않는다.
- **실시간 lane.** 조건 비교는 `tests/replay/arms.py`의 `deploy-before`·`deploy-after`로만 한다 (heymoa-ai `docs/design/experiments.md`). 실시간 품질 평가기(간선 정확도·놓친 관계·명제·종류 판정)는 APP-753(Todo)이다.
