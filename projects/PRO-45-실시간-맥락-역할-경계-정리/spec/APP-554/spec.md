# 실시간 lane 안쪽 정리 — 계약 모양 교체, 인용 규칙 정리, 앞 맥락 인용 열기

> 이 설계가 끝나면 domain 과 application 에 서버 계약의 모양이 남지 않고, 인용 규칙은 우리 표 하나가 전부이며, 모델이 이번 배치의 명제를 앞 맥락 발화에 기대어 가리킬 수 있다. 명제를 뽑는 대상은 여전히 배치뿐이다.

- 이슈: [APP-554](https://linear.app/minswon/issue/APP-554)
- 프로젝트: [PRO-45 실시간 맥락 역할 경계 정리](../../)
- 영향받는 서비스: heymoa-ai
- 계약 변경: 없음
- 근거 계약·ADR: `contracts/specs/openapi3-server.yml` 의 `PUT /internal/v1/notes/{noteId}/transcript-analysis-runs/{runId}` (인용의 `role`·`segmentId`, `citations` 상한, REFERENCES 의 배치 범위 예외) · APP-543 spec "ai 가 지키는 것" · APP-547 spec "AI 가 지키는 것" · heymoa-ai `deploy/README.md` "되돌린 앱과의 호환"
- 읽은 문서: docs `origin/main @ 3446d87`

## 문제

APP-545 가 서버 계약의 모양을 어댑터 한 곳으로 몰아넣었지만 셋이 남았다. 아래는 heymoa-ai `pro-45` 브랜치(APP-545 squash 뒤)에서 읽은 사실이다.

**계약 모양이 안쪽에 남아 있다.** `application/dto/live_context.py` 의 `ClassificationSnapshot`·`CandidateHead`·`SnapshotSegment` 가 스냅샷 응답의 모양(`snapshot_key`, 후보의 `ordinal`·`last_evidence_sequence`·`ai_semantic_revision_count`)을 그대로 든다. 열여섯 파일이 이것을 쓴다. 계약에서 `snapshotKey` 와 `ordinal` 이 사라진 뒤에도 `server/live_mapping.to_snapshot` 이 본문 해시와 목록 순서로 자리 채움 값을 만들어 그 모양을 유지한다. 같은 이유로 port `LiveRuns.recover_run` 의 `expected_payload_hash` 인자, `PreparedApply.payload_hash`, 시도 원장(`persistence/live/rows.py`)의 `snapshot_key`·`payload_hash` 칸이 남아 있고 아무도 대조하지 않는다. 골든 fixture(`tests/fixtures/live_context/cases.yml`)와 eval 로더(`tests/evaluation/live_context/_case_contract/snapshot.py`)도 그 옛 모양으로 케이스를 적는다.

**서버가 넘긴 인용 규칙에 옛 우회가 남아 있다.** APP-547 로 서버는 연산별 인용 role 조합, RESOLVE 결과의 QUESTION 금지, AMEND·CORRECT 의 content 불변을 더 이상 거절하지 않고, 인용 개수 하한을 0 으로 내렸다. 우리 domain 의 `Operation.accepts_citations` 가 그 표를 이미 갖고 있으므로 표는 살아 있다. 그런데 `application/services/live/derive_changes._with_supports` 는 서버 규칙을 통과시키려고 CORRECT 의 REFUTES 줄로 SUPPORTS 를 지어내던 파생이고, 이제 서버가 안 보는데 우리가 모델이 내지 않은 인용을 만들어 원장에 넣는다.

**인용이 이번 배치 안 발화만 가리킨다.** `ModelInput.window`(앞 맥락)에 번호가 없고 `ModelInput.utterance_at` 이 `batch` 만 본다. 렌더(`agent/live/inputs/render.py`)는 앞 맥락을 번호 없는 문자열 목록으로 보내고, 출력 문법(`agent/live/model_io/output.py`)의 `line` enum 은 배치 줄 상한까지만 있다. 프롬프트 `live/context` 는 "WINDOW 는 번호가 없고 인용할 수 없습니다" 라고 말한다. 그래서 명제 하나의 근거는 그 판이 만들어진 배치 안 발화로 갇히고, 사용자는 "이 결정이 왜 나왔나" 를 앞선 발화까지 따라갈 수 없다. 서버는 APP-543 부터 `REFERENCES` 역할의 인용을 배치 앞 어느 발화든 받고(핸들러가 REFERENCES 는 `toSequence` 이하면 통과시키고 나머지 역할은 배치 안이어야 한다), 막고 있는 것은 우리 모델 입력과 문법뿐이다. APP-538 은 이것을 "묶음 밖 줄에 번호를 주지 않는다. 가리킬 자리를 여는 것은 후속" 으로 미뤄 두었다.

덧붙여 하나가 드러났다. APP-545 가 선별 명제에 근거 원문 `said`(`ShortlistedProposal.said`) 자리를 만들었지만, 그것을 채우는 곳도 렌더하는 곳도 없다(`services/live/retrieval.retrieve_proposals` 가 빈 튜플을 넣고 `render_model_input` 이 `content` 만 보낸다). 모델이 "다듬은 문장 대 실제 말" 을 대조하지 못하는 상태는 APP-538 이 잰 대로다.

## 설계

### 계약 모양 교체

`ClassificationSnapshot`·`CandidateHead`·`SnapshotSegment` 를 지우고 `application/dto/live/` 의 `Utterance`·`Proposal` 로 대체한다. 스냅샷 응답을 우리 말로 옮기는 자리는 `server/live_mapping` 하나이고, 거기서 `to_utterance`·`to_proposal` 로 바로 만든다. 스냅샷이 실어 오는 것 가운데 안쪽이 쓰는 값은 발화(식별자·sequence·본문·시각)와 명제(식별자·판·종류·상태·내용·태어난 sequence), 그리고 회의 상태(끝났는가, 최대 sequence, 경계, 배치 범위)뿐이다. 그 회의 상태는 `Utterance`·`Proposal` 이 아니라 스냅샷 한 장을 나타내는 작은 DTO 하나로 남기되 이름과 필드가 우리 말이어야 한다. 이름은 plan 이 정한다.

`snapshot_validation.py` 와 `live_dispatch/validation.py` 가 옛 모양의 불변식(예: 후보 `ordinal` 이 연속인가)을 검사하던 것은 그 필드와 함께 사라진다. 남는 불변식(배치 범위가 스냅샷 범위 안인가, 발화 sequence 가 오름차순인가)은 새 DTO 의 생성 시점에 붙는다.

골든 fixture 와 eval 로더의 케이스 입력 절을 새 모양으로 옮긴다. 이 단계는 순수 자리 옮김이라 **기대값은 바이트까지 같아야 한다**. 달라지면 옮기다 깨뜨린 것이다.

### 해시와 스냅샷 키 제거

`LiveRuns.recover_run` 의 `expected_payload_hash` 인자, `PreparedApply.payload_hash`, `ApplyRequestWriter.write` 가 돌려주던 해시를 지운다. "같은 runKey 에 다른 본문은 오지 않는다" 의 근거는 APP-543 spec 이 적은 대로 runKey 가 시도마다 새로 발급되고 본문이 만들어진 뒤의 재전송은 저장한 바이트를 그대로 보낸다는 것이고, 그 보장은 해시 비교가 아니라 우리 키 발급·재전송 테스트가 지킨다.

시도 원장의 `snapshot_key`·`payload_hash` 칸은 새 앱이 읽지 않되 지우지 않는다. 삭제는 다음 배포의 후속 마이그레이션이고 APP-522 와 같은 자리다. `tests/fixtures/live_context/payload_hash_v1.yml` 은 해시와 함께 사라진다.

구현에서 확정된 것 둘. 첫째, 0008 의 CHECK(`ck_live_attempt_payload_trio`·`ck_live_attempt_payload_by_status`)가 payload 가 있으면 두 칸도 있어야 한다고 묶어 두어서, 그대로 두면 새 앱의 PREPARED INSERT 가 막힌다. 마이그레이션 0012 가 그 검사를 payload 하나만 보게 바꾼다. 둘째, 칸을 비워 두면 배포가 실패해 앱만 되돌아갔을 때 옛 앱이 세 칸이 다 있어야 payload 로 보므로 미해결 attempt 를 회수하다 그 회의를 `BLOCKED_CONTRACT` 로 영구 차단한다. `deploy/README.md` "되돌린 앱과의 호환" 의 첫째·둘째 줄(틀어지면 영구히 남고, 삽입 자리에서 값을 쥐고 있다)에 해당하므로 새 앱은 두 칸에 payload 의 sha256 을 한 배포 동안 같이 쓴다(`persistence/live/statements.py::rollback_compat_columns`). 옛 앱은 값을 대조하지 않으므로 비어 있지만 않으면 된다.

### 인용 규칙

인용 role 표(`domain/value_objects/change._CITATION_ROLES`)는 그대로 둔다. 서버가 안 보는 지금 이 표가 유일한 검증이고, 표를 풀지 유지할지는 원장에 어떤 조합이 쌓이는지 볼 수 있어야 정할 수 있다. 그 관측은 APP-540 이 만든다. 표가 APP-547 spec "AI 가 지키는 것" 과 같은지는 단위 테스트 하나로 고정한다. 표를 바꾸는 날 그 테스트가 먼저 빨개져야 한다.

`_with_supports` 를 지운다. CORRECT 는 모델이 낸 인용 그대로 판정한다. 모델이 REFUTES 만 내면 표가 CORRECT 를 거절하고 그 항목은 `INVALID_EVIDENCE_ROLE` 로 버려진다. 지어내서 통과시키던 것을 버리는 쪽으로 바꾸는 것이고, 그 비율은 eval 이 잰다.

인용 개수 하한은 1 을 유지한다(`derive_changes._check_citations`). 근거 없는 명제를 원장에 넣지 않는 것은 제품 규칙이고, 서버가 하한을 0 으로 내린 것은 "AI 가 정한다" 이지 "없애라" 가 아니다.

### 앞 맥락 인용 — 번호 공간, 문법, 파생

원칙 하나가 나머지를 정한다. **명제를 뽑는 대상은 배치다.** 앞 맥락은 뽑는 대상이 아니라 두 가지에만 쓴다 — 배치 발화의 생략된 주어를 푸는 문맥, 그리고 이번 배치의 명제가 기대는 발화를 가리키는 참조. 앞 맥락 번호는 가리킬 자리를 열 뿐 뽑는 범위를 넓히지 않는다.

```mermaid
flowchart LR
    W["WINDOW<br/>앞 맥락 발화, 자기 번호 공간"] -->|references 만| C["Change 의 인용"]
    B["BATCH_LINES<br/>이번 배치 발화, 1..N"] -->|evidence, 모든 role| C
    C --> A["어댑터 build_apply_request<br/>REFERENCES 는 segmentId 로"]
    A --> S["서버: REFERENCES 는 toSequence 이하 어디든"]
```

**번호 공간.** 앞 맥락 발화도 렌더에서 번호를 받되 배치와 다른 배열, 다른 필드로 간다. 배치는 `BATCH_LINES` 의 `line`, 앞 맥락은 `WINDOW` 의 `line` 이고 둘 다 1 부터 시작한다. 같은 정수가 두 배열에 있어도 문법이 어느 배열의 번호인지를 필드로 가르므로 섞이지 않는다. `ModelInput` 이 두 번호 공간을 되돌리는 표가 된다(`utterance_at` 이 배치를, 새 메서드가 앞 맥락을).

**출력 문법.** `Create`·`Update` 에 `references` 배열을 더한다. 항목은 앞 맥락 번호 하나뿐이고 role 필드가 없다. 기존 `evidence` 는 그대로 배치 번호와 role 이다. 이 분리가 APP-543 spec 이 요구한 "배치 밖 줄을 SUPPORTS 류로 가리키는 것이 출력 문법에서 불가능" 을 만족시킨다. `evidence.line` 의 enum 은 배치 줄 상한(`ClassificationPolicy.max_batch_lines`)까지, `references.line` 의 enum 은 앞 맥락 줄 상한까지인데, 그 상한의 원본은 서버에 청하는 개수 `LiveContextPolicy.max_context_segments` 하나다 — 조립(`build_live_context_classifier`)이 그 값을 `ClassificationPolicy.max_window_lines` 로 넘겨 문법에 넣는다. 두 값을 따로 두면 정책 변경 하나로 모델이 본 줄을 가리킬 수 없게 되거나 없는 줄을 허용하게 된다(codex 리뷰가 잡았다). 둘 다 정책 상한이지 이번 cycle 의 실제 값이 아니므로 **스키마는 모든 cycle 에서 같고 프롬프트 캐시가 유지된다** — `model_io/output.py` 머리가 적은 그 원칙이다. `references` 의 `maxItems` 는 문법에 넣고, `evidence` 와 합쳐 서버 상한(`MAX_CITATIONS`)을 넘지 않는 것은 문법으로 못 적으므로 파생이 지킨다.

**파생.** `cite_lines` 가 `references` 를 앞 맥락 발화로 되돌려 `CitationRole.REFERENCES` 인용으로 만든다. `derive_changes` 는 인용 합계가 `MAX_CITATIONS` 를 넘으면 references 를 뒤에서부터 잘라 맞춘다 — 근거보다 참조가 약하고, 참조 하나 때문에 명제를 버리는 것이 손해이기 때문이다. 잘린 수는 `Derivation` 에 남겨 관측이 세게 한다. 앞 맥락 번호에 role 을 붙일 문법이 없으므로 `INVALID_LINE_SOURCE` drop 은 이론상 0 이어야 하고, 그것을 단위 테스트가 고정한다. 어댑터 `build_apply_request` 는 인용의 발화 식별자만 실으므로 바뀌지 않는다.

**앞 맥락의 범위.** 어느 발화가 앞 맥락에 들어가는지는 지금과 같다 — `inputs/context._window_utterances` 가 `ClassificationPolicy.max_window_tokens` 안에서 최근 것부터 담는다. 번호가 붙어 토큰이 조금 늘지만 예산 값은 이번에 안 바꾼다. 늘릴지는 eval 뒤에 정한다.

### 프롬프트 개선

프롬프트 `live/context`(`infrastructure/policies/prompts.yml`)는 이번 변경의 본체다. 문법과 렌더가 열어 주는 것을 모델이 옳게 쓰게 하는 것은 이 글이 정한다. 지금 프롬프트를 먼저 읽고, 무엇을 바꾸고 무엇을 일부러 안 바꾸는지를 가른다.

**지금 프롬프트의 구조.** 입력 셋(WINDOW·BATCH_LINES·candidates)의 뜻 → `analysis` 를 먼저 세 문장으로 쓰라는 지시 → "질문에 답하는 발화인가" 를 먼저 판정 → 무엇을 명제로 내는가(durable 판정, kind 별 부정 규칙, 완료 상태, 회의 진행 안내, 전사 오류) → `updates` 의 세 mode → `creates` 조건 → 근거 role 넷의 뜻. 사고 자리는 `analysis` 하나뿐이다(추론 강도가 없는 호출이라 `model_io/output.py` 가 그 자리를 배열 앞에 둔 이유가 그것이다). 형식 규칙 상당수는 이미 문법이 강제하고 있어 프롬프트에는 의미 규칙이 남아 있다.

**바꾸는 것 — 다섯 문장 자리.**

1. 입력 설명. "WINDOW 는 번호가 없고 인용할 수 없습니다" 를 "WINDOW 는 앞 맥락이고 번호가 있다. 명제를 뽑는 대상이 아니다. 두 가지에만 쓴다 — 생략된 주어를 풀 때, 그리고 이번 명제가 그 발화에 기대는 것을 `references` 로 표시할 때" 로 바꾼다. **뽑는 대상이 배치라는 문장이 먼저 온다.** 번호를 준 순간 모델은 거기서도 명제를 뽑으려 하고, 그것이 이 변경의 첫째 위험이다.
2. `analysis` 의 둘째 문장에 한 절을 더한다. 각 명제가 candidates 의 무엇과 같은가에 이어 "그 명제가 WINDOW 의 어느 줄에 기대는가, 기대지 않으면 없다고 적는다". `references` 를 사후 장식이 아니라 판단의 결과로 만드는 자리다. 셋째 문장(갈아끼움·닫음·재확인)은 그대로다.
3. 근거 절에 `references` 항목을 더한다. 뜻은 "이 명제의 content 가 그 앞 발화 없이는 완전하지 않다" 이다. 드는 경우를 셋만 적는다 — 생략된 주어나 지시어를 그 발화가 준다, 그 발화가 정한 조건·수치·대상을 이번 발화가 이어받는다, 이번 발화가 그 발화의 내용을 뒤집거나 확인하는데 그 내용이 candidates 에 없다. 안 드는 경우를 하나 적는다 — 같은 주제라는 이유만으로는 안 단다. 그리고 "없으면 비운다. 억지로 채우는 것보다 비는 편이 낫다" 를 분석 프롬프트(`analysis/overview`)와 같은 말로 적는다.
4. 근거 절의 첫 문장 "근거는 이번 BATCH_LINES 만 가리킵니다" 는 그대로 두되 `evidence` 를 명시한다. 이 문장이 references 의 도입으로 흔들리면 안 된다. 상한은 문법이 갖고 있으므로 숫자를 적지 않는다.
5. CORRECT 파생 제거에 맞춰 "정정하는 발화는 새 내용의 SUPPORTS 와 무엇을 뒤집는지의 REFUTES 를 함께 냅니다" 를 유지하고, "같은 BATCH line 하나가 두 역할을 동시에 맡을 수 있습니다" 를 그 바로 뒤에 붙여 둘이 한 쌍으로 읽히게 한다. 지금은 두 문장이 떨어져 있어 모델이 REFUTES 만 내는 경우가 있었고, 그동안은 파생이 메웠다. 파생을 지우면 이 문장이 그 일을 대신해야 한다.

**바꾸지 않는 것.** durable 판정 규칙, kind 별 부정 규칙, 완료 상태 규칙, `updates` 의 mode 선택 규칙, "질문에 답하는 발화인가" 우선 판정. 이것들은 이번 변경과 무관하고, 한 번에 한 변수만 움직여야 eval 의 차이를 references 에 귀속할 수 있다. CLOSE 의 철회 조건은 APP-539 가 만진다.

**프롬프트 길이.** 더하는 것은 위 다섯 자리의 문장이고 빼는 것은 없다. 늘어난 토큰은 system 프롬프트라 캐시에 얹힌다. 프롬프트 판은 본문의 SHA(`ResolvedPrompt.version`)이므로 바꾸는 순간 캐시 키가 한 번 바뀌고 그 뒤로 다시 유지된다.

**출력 문법의 설명 문구.** `references.line` 의 `description` 에 "WINDOW 의 번호입니다" 한 줄을 둔다. `evidence.line` 이 "BATCH_LINES 의 번호입니다" 를 두는 것과 짝이다. 나머지 설명은 지금처럼 프롬프트에만 둔다(같은 말을 두 곳에 두지 않는 원칙, `model_io/output.py`).

**바꾸지 않기로 검토한 개선.** 리서치 리포의 live agent flow 재설계(heymoa-ontology `docs/superpowers/specs/2026-08-25-live-agent-flow-redesign.md` 7절·8절)가 제안한 둘 — 문법이 강제하는 규칙을 프롬프트에서 걷어 약 절반으로 줄이는 것, 명제마다 durable 판정 주석(`durable`·`violates`)을 content 뒤에 붙여 생성 억제를 검증 문제로 바꾸는 것 — 은 이번에 넣지 않는다. 둘 다 프롬프트 행동을 크게 바꾸므로 references 와 같은 회차에 넣으면 eval 차이를 어디에 귀속할지 모른다. 두 제안은 "검토한 다른 안" 에 적고 후속으로 남긴다.

### 골든과 eval

**골든**(`tests/unit/infrastructure/agent/live/test_golden.py`, 케이스는 `tests/fixtures/live_context/cases.yml`)은 모델을 부르지 않고 우리 해석·파생 규칙을 고정한다. 두 단계로 움직인다. 계약 모양 교체 뒤에는 기대값이 바이트까지 같아야 하고, 앞 맥락 인용을 연 뒤에는 앞 맥락이 근거인 케이스의 기대값에 `REFERENCES` 인용이 들어가며 나머지 케이스는 그대로다. 어느 케이스가 앞 맥락에 기대는지는 케이스를 열어 세고 plan 에 목록으로 적는다. 케이스마다 무엇이 왜 나아졌는지를 fixture 의 케이스 설명에 남긴다.

**eval**(`tests/evaluation/live_context`, 과금)은 실제 모델이 references 를 옳게 쓰는지를 잰다. 지금 지표(`matching.MatchReport` 의 지원 단위 회수율, 지원 안 되는 단위 수, 규칙 위반 수)는 그대로 두고 셋을 더한다.

| 지표 | 무엇 | 어디서 |
|---|---|---|
| references 비율 | 변경 하나당 references 수의 분포와, references 가 하나라도 있는 변경의 비율 | public smoke 와 private adjudicated set 둘 다 |
| references 정확도 | 판정된 케이스에서 명제가 실제로 기대는 앞 맥락 발화를 가리켰는가 | private adjudicated set. 주석에 "기대는 앞 맥락 줄" 이 없으면 이 지표는 못 재고 열린 질문으로 남는다 |
| 잘린 references 수 | 인용 합계 상한 때문에 파생이 자른 수 | `Derivation` 의 새 필드를 관측이 셈 |

기준선은 references 를 열기 전 프롬프트로 같은 케이스를 돌린 값이다. 열기 전과 뒤를 같은 회차에 돌려 두 숫자를 나란히 남긴다. 게이트는 기존 규칙(회수율·위반)이 지고, references 비율·정확도는 회차끼리 비교하는 숫자로만 둔다 — `docs/llmops/eval.md` 가 정한 "게이트와 숫자를 갈라 놓는다" 그대로다.

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| 앞 맥락 인용을 열지 않고 `max_window_tokens` 만 늘린다 | 넓혀도 모델이 가리킬 문법이 없다. 번호 없는 앞 맥락은 주어 복원에만 쓰이고 인용에 안 남는다 |
| 앞 맥락 발화에 모든 role 을 허용한다 | 서버가 REFERENCES 외 role 을 배치 안으로 제한한다. 풀려면 서버 이슈가 필요하고, "명제를 뽑는 대상은 배치" 원칙과도 어긋난다. eval 에서 REFERENCES 로는 부족하다는 숫자가 나오면 그때 연다 |
| 앞 맥락 번호를 배치 번호와 한 공간에 둔다(음수나 이어 붙인 번호) | 배치 밖 줄에 SUPPORTS 를 다는 것이 문법에서 가능해진다. APP-543 spec 이 요구한 "문법에서 불가능" 을 어긴다 |
| `evidence` 에 role `REFERENCES` 를 더하고 line 을 두 공간에 걸친다 | 위와 같다. 역할로 막는 것은 사후 거절이고, 걸리면 항목이 죽는다 |
| 인용 합계가 상한을 넘으면 항목을 버린다 | 참조 하나 때문에 명제를 잃는다. 참조는 근거보다 약하므로 참조를 자르는 편이 손해가 작다 |
| 근거 원문 `said` 도 이번에 번호를 준다 | `said` 는 배치보다 훨씬 앞의 발화라 화면이 어디에 그릴지 web 이 먼저 정해야 하고, 지금은 채우는 배관 자체가 없다. 먼저 앞 맥락으로 references 남발률을 재는 것이 순서다 |
| 인용 하한을 서버와 같이 0 으로 내린다 | 근거 없는 명제를 원장에 넣지 않는 것은 제품 규칙이다. 서버가 안 본다고 우리가 버릴 이유가 없다 |
| 인용 role 표를 이번에 푼다 | 풀면 원장에 어떤 조합이 쌓이는지 볼 수단이 먼저 있어야 한다. APP-540 뒤 |
| 프롬프트에서 문법이 강제하는 규칙을 같이 걷어낸다(재설계 7절) | 한 회차에 두 변수를 움직이면 eval 차이를 귀속할 수 없다. 후속 |
| 명제마다 durable 판정 주석을 붙인다(재설계 8-0절) | 출력 모양이 바뀌어 골든·eval·파생이 모두 움직인다. 후속 |
| `ClassificationSnapshot` 을 남기고 필드만 지운다 | 이름이 계약 개념이고 열여섯 파일이 그 이름을 부른다. 필드만 지우면 자리 채움이 다른 필드로 옮겨갈 뿐이다 |

## 범위 밖

- 명제 간 관계(`derivedFrom` 같은 링크)와 준거 문장. 계약이 움직이며 다음 프로젝트다.
- 앞 맥락 발화에 REFERENCES 외 role 허용. 서버 이슈가 필요하며 eval 결과 뒤에 정한다.
- 근거 원문 `said` 채우기와 렌더. 배관이 없다는 사실만 여기 적고, 어느 이슈가 받을지는 열린 질문이다.
- 선별 목록 기록. APP-540.
- CLOSE 의 철회 조건. APP-539.
- 시도 원장의 `snapshot_key`·`payload_hash` 칸 삭제. 다음 배포의 후속 마이그레이션(APP-522 자리).
- 프롬프트 축소와 판정 주석. "검토한 다른 안" 의 두 제안.

## 실패와 되돌리기

**감지.** 세 층이다. 계약 모양 교체는 골든 22건의 기대값 바이트 동등으로, 파생·문법은 단위 테스트(`INVALID_LINE_SOURCE` 가 0 인 것, 합계 상한 자르기, `_with_supports` 없이 CORRECT 가 REFUTES+SUPPORTS 를 요구하는 것)로, 서버와의 왕복은 pair 실시간 lane(앞 맥락을 REFERENCES 로 인용한 apply 가 받아들여지는 것)으로 본다. 모델 행동은 eval 이 references 비율·정확도로 본다. 배포 뒤에는 drop 사유 분포에서 `INVALID_EVIDENCE_ROLE` 이 늘었는지(CORRECT 파생 제거의 대가), 서버 `rejection_reason` 에 `CITATION_SEQUENCE_OUT_OF_BATCH`·`CITATION_COUNT_INVALID` 가 새로 생기는지 본다.

**감지 못 할 가능성.** 모델이 references 를 그럴듯하지만 틀린 발화에 다는 것은 골든도 pair 도 못 잡고 private adjudicated set 에 "기대는 앞 맥락 줄" 주석이 있어야 잡힌다. 그 주석이 없으면 이 위험은 숫자 없이 받는 것이 된다. 열린 질문에 둔다.

**되돌리기.** 계약은 바뀌지 않으므로 코드 revert 로 끝난다. 원장은 마이그레이션 0012 가 CHECK 만 풀었고 새 앱이 두 칸을 계속 채우므로 옛 앱이 새 행을 읽어도 막히지 않고, downgrade 도 그 행들이 옛 검사를 만족해 통과한다. 그 사이 원장에 들어간 REFERENCES 인용은 남는데, 서버가 정상으로 받은 값이라 지울 것이 아니다. 프롬프트 판이 바뀌었다 돌아오면 캐시 키가 두 번 바뀌는 것뿐이다.

**구현하며 드러난 것.** 불변식 검사를 `LiveSnapshot` 생성 시점으로 옮기면서 서버 경로의 번역이 빠져, 서버 응답이 불변식을 어기면 `ValueError` 가 dispatch 를 뚫고 나가는 판이 한 커밋 동안 있었다. 어댑터 `to_snapshot` 이 `LiveContractError` 로 옮기게 고쳤고, 하네스 규칙(기준선 4)에 "안쪽 타입의 불변식 오류도 어댑터가 옮긴다" 를 적었다. public smoke 는 이 이슈 전부터 5건이 실패하는 상태였고 추론 없는 모델에서 케이스 열 곳이 회차마다 뒤집힌다 — 게이트 판정은 "기준선보다 나빠지지 않는다" 로만 봤다(`docs/eval.md`).

**받는 위험.** 셋을 사용자가 받기로 했다. 프롬프트 변경으로 모델 행동이 달라질 수 있고 그것은 eval 로만 잡힌다. CORRECT 파생을 지우면 REFUTES 만 낸 정정이 버려져 정정 누락이 잠깐 늘 수 있고, 그 비율은 eval 이 재며 프롬프트 5번 문장이 메운다. 인용 합계 상한을 references 자르기로 맞추므로 참조가 일부 사라질 수 있고, 잘린 수를 관측이 센다.

## 열린 질문

- [x] private adjudicated set 의 단위 주석에 "기대는 앞 맥락 줄" 이 있는가 — **없다.** references 정확도는 못 쟀고 비율·분포·잘린 수만 남겼다(`docs/eval.md`). 승인 artifact 자체가 구현 기기에 없어 private set 은 이번 회차에 못 돌렸다. 정확도를 재려면 주석 추가와 artifact 재승인이 먼저다.
- [x] 골든 22건 중 앞 맥락이 근거인 케이스 — 3건(`omitted_subject`·`added_condition`·`explicit_reaffirmation`)에 참조를 더했고, `window_reference_is_references_only`·`references_trimmed_over_cap` 2건을 신설해 24건이다.
- [ ] 근거 원문 `said` 의 배관을 어느 이슈가 받는가. 이 이슈는 안 했고 APP-540 이 받는 것을 기본으로 둔다. 확정은 540 spec 에서.
- [x] 앞 맥락 줄 상한 — 따로 정하지 않는다. `LiveContextPolicy.max_context_segments` 가 원본이고 조립이 문법까지 넘긴다("출력 문법" 절).
- [ ] public smoke 가 한 회차 판정이라 추론 없는 모델에서 케이스 열 곳이 회차마다 뒤집힌다. 다수결이나 회차 평균으로 바꿀지는 별도 이슈.

## 성공 기준

판정 명령과 결과는 heymoa-ai PR #144 본문과 `docs/issues/APP-554-live-inner-cleanup/artifact.html` 에 있다.

- [x] 계약 이름(`snapshot_key`·`ordinal`·`expected_payload_hash`·`ai_semantic_revision_count`)이 domain·application 에 없고 `application/dto/live_context.py` 가 사라졌다. **부분** — 회의 뒤 분석 lane 의 `CandidateLedger.snapshot_key`(범위 밖), 모델 출력 자리 번호 `output_ordinal`·`result_ordinal`(우리 개념), `Proposal.last_evidence_sequence`(식별자 축이 씀)는 남는다.
- [x] 계약 모양 교체 커밋 뒤 골든 22 건의 기대값이 바이트까지 같다.
- [x] `_with_supports` 없음, CORRECT 판정 둘(단위 테스트).
- [x] `_CITATION_ROLES` 가 APP-547 spec 표와 같다 — 표를 문장으로 옮긴 술어와 role 부분집합 31 × 연산 6 을 전부 대조.
- [x] `INVALID_LINE_SOURCE` 0 건.
- [x] 합계 초과 시 references 만 잘리고 명제는 남는다(단위 + 골든).
- [x] 앞 맥락 골든 4 건에 REFERENCES, 나머지는 그대로.
- [x] pair — 서버 `836204ab` 에서 REFERENCES 인용 apply 가 APPLIED, 거절 0. 검사는 인용 → 변경 → run 을 따라가 그 발화의 sequence 를 덮는 run 에 귀속시킨다.
- [x] eval — public smoke 5회차(이슈 전 5건 실패, 후 5·6건, references 20~29%). 기준선보다 나빠지지 않았다. 정확도는 주석이 없어 못 쟀다.
- [x] 검사 넷 — `test_chat_turn_runs` 취소 타이밍 1건은 pro-45 기준 브랜치에서도 실패하는 채팅 lane 결함이고 이 이슈와 무관하다.

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-09-29, 250건 한도 정리).

