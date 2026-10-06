# 어휘의 정본과 볼 수 있는 데이터 — 실태 조사

조사: 2026-09-18. heymoa-ai `feat/app-600/live-proposition-retrieval` 워크트리와 docs `origin/main`을
읽었다. 코드는 고치지 않았다. 문헌 근거는 [extraction-literature.md](extraction-literature.md)에 있다.

## 1. 종류 목록은 한 벌, 의미는 두 벌

목록(7종)은 세 곳이 일치한다.

| 자리 | 파일 |
|---|---|
| 서버 계약 (정본) | docs `origin/main:contracts/specs/openapi3-server.yml` — `AGENDA·DECISION·ACTION_ITEM·ISSUE·QUESTION·STATUS_REPORT·INSIGHT`. **description은 「명제 종류」 한 줄뿐이고 종류별 의미가 계약에 없다** |
| AI 계약 | docs `origin/main:contracts/specs/openapi3-ai.yml` (`MeetingProposalKind`) |
| AI 코드 | `src/heymoa/domain/value_objects/proposal.py:6-13` |

어긋나는 것은 목록이 아니라 **의미**다. 그리고 경쟁하는 두 정의가 **둘 다 실시간 lane 안에** 있다.

| | A — 지금 도는 것 | B — 정본을 자처하나 안 도는 것 |
|---|---|---|
| 자리 | `src/heymoa/infrastructure/policies/prompts.yml:148-160` (거르는 규칙 `:132-146`) | `src/heymoa/domain/value_objects/proposition_definition.py:31-77` |
| 형태 | 프롬프트 산문, 종류당 1~2줄 | domain 값 객체, 종류당 6칸(`product_role`·`required_meaning`·`exclusions`·`normalization`·`positive`·`hard_negative`) |
| 배선 | `live.yml:29`가 `prompt: live/context`, `output_format: changes` | `output_format: candidate`일 때만 `graph.py:186-190`이 `live/candidate`를 컴파일 |
| 지금 도나 | **예** | **아니오** |

B의 배선은 `proposition_definition.py` → `application/policies/live_propositions.py:12` →
`infrastructure/agent/live/candidate_prompt.py:25-35` → `prompts.yml:67`의 `{{proposition_definitions}}`
슬롯이다. 파일 머리글이 「명제 종류의 의미 정본」이라 선언하지만 실제로 도는 것은 A다.

### 두 정의가 실제로 다른 자리

| 종류 | A | B | 판정 |
|---|---|---|---|
| **STATUS_REPORT** | 변경을 적용했지만 결과를 아직 확인하지 못한 것은 **내라**(거르기 목록의 명시적 예외, `prompts.yml:145-146`) | `exclusions`에 「확인되지 않은 완료」 — **빼라**(`:63`) | **정면 충돌** |
| **ACTION_ITEM** | 담당이 발화에 **명시**되면 됨(`:150`) | 담당자가 **수락**해야 함(`:44`) | B가 더 셈 |
| **ISSUE** | 「지금 있는 문제·막힘」 한 줄(`:151`) | 회의가 **추적 대상으로 받아들인** 것(`:53`) | B만 회의의 수용을 요구 |
| **INSIGHT** | 제안+이유를 갈라 이유만 INSIGHT로(`:158-160`) | 분리 규칙 없음 | A에만 있음 |
| **DECISION** | 제안을 받아들이는 말이 배치에 있어야(`:149`) | 채택했고 채택 근거가 완결됨(`:35`) | 대체로 같음 |

출력 스키마는 양쪽 다 5종으로 닫는다(`model_io/output.py:61-66`·`:113-120`,
`model_io/candidate_output_schema.py:86`). 새 명제는 AGENDA·QUESTION을 만들지 않는다.

**이 두 벌이 지금 실패하는 단위 테스트 둘의 정체다** — `test_안_쓰는_fallback이_없다`(아무도
`live/candidate`를 안 씀)와 `test_실시간_prompt가_미확인_완료와_회의_진행_안내를_후보에서_제외한다`
(검사가 기대하는 문구와 프롬프트 문구가 어긋남).

