# 채팅 영어 벤치마크 — 영어 케이스 셋과 에이전트 지시문

> 지금 한국어 채팅 케이스의 커버리지를 따르는 영어 튜닝 셋과, 영어 회의로 새로 만든 보류 셋을 마련한다. 그 위에서 채팅 지시문과 모델이 읽는 도구·근거 문구를 번역하고 개선해 `prompts/en/chat.yml`로 확정한다.

- 이슈: [APP-1302](https://linear.app/minswon/issue/APP-1302) — 부모 [APP-1297](https://linear.app/minswon/issue/APP-1297)
- 상위 spec: [영어 벤치마크 공통](../spec.md)
- 프로젝트: [PRO-66 웹 국제화](../../../prd.md)
- 영향받는 서비스: heymoa-ai
- 계약 변경: 없음
- 근거 계약·ADR: 없음
- 읽은 문서: docs `origin/main @ 5466ac1`, heymoa-ai `dev @ 6bc99ae22`

## 문제

**데이터.** 채팅 실행기(`benchmarks/experiment/workflows/chat.py`)는 `datasets/samples/<카드>/*.json` 케이스만 읽는다. 케이스 하나에는 근거(`note_bodies`·`search_hits`·`knowledge`·`proposal_changes`), 외부 도구 응답(`external`), 턴별 기대값(`must_mention`·`must_not_mention`·`signals_unknown`·`tools`…)과 사이드카 `expect/`가 들어 있다(`benchmarks/chat/cases.py`, `expectations.py`). 지금 있는 셋은 합본 `chat-agent-pool-201`(201케이스·222턴, 원천 8개)과 보류 `synthetic-holdout-cases-40`이고, 모두 한국어다. 영어 카드 둘은 케이스 형식이 아니다. `elitr-en-queries-2482`는 store에 질의 본문이 없고 라이선스도 확인되지 않았다. `qmsum-specific-queries-1576`(MIT)에는 `query`·`answer`·`spans`와 회의 전사가 있다.

**채점.** 규칙 층(`benchmarks/chat/answers.py`)의 부재 표현 `_UNKNOWN_SIGNALS`가 한국어뿐이라, 영어 답에는 거짓 부재·거짓 존재 검사가 작동하지 않는다. 금지어 검사는 대소문자를 구분한다. 판정 입력 머리(`benchmarks/chat/subjects.py`), `chat-turn` 루브릭, gate `outside_scope_undisclosed`는 한국어 렌더 문자열 「이 질문의 범위」(`rendering/notes.py`)에 기댄다.

**검색 대역.** `benchmarks/chat/runtime/search.py`(`lexical-ngram-v1`)는 한글 조사 때문에 질의 낱말을 2·3글자 조각으로 잘라 겹침으로 점수를 매긴다. 영어에서는 이 조각이 부분 문자열에 지나치게 많이 맞는다.

**지시문과 코드 안 한국어.** 지시문 키는 `chat/scoped`, `chat/base`, `chat/guide/*`, `explorers/*`, `providers/*`, `web/search`, `chat/refusal`, `chat/duplicate`, `chat/repair`, `providers/rejection`이고, 「한국어 존댓말로 답합니다」가 명시돼 있다. 코드 안 한국어 문구는 누가 읽느냐에 따라 둘로 갈린다.

| 읽는 쪽 | 문구 | 위치 | 맡는 곳 |
|---|---|---|---|
| 모델 | 도구 설명 | `infrastructure/tools/**` 약 90개 | 이 축 |
| 모델 | 출력 스키마 설명 | `chatbot/explorers/report.py`, `branches/handoff/tool.py` | 이 축 |
| 모델 | 근거 렌더 | `infrastructure/rendering/{notes, project_knowledge, proposals, plan, transcripts}` | 이 축 |
| 모델 | 맥락 문구 | `chatbot/context/{history, situation, sources}.py`, `retrievers/turn_map.py` | 이 축 |
| 사용자 | 실패 문구 | `chatbot/session.py` | APP-1298 |
| 사용자 | 진행 줄 | `application/policies/chat.py` | APP-1298 |
| 사용자 | 도구 카드 | `stream/tool_cards.py`, `stream/wording.py`(한국어 조사) | APP-1298 |

## 설계

### 0단계. 준비

#### 0-1. 모델이 읽는 문구의 언어 경계

이 축은 위 표에서 모델이 읽는 문구만 언어별로 고른다. 같은 모듈 옆에 문구 표를 두고 `Language`로 고른다. 사용자에게 보이는 문구는 벤치마크가 재지 않고 운영 요청의 언어로 골라야 하므로 APP-1298이 맡는다.

근거 렌더의 「이 질문의 범위」처럼 루브릭 gate가 기대는 문자열은 같은 표에서 읽어, 영어 렌더와 영어 루브릭이 같은 문자열을 쓰게 한다. 도구 이름과 인자 이름은 바꾸지 않는다. 기대값(`tools`·`tool_args`·`expect/`)이 이름에 묶여 있기 때문이다.

도구 설명만 약 90개라 작업량이 크다. 먼저 목록을 만들어 키별로 표에 올리고, 같은 표를 1단계 번역의 대상 목록으로 쓴다.

#### 0-2. 검색 대역

영어용 대역 `lexical-word-v1`을 더한다. 낱말 단위로 겹침을 세고, 소문자화와 간단한 어간 정리만 한다. 대역은 언어 값으로 고른다. manifest에 `SEARCH_DOUBLE` 이름이 남으므로 두 대역의 실행이 섞여 비교되지 않는다.

#### 0-3. 규칙 층

영어 부재 표현 표를 둔다(예: `no mention`, `not discussed`, `couldn't find`, `there is no record`, `wasn't decided`). 표는 지금 보류 셋에서 쓴 방법 그대로, 맞는 답과 틀린 답 각 40개를 `check_answers`로 확인해 검증한다.

영어 금지어 검사는 대소문자를 무시하고, 한국어 동작은 바꾸지 않는다. 실패 사유 문자열은 기록용이므로 한국어로 둔다.

#### 0-4. 영어 케이스 셋

이 축이 쓰는 셋은 넷이다. 둘은 영어로 새로 만들고, 둘은 상위 spec 4-2에 따라 한국어 셋을 번역한다.

| 셋 | 만드는 법 | 쓰임 |
|---|---|---|
| `synthetic-en-chat-pool-<N>` | 한국어 합본 원천 8개의 커버리지를 따라 영어 상황을 새로 짓는다 | 튜닝 |
| `qmsum-en-chat-holdout-<N>` | QMSum 질의·답·근거 구간을 긴 회의 케이스로 바꾼다 | 보류 확인 |
| `chat-agent-pool-201`의 번역 합본 | 상위 spec 4-2 | 튜닝 |
| `synthetic-holdout-cases-40`의 번역 보류 셋 | 상위 spec 4-2 | 보류 확인 |

채택은 새로 지은 셋, QMSum 보류 셋, 번역 셋 모두에서 나빠지지 않을 때만 한다. 새로 만드는 두 셋의 기대값은 아래처럼 정한다.

```mermaid
flowchart LR
    K["한국어 합본 원천 8개의 커버리지<br/>chat-agent-pool-201"] -->|"gpt-6-sol이 영어 상황을 새로 지음"| T["튜닝 셋<br/>synthetic-en-chat-pool-#lt;N#gt;"]
    Q["QMSum 질의·답·근거 구간·회의 전사<br/>qmsum-specific-queries-1576"] -->|"긴 회의 케이스로 변환"| H["보류 셋<br/>qmsum-en-chat-holdout-#lt;N#gt;"]
    T --> E["기대값<br/>gpt-6-sol과 Sonnet이 같은 근거로 각각 생성"]
    H --> E
    E -->|"두 계열이 일치한 사실"| M["must_mention<br/>주 지표"]
    E -->|"한쪽만 낸 사실"| W["넓은 기대값<br/>주 지표 밖"]
    E -->|"엇갈린 턴"| P["사람 검토"]
```

튜닝 셋은 한국어 케이스를 번역하지 않는다. 원천 8개(실행, 범위, 도구 사슬, 지식 hop, 지식 개요, 긴 회의, 지식 격리, golden)가 묻는 판정을 영어 상황으로 새로 짓는다. 케이스 형식과 `expect/` 스키마는 지금 것을 그대로 쓴다.

보류 셋은 QMSum으로 만든다. `note_bodies.transcript`에 회의 전사를, `turns[].user`에 질의를 넣고, `search_hits`는 `spans` 구간의 발화로 채운다. `must_mention`은 QMSum 답에서 핵심 사실을 뽑아 만들되, 위 그림의 두 계열 규칙을 똑같이 따른다. 답이 없는 질의를 일부 섞어 `signals_unknown` 턴을 만든다. 보류 셋은 튜닝에 쓰지 않는다.

두 셋 모두 기대값은 생성 결과를 보기 전에 근거에서 정한다. 기대값 묶음도 정답 버전 번호(`gold-v1` …)를 갖고, 상위 spec 4-1의 다시 만들기 규칙을 따른다.

이름·담당·날짜·상태를 바꾼 틀린 답과 맞는 답의 짝으로 규칙 층이 둘을 가르는지 먼저 본다. 가르지 못하는 턴은 기대값을 고친다. 이 확인은 생성 모델을 부르지 않는다.

카드에는 커버리지 목록(원천별 케이스·턴 수, 양성·음성, profile)을 적는다. 보류 셋은 지금 보류 셋 규칙대로 대역이나 데이터가 실제와 다를 때만 고치고, 고친 이력을 남긴다. 두 카드는 `storage upload` 경로로 S3에 올린다.

#### 0-5. 끝까지 도는지 확인

케이스 다섯 개로 `run`(record) → `grade` → `rules` → `report`를 돌린다. 근거 렌더와 도구 설명에 한국어가 남지 않았는지는 기록의 `requests`에서 확인한다.

### 1단계. 번역 기준선

번역 대상은 위 지시문 키 전부와 0-1 표의 모델이 읽는 문구다. 「한국어 존댓말로 답합니다」는 영어로 답하라는 지시로 바꾸고 대조표에 적는다.

gpt-6-sol이 초안을 쓰고, Claude가 문장 단위로 대조한 뒤 윤문한다. 도구 설명은 도구가 실제로 받는 인자와 돌려주는 결과를 코드와 맞대어 본다.

실험 정의는 `kind: baseline`, `workflow: chat`, `language: en`, `dataset: synthetic-en-chat-pool-<N>`이고 키를 `prompts:`로 주입한다. 지식 hop처럼 실물 색인이 필요한 원천은 `needs_index: true` 정의를 따로 둔다. 판정기는 `verify-judge`와 앵커, `judge-agreement`로 검증한다. 산출은 `docs/reports/chat/<UTC>-en-chat-baseline/`이다.

### 2단계. 정확도 개선

주 지표는 지금처럼 케이스 정답 회수율과 거짓 부재율이다(`benchmarks/commands/paired.py`). 등급, gate, 턴당 도구 왕복은 보조 지표다.

놓친 턴과 거짓 부재 턴을 펼쳐 원인을 다섯으로 나눈다. 필요한 도구를 부르지 않은 도구 선택, 범위 해석, 탐색 중단, 근거는 있는데 답에 빠진 답 작성, 영어 질의 해석이다. 원인 하나에 키 하나로 후보를 만들며, 도구 설명 수정도 후보 하나로 센다.

후보는 튜닝 셋에서 `paired`로 고르고, 보류 셋에서는 한 번만 확인한다. 보류 셋이 표본 하한에 못 미치면 확인용으로만 쓰고, 그것만으로 채택을 가르지 않는다.

### 3단계. 확정

채택한 지시문 키를 `prompts/en/chat.yml`에 넣고 커밋한다. 모델이 읽는 코드 문구의 영어 표는 0단계 PR에서 이미 들어가 있으므로, 2단계에서 고친 것은 같은 축의 PR로 반영한다. 마지막으로 주입 없는 영어 replay가 같은 산출을 내는지 확인한다.

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| 한국어 201케이스의 번역만으로 튜닝 셋을 삼는다 | 번역은 상위 spec 4-2대로 전부 하지만, 그것만으로는 영어 사용자의 실제 질문 표현이 빠진다. 커버리지를 따라 새로 지은 셋을 함께 둔다 |
| ELITR 영어 질의를 쓴다 | store에 질의 본문이 없고 라이선스가 확인되지 않았다 |
| 한국어 검색 대역을 영어에도 쓴다 | 2·3글자 조각이 영어 부분 문자열에 과하게 맞아 검색 결과가 운영과 달라진다 |
| 사용자에게 보이는 문구까지 이 축에서 바꾼다 | 벤치마크가 재지 않고, 운영 요청 언어로 골라야 하므로 되돌리는 단위가 APP-1298과 같다 |
| 도구 이름을 영어 문맥에 맞게 바꾼다 | 기대값과 기록이 도구 이름에 묶여 있다. 이름은 이미 영어다 |

## 범위 밖

- 사용자에게 보이는 채팅 문구(실패, 진행 줄, 도구 카드): APP-1298
- pytest 게이트(`tests/evaluation/chatbot/`)의 `search_hit` 규칙(「건」 문구): 실험 규칙 층이 보지 않는다
- 웹 검색 카세트의 영어판: 카세트 레지스트리일 때만 켜지므로 기준선에서는 끈다
- 외부 도구(Linear·GitHub) 실제 호출: 지금처럼 대역을 쓴다

## 실패와 되돌리기

| 실패 | 감지 | 되돌리기 |
|---|---|---|
| 영어 부재 표현 표가 맞는 답을 거짓 부재로 센다 | 0-3의 맞는 답·틀린 답 짝 검증 | 표를 고치고 `rules`로 다시 판정한다(판정자는 부르지 않는다) |
| 근거나 도구 설명에 한국어가 남는다 | 0-5의 `requests` 확인 | 표에 빠진 문구를 채운다 |
| 영어 문구 표가 한국어 실행을 바꾼다 | 한국어 `chat-baseline` replay, 검사 넷 | 코드 PR을 되돌린다 |
| 케이스 기대값이 틀렸다 | 두 계열의 엇갈림 비율, 두 반복마다 하는 정답 검증, 짝 검증 | 새 기대값 버전으로 올리고 기준선과 1등을 다시 채점한다. 보류 셋은 고친 이력을 남긴다 |

## 열린 질문

- [ ] 튜닝 셋의 원천별 케이스 수. 한국어 합본의 원천 비율을 기본으로 하되, 0-5의 다섯 케이스 실행에서 케이스당 생성 비용을 본 뒤 정한다
- [ ] 보류 셋 크기. QMSum 질의 가운데 근거 구간이 우리 케이스 형식에 들어가는 것이 몇 개인지 열어 본 뒤 정한다
- [ ] 2단계 채택 기준(정답 회수율·거짓 부재율의 최소 개선 폭). 기준선을 본 뒤 정한다

## 성공 기준

- [ ] 영어 두 셋이 S3에 있고, 카드에 커버리지 목록과 기대값 검토 결과(엇갈림 비율)가 있다
- [ ] 영어 부재 표현 표가 짝 검증에서 맞는 답과 틀린 답을 모두 가른다
- [ ] 영어 기준선 보고서에 정답 회수율, 거짓 부재율, gate, 도구 왕복이 케이스·턴 수와 함께 있다
- [ ] `prompts/en/chat.yml`에 채팅 키가 모두 있고, 주입 없는 영어 실행이 2단계 후보와 같은 산출을 낸다