- heymoa-ai [PR #144](https://github.com/team-minswon/heymoa-ai/pull/144) → `pro-45` squash `546101c0`. spec 수정은 docs #62(`bc5559e`). codex 8회차(전체 3, 증분 5), 기록은 heymoa-ai `docs/issues/APP-554-live-inner-cleanup/{review.md,docs/eval.md}`.
- 완료 기준 중 부분: 계약 이름은 domain·application 에서 0건이지만 `output_ordinal` 같은 우리 개념과 회의 뒤 분석 lane 의 `CandidateLedger.snapshot_key`(범위 밖)는 남았다.
- 후속으로 남긴 것: `LiveSnapshot` 파생 필드 property 화, `dto/live/` 하위 폴더, 원장 두 칸 삭제 마이그레이션, public smoke 한 회차 게이트, `_Classified` 의 죽은 시각, `said` 배관([APP-540](../APP-540/spec.md) 이 받음), 채팅 lane 취소 타이밍.

### 앞선 격리 — [APP-545](https://linear.app/minswon/issue/APP-545)

- 서버 apply 계약의 줄 번호·구간 종류(`LineSource`)·offset·렌더 해시(`RenderedLine`)와 모델이 낸 적 없는 `context_anchors` 가 domain·application 에 앉아 있던 것을 어댑터 안으로 옮겼다. `lint-imports` 는 import 방향이 맞아 이 누수를 못 잡는다.
- 옮기기만 하는 리팩터링이라 회귀 판정은 「같은 입력의 나가는 apply payload 가 바이트까지 같다」 하나로 뒀다. 계약·payload·모델 출력 스키마·프롬프트·저장 구조는 바꾸지 않았다.
- 버린 항목의 `lane`·`index`·`target` 을 정당화하던 「updates drop 은 후보에 표시」 요구는 server spec·PRD·서버 코드 어디에도 없었다(2026-09-02 확인). 남길지는 APP-540 이 정했다.
- heymoa-ai [PR #143](https://github.com/team-minswon/heymoa-ai/pull/143), `181c2866`. 남은 계약 모양은 이 spec(APP-554)이 걷어냈다.