### 회의 뒤 분석은 종류를 정의하지 않는다

`prompts.yml:222-331`의 네 프롬프트(`meeting/relations`·`assignments`·`project-relations`·
`evaluation`·`summary`)는 종류 판정을 하지 않고 서버 원장이 정한 kind를 읽기만 한다. 종류에 대해
말하는 것은 라벨 글자(`meeting_references.py:33-41`의 `KIND_PREFIXES`)와 한 줄 주석뿐이다.

따라서 **「실시간 대 회의 뒤」로 종류 정의가 갈리는 것이 아니다.** 실질적인 두 번째 어긋남은
**관계 어휘**다.

| | 회의 뒤 `domain/value_objects/meeting_relation.py:47-90` | 실시간 `infrastructure/policies/relations.yml:10-96` |
|---|---|---|
| 종류 수 | 8 | 6 |
| 이름 | EXECUTES · BACKGROUND · RESOLVES · RESPONDS_TO · EXPLAINS · BELONGS_TO · REPORTS_PROGRESS · SUPPORTS_DECISION | SUPPORTS · CHALLENGES · EXPLAINS · ADDRESSES · IMPLEMENTS · UPDATES |
| `EXPLAINS` | INSIGHT → {ISSUE, QUESTION} | INSIGHT → {ISSUE, QUESTION, **STATUS_REPORT**} | 같은 이름, 다른 끝점 |
| 결정↔할 일 | `EXECUTES` DECISION→ACTION_ITEM | `IMPLEMENTS` ACTION_ITEM→DECISION | **같은 사실, 화살표 반대** |
| 현황 보고 | `REPORTS_PROGRESS` | `UPDATES` | 같은 것, 다른 이름 |
| 근거 | `SUPPORTS_DECISION` INSIGHT→DECISION만 | `SUPPORTS` {INSIGHT,STATUS_REPORT,ISSUE}→{DECISION,INSIGHT} | 실시간이 훨씬 넓음 |
| 반대 근거 | 없음 | `CHALLENGES` | 실시간에만 |
| 안건 | `BELONGS_TO` | 없음 | 회의 뒤에만 |

### 세 번째 어휘

회의 결과 항목(`meeting_items.kind`)은 **OVERVIEW · ACTION_ITEM · DECISION 3종**이다(계약
`openapi3-server.yml:9951-9969`). 7종 명제와 별개이고, 실측 데이터의 큰 쪽이 이 어휘다(§2).

## 2. 볼 수 있는 데이터

`datasets/store/`는 커밋되지 않아 이 워크트리에 없다. 본문은 dev 체크아웃에 63MB로 있다.

### 실제 회의 (경로와 건수만 적는다. 본문은 옮기지 않는다)

| 경로 | 회의 | 명제 | 종류별 |
|---|---|---|---|
| `datasets/store/server-candidates-211/raw/candidate_revisions.parquet` | **3** | **211** (271 판) | INSIGHT 75 · STATUS_REPORT 55 · ACTION_ITEM 51 · ISSUE 33 · DECISION 26 · QUESTION 16 · AGENDA 15 |
| `…/server-candidates-211/curated/…` | 3 | 211 | 같음. **본문 없음**(`structure_only`) |
| `…/server-candidates-211/curated/candidate_evidence.parquet` | 3 | 근거 606줄 | SUPPORTS 559 · REFUTES 39 · CONDITIONS 8. **명제→발화만. 명제→명제 아님** |
| `datasets/store/server-items-1032/raw/items.parquet` | **54** | **1032** | ACTION_ITEM 421 · OVERVIEW 354 · DECISION 257 (**3종 어휘**) |
| `datasets/store/server-items-370/curated/items.parquet` | 23 | 370 | ACTION_ITEM 149 · OVERVIEW 111 · DECISION 110 |
| `datasets/store/meetings-segments-2222/curated/labels.parquet` | 71 세션 / 2222 구간 | 라벨 4976 | **화행 라벨**(그 밖 1426 · 묻는다 931 · 답한다 726 · 제안한다 617 · 보고한다 577 · 문제를 든다 364 · 맡는다 169 · 짚어둔다 82 · 정한다 55 · 주제를 바꾼다 29). 명제 종류가 아니다 |

