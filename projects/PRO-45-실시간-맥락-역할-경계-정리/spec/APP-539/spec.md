# 취소 발화가 철회로 닫히게 — 인용 규칙 정정과 문턱 이동을 같은 자로 재기

> 끝나면 회의에서 "그건 취소하자"고 한 결정이 원장에서 `RETRACT`로 닫히고, 그 판정이 어느 쪽으로 얼마나 틀리는지(취소를 못 닫는 미발생, 유효한 결정을 닫는 남발)가 실제 회의 위에 재구성한 평가 셋으로 숫자로 남는다. 출력 문법·서버 계약·근거 역할 집합은 그대로다.

- 이슈: [APP-539](https://linear.app/minswon/issue/APP-539) — related [APP-554](https://linear.app/minswon/issue/APP-554)
- 프로젝트: [PRO-45 실시간 맥락 역할 경계 정리](https://linear.app/minswon/project/bca75b57-97c0-4b34-bf76-57f273cb89d8) — PRD 는 [PRO-33 실시간 회의 맥락 분류](../../../PRO-33-회의-중-맥락-연결/prd.md)
- 영향받는 서비스: heymoa-ai · heymoa-ontology(평가 데이터셋, 같은 이슈에서 만든다)
- 계약 변경: 없음
- 근거 계약·ADR: [APP-547 spec](../APP-547/spec.md) "AI 가 지키는 것" — 인용 role 표를 풀지 유지할지는 AI 이슈가 정한다 · [APP-554 spec](../APP-554/spec.md) — 앞 맥락 인용(`REFERENCES`)을 열었고 role 표는 그대로 두었다 · [APP-452 spec](../../../PRO-33-회의-중-맥락-연결/spec/APP-452/spec.md) — private 평가 프로토콜(프롬프트 해시 pin, 두 라벨판 + adjudication) · heymoa-ai `docs/llmops/eval.md` — 판정은 규칙이 먼저, 비율은 게이트가 아니라 회차 비교 숫자
- 읽은 문서: docs `origin/main @ a2441f4` · heymoa-ai `origin/pro-45/실시간-맥락-역할-경계-정리 @ 9d8372e7` · heymoa-ontology `main @ b15fcd5`
- 구현: heymoa-ai [PR #147](https://github.com/team-minswon/heymoa-ai/pull/147) · heymoa-ontology 브랜치 `data/app-539-retraction-cases` · 이해 자료는 heymoa-ai `docs/issues/APP-539-retraction-threshold/`(`plan.md`·`review.md`·`docs/eval.md`·`docs/walkthrough.md`)

## 문제

실시간 분류 모델은 기존 명제를 `REPLACE`·`CLOSE`·`CONFIRM` 세 모드로 바꾼다. `CLOSE`는 `derive_changes`에서 `RETRACT` 연산이 되고, 서버는 그것을 `CLOSED`·`RETRACTED`로 닫고 화면은 취소선을 긋는다. 배관은 끝까지 있다.

그런데 `RETRACT`가 원장에 거의 안 생긴다. 단일 호출을 채택할 때의 대조에서 1,455 delta 중 `RETRACT`가 0이었고(heymoa-ai `docs/issues/APP-452-context-classifier/adopting-single-call.md`), 이슈가 말하는 2026-09-01 대조에서는 취소 발화가 전부 내용 정정으로 처리됐다(그 대조의 산출물은 레포에 없다).

원인은 하나가 아니다. pro-45 코드에서 확인한 것이 둘이다.

| 원인 | 어디 | 무엇 |
|---|---|---|
| 모델이 `CLOSE`를 안 낸다 | `infrastructure/policies/prompts.yml` `live/context` | "명시적으로 철회·취소된 경우에만", "해결·완료는 REPLACE", "반대 의견만으로 CLOSE 안 함", 애매하면 CLOSE→REPLACE→CONFIRM 순. 취소 표현의 예가 없고, `CLOSE`에 어느 role 을 쓰라는 말도 없다 |
| **낸 `CLOSE`가 버려진다** | `domain/value_objects/change.py` `_CITATION_ROLES`, `application/services/live/derive_changes.py::_check_citations` | `RETRACT`만 허용 role 이 `{RETRACTS}`이고 다른 다섯 연산은 전부 `REFERENCES`를 허용한다. `_Citing.cite`가 모든 출력에 앞 맥락 참조를 `REFERENCES`로 붙이므로, 앞 맥락을 참조한 `CLOSE`는 `INVALID_EVIDENCE_ROLE`로 조용히 버려진다. 프롬프트는 "애매하면 SUPPORTS를 씁니다. 역할이 틀렸다고 항목이 버려지지는 않습니다"라고 적어 두었는데 `RETRACT`에는 거짓이다 |

둘째 원인은 APP-554가 앞 맥락 인용을 열면서 role 표를 그대로 두어 생긴 비대칭이다. APP-547이 "표를 풀지 유지할지는 AI 이슈가 정한다"고 넘긴 자리가 여기다.

지난 남발의 기록은 코드 주석 한 줄이다(`model_io/output.py`: `RETRACTS`를 enum 에서 지웠을 때 `CLOSE` 남발). 숫자는 없다. 그래서 문턱을 옮기려면 남발과 미발생을 같은 자로 먼저 재야 한다.

**잴 자가 없다.** public smoke 20건 중 취소는 `retraction` 1건이고 남발 음성 케이스는 0건이다(골든의 `forbiddenOperations`가 smoke 로 안 넘어간다). 회차 편차로 20건 중 10건이 회차마다 뒤집히고(`docs/issues/APP-554-live-inner-cleanup/docs/eval.md`) 다회차·다수결 장치가 없다. private adjudicated set 은 이 기기에 없고 프롬프트 해시가 바뀌면 pin 이 깨진다.

**실제 회의의 취소 표본은 얇다.** heymoa-ontology 의 실제 회의 두 데이터셋을 취소·번복류 표현으로 훑은 실측이다.

| 데이터셋 | 발화 | 넓은 패턴 | 좁은 패턴(취소·철회·번복·없던 걸로·안 하기로) | 그중 결정 취소로 읽히는 것 |
|---|---|---|---|---|
| `meetings-sessions-161` | 20,066 | 51 (32세션) | 11 (8세션) | 2~3 |
| `server-meeting-replay-sessions-61` (사람이 register 확정) | 16,304 | 35 (22세션) | 10 (7세션) | 같은 발화의 부분집합 |

나머지는 "주문을 취소하는 도구"처럼 대상이 결정이 아닌 오탐이다. 이슈의 열린 질문 "표본이 부족하면"은 부족하다로 답이 났다.

## 설계

```mermaid
flowchart LR
    R["실제 회의 취소 장면 2~3건<br/>(heymoa-ontology raw)"] --> D["재구성 데이터셋<br/>codex 가 브리프로 대본을 씀<br/>codex 1차 라벨 → 사람 판정"]
    D -->|경로 env| E["`test_retraction.py` (-m eval)<br/>replay 세션 → live classifier<br/>N회 다수결"]
    E --> M["미발생률 · 남발률 · 버려진 CLOSE 수<br/>JSON 한 줄"]
    M --> J{"판 셋을 같은 자로"}
    J --> B["기준선<br/>지금 규칙·지금 프롬프트"]
    J --> C["규칙 수정 판<br/>RETRACT 에 REFERENCES 허용"]
    J --> P["프롬프트 수정 판<br/>취소 예시 · RETRACTS 명시 · 거짓 문장 삭제"]
```

### 원인 둘을 갈라 잰다

한 회차에서 셋을 따로 센다. 모델이 낸 `CLOSE` 수(replay 출력의 원본 delta), `INVALID_EVIDENCE_ROLE`로 버려진 `CLOSE` 수(`drops[].reason`과 탈락의 `target_slot`), 원장에 남은 `RETRACT` 수(`deltas[].operation`). 버려짐이 0이 아니면 프롬프트 문턱을 만지기 전에 인용 규칙이 먼저다. 셋을 안 가르면 문턱을 내려도 숫자가 안 움직여 "프롬프트가 안 듣는다"로 오진한다.

### 인용 규칙

`RETRACT`의 인용 규칙을 다른 연산과 같은 모양으로 연다 — 허용 `{RETRACTS, REFERENCES}`, 필수 `RETRACTS` 하나 이상. `_CITATION_ROLES`의 한 줄이고, APP-547 표를 문장 그대로 고정한 `tests/unit/domain/test_operation_citations.py`를 같이 고친다. APP-547 spec 의 표는 "서버가 지금까지 거절하던 조합"의 기록이라 손대지 않고, 이 spec 이 그 표를 푼 자리임을 적는다. `SUPPORTS`는 허용하지 않는다 — 철회 근거가 아닌 줄로 닫는 것을 허용하면 남발 쪽 문이 열린다.

프롬프트의 거짓 문장("역할이 틀렸다고 항목이 버려지지는 않습니다")은 규칙과 같이 지운다. 규칙만 고치고 문장을 두면 `SUPPORTS`로 적은 `CLOSE`가 여전히 버려지는데 모델은 안 버려진다고 믿는다.

### 프롬프트

한 판에 변수 하나다. 규칙 수정 판을 잰 뒤 프롬프트 수정 판을 잰다. 바꾸는 것은 셋뿐이다.

- `CLOSE` 조건에 취소 표현의 예를 둔다. 예는 실제 표본에서 뽑은 표현(취소하자·엎자·접자·없던 걸로·안 하기로·번복)이고 지어내지 않는다. **보류·연기는 철회가 아니라고 같이 적는다** — 실제 표본에서 "보류"는 결정을 미루는 말이지 없던 것으로 하는 말이 아니었고, 평가 셋에서 음성 케이스로 두었다
- `CLOSE`에는 `RETRACTS`를 쓴다고 다시 적는다. 조인 커밋이 뺀 문장이다
- 거짓 문장을 지운다

구현은 이 셋으로 끝났다. 세 판의 숫자는 heymoa-ai `docs/issues/APP-539-retraction-threshold/docs/eval.md`에 있고, 프롬프트 판이 게이트(음성 남발 0, 미발생률이 기준선보다 작다)를 통과해 규칙·프롬프트 둘 다 남겼다. 원인은 규칙이 지배적이었다 — 기준선에서 모델이 낸 `CLOSE`의 대부분이 `INVALID_EVIDENCE_ROLE`로 버려졌고, 규칙만 열어도 미발생률이 크게 내려갔다. 프롬프트는 그 위에서 미발생을 더 줄였다.

"해결·완료는 REPLACE", "반대 의견만으로 CLOSE 안 함", 세 모드의 우선순위는 그대로다. 그 둘이 남발을 막던 문장이다. 프롬프트 정본은 레포의 `prompts.yml`이고 Langfuse 는 `scripts/register_prompts.py`로 올리는 사본이다. 버전은 본문 해시라 바꾸면 값이 바뀐다.

### 평가 데이터셋

heymoa-ontology 의 데이터셋 하나로 산다. 카드·스키마·`raw/` 규칙은 그 레포의 것을 따르고(`redistributable: false`, 원문은 `raw/`), **heymoa-ai 레포로 복사하지 않는다.** eval 은 경로 env 로 읽는다 — private set 의 `APP452_PRIVATE_EVAL_ROOT`와 같은 모양이다.

내용은 실제 회의 위의 재구성이다. 씨앗은 실제 취소 장면 2~3건과 실제 표본에서 뽑은 취소 표현 목록이다. codex 가 브리프를 받아 실제 회의 문맥(register 가 사람 확정된 `server-meeting-replay-sessions-61`의 세션)에 취소·번복 장면과 그와 헷갈리는 음성 장면(내용 정정·반대 의견·ISSUE 해결·ACTION_ITEM 완료·보류)을 재구성해 넣는다. 브리프는 heymoa-ai 의 `docs/llmops/golden-dataset-brief.md`와 같은 제약을 건다 — 우리 분류 프롬프트를 읽지 않는다. 기밀은 재구성으로 지운다. 발화별 기대는 `RETRACT` / `RETRACT 아님` 둘이고, 라벨은 heymoa-ontology 의 라벨 프롬프트 방식(우리 어휘를 안 쓰는 별도 표현)으로 codex 가 먼저 달고 사람이 판정한다(`annotation/adjudicate.py`).

만든 것은 heymoa-ontology `datasets/meetings-retraction-cases-60`이다 — 대본 8, 발화 240, 라벨 60(취소 20 / 음성 40). 라벨은 codex 가 대본 작성과 독립된 두 판(`p=1`·`p=2`)으로 달았고 작성자 의도와 60건 중 59건이 맞았다. **사람 판정은 아직이다.** 카드의 등급은 `silver`·`cross_model`이고, 사람이 `p=2`를 판정해 `human_single`로 올리는 것이 후속이다. 취소 표현 목록의 정본은 이 데이터셋 카드다.

게이트 통과선의 실측이 카드 "한계"에 기대는 것이 하나 있다. 대본의 결정 발화가 전부 같은 꼴("~하는 걸로 하죠")이라 실제 회의보다 쉬울 수 있고, 실제 취소 표본이 2~3건이라 그 차이를 이 데이터셋으로는 못 잰다.

**쪼개지 않고 이 이슈 안에서 만든다.** 사용자 결정이다. 코드는 heymoa-ai 의 APP 브랜치에, 데이터셋은 heymoa-ontology 의 데이터셋 폴더에 각각 커밋하고 PR 도 둘이다(heymoa-ai 는 `pro-45` 로, heymoa-ontology 는 그 레포의 규칙대로). 순서는 데이터셋 → 기준선 회차 → 규칙 → 프롬프트이고 plan 이 단계로 적는다.

### 측정 도구

`tests/evaluation/live_context/test_retraction.py`, `-m eval`. 데이터셋 경로 env(`APP539_RETRACTION_EVAL_ROOT`)가 없으면 private set 처럼 실패한다(건너뛰지 않는다). 세션을 `tests/replay`의 세션 모양으로 읽어 live classifier 에 돌리고, 세션마다 N회(`APP539_RETRACTION_ROUNDS`, 기본 5) 반복해 케이스마다 다수결로 판정한다. 결과 JSON 한 줄에 미발생률·남발률·낸 `CLOSE`·버려진 `CLOSE`·회차 사이 뒤집힌 케이스 수·모델·프롬프트 해시·코드 rev 를 남긴다. 판정은 결정적이고 judge 는 안 쓴다(`docs/llmops/eval.md` "규칙 기반이 기본").

판정의 갈래는 `retraction/judge.py`의 `Verdict`가 갖는다 — 양성은 적중·미발생·오표적·대상 없음, 음성은 남발·정상. 대상 없음(앞 주기가 결정을 안 만들어 닫을 것이 없음)은 미발생률의 분모에서 빠지고, 오표적(취소는 냈는데 다른 명제를 닫음)은 남발률에 합쳐 센다. 동점은 나쁜 쪽으로 기운다. 회차가 0이거나 호출이 하나라도 실패했거나 표가 빠진 케이스가 있으면 `Summary.complete`가 거짓이라 판정이 아니다 — 한 회차의 실패가 다수결에 묻혀 초록으로 보이는 것을 막는다. 발화 하나가 주기 하나가 되도록 세션 파일의 발화 간격을 배치 시간 문턱보다 넓게 두었다(plan "측정의 정의").

게이트는 둘이다. 음성 케이스의 남발 0(다수결). 미발생률은 기준선보다 작다. 남발이 더 나쁘다 — 닫힌 명제는 선별에서 빠져 다시 겨냥할 문법이 없어 사실상 영구이고, 살아남은 취소 결정은 다음 발화나 회의 뒤 분석이 고칠 여지가 있다.

```mermaid
sequenceDiagram
    participant M as 모델
    participant D as `derive_changes`
    participant L as 원장
    M->>D: CLOSE + RETRACTS(배치 줄) + references(앞 맥락 줄)
    Note over D: 지금: RETRACT 허용 role 이 {RETRACTS} 뿐<br/>references 가 REFERENCES 로 붙어 INVALID_EVIDENCE_ROLE
    D--xL: 버려짐 (drops 에만 남음)
    Note over D: 바꾼 뒤: {RETRACTS, REFERENCES} 허용, RETRACTS 필수
    D->>L: RETRACT
```

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| 이슈 문구대로 프롬프트 문턱만 옮긴다 | 낸 `CLOSE`가 인용 규칙에 버려지는 경로를 모른 채 남는다. 문턱을 내려도 원장 숫자가 안 움직여 오진한다 |
| `RETRACT`에 `SUPPORTS`까지 허용해 "애매하면 SUPPORTS"를 통과시킨다 | 철회 근거가 아닌 줄로 닫는 것을 허용한다. 남발 쪽 문을 여는 것이고 지난 남발이 그 방향이었다 |
| 규칙은 두고 프롬프트만 "CLOSE에는 RETRACTS만"으로 정정한다 | `references`로 붙는 `REFERENCES`가 여전히 `RETRACT`를 버린다. APP-554 뒤로 앞 맥락을 참조한 취소가 가장 흔한 모양이다 |
| 합성 대본만으로 평가 셋을 만든다 | 실제 회의 문맥이 없어 취소 표현과 전후 맥락의 분포가 우리 상상이 된다. 실제 장면이 2~3건뿐이라도 씨앗과 표현 목록은 실제에서 뽑는다 |
| public smoke 에 케이스를 더한다 | smoke 는 `forbiddenOperations`를 안 읽어 남발 음성 케이스를 못 표현하고, 회차 편차를 넘을 장치가 없다. 하네스를 고치면 이 이슈가 두 배가 된다 |
| 다회차·다수결을 eval 하네스 공용 기능으로 올린다 | APP-554가 후속으로 미룬 것이고 여기서 만들면 범위가 는다. 이 테스트 안의 인자로 두고, 공용화는 후속 |
| 실제 회의 데이터를 heymoa-ai 레포 fixture 로 복사한다 | 데이터셋 카드가 `redistributable: false`다. 경로 env 로 읽는 private set 의 모양을 그대로 쓴다 |
| 한 회차로 판정한다 | 20건 중 10건이 회차마다 뒤집힌 실측이 있다. 비율 차이를 못 가른다 |

## 범위 밖

- 근거 역할 집합(`RETRACTS` 자체)과 출력 스키마·서버 계약
- 세 모드 절의 재작성, 해결·완료→`REPLACE` 규칙, 반대 의견 규칙
- 화면(취소선은 있다), 사람이 직접 철회하는 경로
- 다회차 판정의 eval 하네스 공용화. 후속
- private adjudicated set 의 re-pin. 이 기기에 artifact 가 없다. 돌리는 날 프롬프트 해시를 다시 pin 하는 것이 먼저다

## 실패와 되돌리기

**감지.** 세 층이다.

- 규칙 — `test_operation_citations.py`가 새 표(RETRACT: 허용 `{RETRACTS, REFERENCES}`, 필수 `RETRACTS`)를 문장으로 고정한다. 골든에 "앞 맥락을 참조한 CLOSE 가 RETRACT 로 남는다" 케이스 하나를 더한다. 골든의 나머지 24건은 바이트까지 그대로여야 한다
- 측정 — 기준선 회차가 먼저 있어야 한다. 규칙 수정 판·프롬프트 수정 판의 JSON 을 기준선과 나란히 PR 본문과 `docs/issues/APP-539-*/docs/eval.md`에 적는다. 남발이 0 이 아니면 프롬프트 수정 판은 안 나간다
- 배포 뒤 — 원장의 `RETRACT` revision 수와 서버 `close_reason = RETRACTED` 수가 0 에서 움직이는지, APP-540 의 주기 기록에서 `drops[].reason = INVALID_EVIDENCE_ROLE`이 규칙 수정 뒤 줄었는지 본다

**감지하지 못하는 것.** 재구성 대본이 실제 발화 분포와 다른 것. 취소 표현 목록을 실제에서 뽑아 줄이지만 없애지는 못한다. 실제 회의 검증은 표본이 2~3건이라 통계가 아니라 참고다.

**구현하며 드러난 것.**

- **오표적이 남는다.** 프롬프트 판에서 양성 20 중 4가 취소는 냈는데 다른 명제를 닫았다. 대본 하나에 결정이 여럿이라 "그건"이 어느 것인지 갈리는 자리다. 남발률에 합쳐 세므로 규칙 판보다 남발률이 조금 오른 것처럼 보이지만 음성 케이스의 남발은 두 판 다 0이다. 대상 선택은 선별·렌더의 문제라 이 이슈 밖이고 후속이다
- **회차 편차가 크다.** 양성 20 중 16~17이 회차마다 뒤집힌다. 5회차 다수결로 가렸지만 넉넉하지 않다. 다음에 프롬프트를 만질 때는 회차나 케이스를 늘린다
- **음성 케이스는 `RETRACT`가 안 났다는 것만 본다.** 내용 정정이 `CORRECT`·`AMEND`로, 해결·완료가 `REPLACE`로 갔는지는 이 자로 안 잰다. 그것은 골든(`tests/fixtures/live_context/cases.yml`)의 몫이다
- **프롬프트 사본은 병합 뒤에 올린다.** `register_prompts.py --check`가 `live/context`의 갈림을 보고하는 상태로 병합한다. 병합 전에 Langfuse `production`을 바꾸면 pro-45 가 dev 로 가기 전에 운영 프롬프트가 먼저 바뀐다

**되돌리기.** 규칙 한 줄과 프롬프트 몇 줄이라 revert 가 싸다. 프롬프트는 Langfuse 재등록으로 되돌린다. 원장에 이미 들어간 `RETRACT`는 되돌리지 않는다 — 닫힌 명제를 다시 여는 연산이 없다. 그래서 남발 게이트가 0 이다.

**수용한 위험.** 실제 취소 표본이 얇아 재구성 케이스가 측정의 본체라는 것. 프롬프트 해시가 바뀌어 private gate 의 pin 이 깨진다는 것(이 기기엔 artifact 가 없다). APP-547 표를 우리가 푼다는 것(그 spec 이 AI 이슈에 넘긴 결정이다). 셋 다 사용자가 확인했다.

## 열린 질문

- [x] 재구성 데이터셋의 크기와 분포 — 취소 20 / 음성 40, 대본 8. 음성은 내용 정정 12 · 반대 의견 8 · ISSUE 해결 8 · ACTION_ITEM 완료 6 · 보류 6 이다("평가 데이터셋" 절)
- [x] 미발생률의 통과선 — 숫자로 박지 않는다. 기준선이 사실상 전부 미발생이라 "기준선보다 작다"는 아무 판이나 통과한다. 다음 판의 통과선은 **직전에 채택한 판의 미발생률 이하**이고, 채택한 판의 숫자는 heymoa-ai `docs/issues/APP-539-retraction-threshold/docs/eval.md`가 정본이다
- [x] 취소 표현 목록의 정본 자리 — heymoa-ontology `datasets/meetings-retraction-cases-60` 카드

## 성공 기준

- [x] 재구성 평가 셋에서 기준선(지금 규칙·지금 프롬프트)의 미발생률·남발률·버려진 `CLOSE` 수가 N회 다수결 숫자로 남는다 — heymoa-ai `docs/issues/APP-539-retraction-threshold/docs/eval.md`
- [x] 규칙 수정 판에서 버려진 `CLOSE` 수가 0 이다
- [x] 프롬프트 수정 판에서 음성 케이스의 남발이 0(다수결)이고 미발생률이 기준선보다 작다
- [x] 앞 맥락을 참조한 `CLOSE`가 골든에서 `RETRACT`로 남고, 나머지 골든 24건은 바이트까지 같다 — `retraction_with_reference`
- [x] `test_operation_citations.py`가 새 표를 고정하고 `_CITATION_ROLES`와 같다
- [x] pair 실시간 lane 에서 취소 발화가 `RETRACT` revision 을 만들고, 서버에서 그 명제가 `CLOSED`·`RETRACTED`다 — `tests/e2e/pair/test_live_lane.py`
- [x] 음성 케이스(내용 정정·해결된 ISSUE·완료된 ACTION_ITEM)에서 `RETRACT`가 안 난다. 어느 연산으로 갔는지는 골든이 본다("구현하며 드러난 것")
- [ ] 프롬프트 사본이 Langfuse `production`에 재등록되어 `register_prompts.py --check`가 통과한다 — **병합 뒤에 한다**("구현하며 드러난 것")
- [x] 검사 넷 통과. `tests/integration/test_chat_turn_runs.py`의 실패 하나는 pro-45 base 에서도 같은 실패라 이 이슈 밖이다

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-09-29, 250건 한도 정리).

- heymoa-ai [PR #147](https://github.com/team-minswon/heymoa-ai/pull/147) → `pro-45` squash `f4434dd4`(codex 5회차, 남은 P1·P2 0건). spec 반영은 docs #64(`a1b93f9`).
- 세 판의 요약(정본은 heymoa-ai `docs/issues/APP-539-retraction-threshold/docs/eval.md`): 기준선은 모델이 낸 `CLOSE` 71 중 68 이 버려졌다. 규칙 판은 버려짐 0·미발생률 0.40, 프롬프트 판은 미발생률 0.05, 음성 40건 남발 0.
- 후속 PR [#148](https://github.com/team-minswon/heymoa-ai/pull/148) → `pro-45` `78601730`. pro-45 통합 검증(server `836204ab` ↔ ai `f4434dd4`)에서 live lane 13건은 통과, chat lane 4건이 실패했다. APP-550 이 채팅 응답을 `202` + Valkey 턴 스트림으로 바꿨는데 pair 의 ai 에 Valkey 주소가 없었고 `test_chat_lane.py` 는 SSE 를 읽고 있었다. 턴 준비가 0.12초보다 느린 기기에서 늘 실패하던 취소 케이스도 같이 고쳤다. 제품 코드는 안 건드렸고 pair 17/17.
- 남은 것: Langfuse `production` 의 `live/context` 재등록(pro-45 가 dev 로 갈 때), 데이터셋 사람 판정(`silver` → `human_single`), heymoa-ontology 브랜치 `data/app-539-retraction-cases` 의 main 반영.

---

<!--
규약
- 날짜를 쓰지 않는다. git이 안다.
- 상태·담당·진행률을 쓰지 않는다. Linear이 정본이다.
- 계약 스키마를 베끼지 않고 가리킨다. 필드 목록뿐 아니라 식별자 형식과 정규식도 마찬가지다.
  무엇이 원본이고 무엇이 미러인지는 docs contracts/README.md 의 owner·source 표가 정한다.
- 검증한 적 없는 상수·임계·버전을 확정된 값처럼 적지 않는다. 코드 심볼을 가리킨다.
- 구현 코드 블록을 쓰지 않는다. 그건 plan과 코드의 몫이다.
- 절 제목은 명사구로 쓴다. 의문문으로 달지 않는다.
- 이 파일은 docs 레포의 projects/PRO-N-<이름>/spec/APP-nnn/spec.md 에 저장한다.
-->