**실제 회의로 7종이 다 나오는 것은 `server-candidates-211` 하나뿐이고 회의가 3개다.**
그리고 **INSIGHT가 36%로 최다**다 — 정의가 가장 흐린 종류가 가장 많이 나온다.

### 합성 (본문 인용 가능)

| 경로 | 케이스 | 명제 | 종류별 |
|---|---|---|---|
| `datasets/samples/synthetic-live-power-226/expect/` | 226 | 316 | DECISION 68 · ACTION_ITEM 68 · ISSUE 45 · STATUS_REPORT 45 · INSIGHT 45 · QUESTION 45 |
| `datasets/samples/synthetic-meeting-edge-cases-27/` | 27 | 163 | ACTION_ITEM 34 · DECISION 32 · QUESTION 24 · STATUS_REPORT 24 · INSIGHT 20 · ISSUE 16 · AGENDA 13 |
| `datasets/samples/synthetic-meeting-proposal-cases-22/` | 22 | 100 | ACTION_ITEM 21 · DECISION 19 · QUESTION 19 · STATUS_REPORT 13 · ISSUE 11 · INSIGHT 9 · AGENDA 8 |
| `benchmarks/retrieval/resources/relation-retrieval-synthetic.json` | 11 노트 | 79 | ACTION_ITEM 22 · DECISION 19 · ISSUE 13 · INSIGHT 12 · STATUS_REPORT 9 · QUESTION 4 |
| `datasets/samples/synthetic-live-meetings-22/expect/` | 22 | 39 | DECISION 14 · ACTION_ITEM 10 · STATUS_REPORT 6 · ISSUE 3 · QUESTION 3 · AGENDA 3 |

## 3. 지금 데이터로 잴 수 있는 것

| 무엇 | 실제 데이터 | 합성 데이터 |
|---|---|---|
| **완전 일치 중복** | **가능.** `candidate_revisions.parquet`에 `note_id`·`unit_id`·`content_sha256`이 있어 같은 회의에서 `unit_id`는 다른데 해시가 같은 행을 센다. **의미 중복은 못 센다** — 임베딩 열이 없다. 참고로 같은 명제의 재진술은 이미 구분돼 있다(판 2 이상 60행, CORRECT 35 · AMEND 24 · RESOLVE 2) | 중복을 세는 축이 없다 |
| **하위 세부** | **불가.** store 전체에 명제↔명제 간선 파일이 없다 | **가능.** `relation-retrieval-synthetic.json`의 간선 30건 중 `IMPLEMENTS` 7건이 이 모양 |
| **관계 없는 고아 명제** | **불가.** 같은 이유 | **가능.** 79개 중 **31개(39%)**가 고아 |

**셋 중 둘은 합성 파일 하나에만 기댄다.** 그 파일은 스스로 「배선·흐름 확인용, 채택 판정 근거가
아니다」라고 적었다. 11노트·79명제·30간선은 판정 표본으로 쓸 크기가 아니다.

## 미확인

- PRO-48이 제안한 「종류 정의를 heymoa-ai 소유 설정 데이터로」의 **저장 위치**
- heymoa-server 코드는 읽지 않았다. PRD 인용으로만 안다
- 운영 RDS의 현재 명제 수. store의 3회의는 `heymoa-ontology 4e2f86a` 시점 스냅숏이다
- `datasets/store/`의 공개 회의 코퍼스(AMI·MeetingBank·TC39 등)에 **명제 라벨이 붙어 있는지**.
  파일 목록만 봤다
