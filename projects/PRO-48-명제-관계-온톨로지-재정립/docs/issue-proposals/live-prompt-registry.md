# Live 명제 정의 registry와 프롬프트 조립 참고 설계

> **현재 상태** — 기준 heymoa-ai `origin/dev` @ `7e88aa35` (2026-10-03).
>
> - **운영에는 아직 안 들어감.** 종류(kind) 정의를 자료로 관리하고 역할별 템플릿을 조립하는 registry·compiler는 제품 코드에 없다. 운영 프롬프트는 여전히 `prompts.yml`의 긴 문자열(`live/context`)과 Langfuse 원격 본문이다.
> - **실험 후보로만 있음.** APP-600이 `benchmarks/experiment/candidates/app-600/`에 compiled prompt·output schema·한국어 rubric을 동결해 두었다. 단계는 `design_review`이고 운영 채택 기록은 없다.
> - **전제가 약해졌다.** APP-600 측정에서 종류 정의를 고쳐 종류 충돌을 8.4%→4.7%로 줄였지만 사람이 손댈 양은 줄지 않았다(24쌍 9–5, p=0.42). 「종류 정의를 더 고치는 것은 지렛대가 아니다」로 결론냈다. 이 설계의 폐기 여부는 미확인.
>
> 관련: APP-600(Done), APP-773(추출·정밀 판정 2단계, In Progress).

소속 lane: APP-600 Live. 명제 registry·프롬프트 조립·의미 기준을 이 lane에서 구현·검증한다.
이 문서는 기술별 참고 설계다. 별도 이슈나 구현 브랜치가 아니다. 실험은 소속 lane 구현 브랜치에서 config·run ID로 구분한다.

갱신: 2026-10-03

상태: **참고 설계·운영 미구현·실험 후보만 동결**. 기존 구조의 존재를 품질 증거로 취급하지 않는다.
공통 연구·평가 기준은 [요구사항 검토](../research/requirements-review.md), 호출 역할은 [생성·연결 분리안](live-generation-linking.md)을 따른다.

## 관측한 문제

결론: 한 문자열에 정의·제외·동일성·상태 규칙이 섞여 있어, 무엇이 바뀌었는지 버전으로 추적할 수 없다.

현재 실시간 분류 프롬프트(`live/context`)는 추출, 제외, kind 판정, 동일성, 질문 해소, 상태 변경, 인용을 하나의 긴 문자열에 담는다. 2026-09-14에는 `src/heymoa/infrastructure/policies/prompts.yml` 56~167행에서 확인했다. 2026-10-03 dev에서는 `live/context`가 575행부터 시작한다(줄 번호는 바뀌었다).

09-14 확인 내용:

- 78~92행은 미채택 제안·미발생 위험·반대·가설을 항목에서 제외했다. 이것은 생성 모델의 한계가 아니라 프롬프트가 의도적으로 만드는 정보 손실이다.
- 94~107행의 kind 정의와 125~137행의 동일성·상태 규칙은 서로 영향을 주지만, 개별 버전과 판정 자료 연결이 없었다.
- 예: 「종류가 다르면 같은 명제가 아니다」는 동일성 정책이다. 표현 지침이 아니다.

필요한 사건까지 남기려면 프롬프트 문장만 늘리기 전에 보존 대상과 승인 기억을 구분해야 한다.

09-14 이후 바뀐 것:

| 무엇 | 2026-10-03 상태 | 근거 |
|---|---|---|
| 정의가 놓인 곳 | 한 곳이 아니다. 분류 프롬프트(`live/context`), 정밀 판정 프롬프트(`live/precision`), Jev 판정 기준(`live.yml` `judge.criteria`, 종류마다 `label`·`holds`·`not_holds`)에 나뉘어 있다. 회의 평가 루브릭은 `live.yml`의 DECISION 정의를 정본으로 붙인다 | `src/heymoa/infrastructure/policies/live.yml`, APP-781 artifact |
| 호출 구조 | 추출 호출 뒤에 결정·할 일·현안만 다시 보는 정밀 판정 호출이 붙었다 | APP-773, `live.yml` `precision_judge` |
| 안건 | 회의 앞부분 15발화 밖의 AGENDA는 코드가 버린다 (`AGENDA_OUT_OF_WINDOW`) | `live.yml` `agenda_window_utterances`, heymoa-ai `docs/decisions/2026-09-10-agenda-is-user-set-topics-are-summary-output.md` |

종류 정의는 여전히 `ProposalKind` enum(일곱 kind: AGENDA·DECISION·ACTION_ITEM·ISSUE·QUESTION·STATUS_REPORT·INSIGHT)이다 (`src/heymoa/domain/value_objects/proposal.py`). 프롬프트 로더의 `ResolvedPrompt.version`은 실제 본문의 hash를 남긴다 (`src/heymoa/infrastructure/llm/prompts.py`). 그러나 본문 hash만으로는 어느 정의·반례·역할 계약이 변했는지 알 수 없다. 현재 경로가 있다는 사실은 정의 일관성이나 생성 품질이 검증됐다는 뜻이 아니다.

## APP-600이 정의에 대해 잰 것

이 절은 09-14 이후 추가했다. 출처는 heymoa-ai `docs/issues/APP-600-live-proposition-retrieval/README.md`와 `decision-kind-definitions.md`다.

- 골든의 `ISSUE`·`INSIGHT`·`STATUS_REPORT` 23건을 읽으니, 갈리는 축은 「발화가 무엇을 근거로 삼는가」 하나였다. 지금 잘못 돌고 있으면 ISSUE, 이번에 재 봤으면 INSIGHT, 이미 한 것의 결과면 STATUS_REPORT다 (2026-09-19).
- 종류 오류의 62%가 두 쌍(`INSIGHT`↔`ISSUE` 35%, `INSIGHT`↔`STATUS_REPORT` 27%)에 몰려 있었다.
- 정의를 고쳐 다시 재니 종류 오류 1.9 중 고칠 수 있던 몫은 0.13이었다. 손댈 명제는 7.50→7.08, 케이스별 3–2(무 3), p=1.000으로 가르지 못했다.
- 결론: 물음은 「이 명제를 어느 종류로 부를까」가 아니라 「이 명제를 만들어야 하나」다.

이 결과는 registry로 정의를 정교하게 관리해도 사람이 손댈 양은 줄지 않을 수 있다는 반례다. 다만 registry의 다른 목적(변경 추적·대조쌍 연결)까지 부정하지는 않는다.

## 목표와 변경 범위

정의·채택 조건·제외 조건·양성 예시·반례·최소 대조쌍을 kind별 자료로 관리하고 역할별 템플릿을 조립한다.

- 모든 kind를 위한 거대한 규칙 실행 언어는 만들지 않는다.
- 첫 구현은 타입 검증되는 YAML 자료와 명시적 조립 함수로 제한한다.
- 동일성·관계·상태 전이는 별도 정의로 두고, kind 자료에서는 그 ID만 참조한다.
- 발화가 무엇을 말했다는 사건의 보존과 프로젝트 기억으로 승인할 조건을 분리한다.

## 설정 예시

아래는 **제안 형식과 합성 예시**다. 운영 kind나 계약이 확정됐다는 뜻이 아니다. `source_id`는 학습·개발용 예시 원본을 추적하며, 평가 holdout ID를 참조할 수 없다.

```yaml
registry_version: proposal-semantics-draft-1
schema_contract: current-proposal-kind
kinds:
  DECISION:
    definition: 회의 참여자가 특정 방침을 채택했다고 확인되는 명제
    inclusion:
      - 방침의 대상과 채택 발화가 식별된다
      - 채택에 붙은 조건과 유보를 함께 보존한다
    exclusion:
      - 제안만 있고 채택 근거가 없다
      - 기존 결정에 대한 개인의 반대만 있다
    identity_rule_ref: decision-subject-scope
    state_rule_ref: decision-revision-retraction
    positive_examples:
      - source_id: synthetic-dev-decision-01
        transcript: 조건부로 정하죠. QA가 통과하면 금요일에 결제 API를 배포합니다.
        expected: QA가 통과하면 금요일에 결제 API를 배포한다.
        rationale: 채택과 조건이 함께 확인된다
    negative_examples:
      - source_id: synthetic-dev-decision-02
        transcript: 금요일에 배포하면 어떨까요?
        excluded_as: DECISION
        preservation: 제안 사건으로 보존할지는 사건 정책에서 정한다
    contrast_examples:
      - source_ids: [synthetic-dev-decision-02, synthetic-dev-decision-03]
        changed_span: 좋아요. 금요일에 배포합시다.
        expected_difference: 제안에서 채택 근거가 있는 결정으로 바뀐다
```

참고로 지금 운영에서 이 자리에 가장 가까운 자료는 Jev 판정 기준이다. DECISION의 `holds`는 「참석자가 과제·제품의 방향·방법·범위를 고르거나 받아들였다」이고, `not_holds`는 회의 운영 안내·이미 정해진 일정 안내·받아들이는 말 없는 남의 제안 등이다 (`live.yml` `judge.criteria.DECISION`). 예시·반례·대조쌍 필드는 없다.

나머지 kind에도 같은 필드를 채운다. 빈 정의를 기본값으로 대체하지 않는다. 경계 사례는 아래와 같다.

| kind | 경계 사례 |
|---|---|
| ACTION_ITEM | 담당 미상 |
| QUESTION | 부분 답변 |
| ISSUE | 미래 위험 |
| STATUS_REPORT | 미확인 결과 |
| INSIGHT | 일반 지식 |
| AGENDA | 주제 군집 (안건은 틀이고 주제는 요약 산출물이다 — 위 2026-09-10 결정) |

- 기존 제외 조건을 모두 유지하는 팔과 사건을 보존하는 팔은 별도 실험으로 비교한다.
- 새 사건 kind가 필요하면 개념과 저장·표시 정책을 먼저 합의한다. 그다음 APP-600의 enum 변경과 APP-606·APP-607의 수신·표시 변경으로 잇는다.

## 조립 구조

**아직 구현 안 됨 (운영).** 실험 쪽에는 조건별 프롬프트를 compile·hash하는 API를 lane 중립 등록부로 분리했다는 기록이 있다 (`benchmarks/experiment/candidates/app-600/design-review.yaml`).

```mermaid
flowchart LR
    REG["kind registry<br/>YAML"] --> LOAD["loader<br/>필수 필드 · 중복 ID · 참조 검사"]
    LOAD --> TPL["role template<br/>필요한 정의만 고정 순서"]
    TPL --> COMP["compiler<br/>근거 원칙 · 역할 목적 · 정의 · 예시 · 출력 계약"]
    COMP --> ART["compiled artifact<br/>registry · template · example · schema hash"]
    ART --> CALL["모델 호출<br/>prompt hash 기록"]
    INPUT["실행별 원문 · 명제 · 검색 결과"] -->|"별도 입력 메시지"| CALL
```

1. registry loader가 필수 필드·중복 ID·잘못된 참조·허용 kind를 검사한다.
2. role template이 필요한 정의만 골라 고정 순서로 렌더한다.
3. compiler가 공통 근거 원칙, 역할 목적, 종류 정의, 예시, 출력 계약 설명을 조립한다.
4. 실행별 원문·명제·검색 결과는 별도 입력 메시지로 전달한다.
5. compiled artifact에 registry hash·template hash·example set hash·output schema version을 기록한다.
6. 실제 모델 호출의 prompt hash와 연결해 실험·운영·fallback이 무엇을 썼는지 추적한다.

운영 원칙:

- 출력 스키마는 runtime의 ID 목록을 enum에 박아 매번 바꾸지 않는다.
- 실제 번호·원문을 고정 prefix에 섞지 않고 입력으로 전달한다. 실험 후보의 캐시 배치도 「동결된 compiled 접두 → 동적 맥락」 순서다 (`candidate-contract.yaml` `cache_layout`).
- prompt source가 Langfuse 또는 fallback(`prompts.yml`)을 읽으므로, 조립 산출물과 배포 원본의 우선순위를 한 곳에서 정한다. 지금 운영은 Langfuse 조회 2초·재시도 1회를 넘으면 `prompts.yml`로 돈다 (`heymoa.yml` `prompt_fetch`). 둘의 어긋남은 drift 검사가 경고한다 (`src/heymoa/infrastructure/llm/drift.py`, `register_prompts --check`).
- 최초안은 저장소의 registry·template에서 만든 같은 artifact를 배포하고, 원격 본문 직접 편집을 변경 경로로 두지 않는다. 원격 편집을 유지하면 registry 버전 대응과 drift 검사가 필요하다. 채택 여부는 미확인.

## 역할별 입력과 출력

| 역할 | 읽는 것 | 내는 것 | 지금 운영에서 대응하는 것 |
|---|---|---|---|
| 분류 | 현재 원문·제한된 앞 맥락·보존 정책 | 처리 범주·판단 불가·원문 범위 | 없음 (앞단 분류 미구현) |
| 생성 | 원문·kind 정의·근거 규칙 | 명제 초안·근거·미확인 속성 | `live/context` 추출 호출 |
| 연결 | 초안·이전 revision·관계 정의 | 대상·관계·방향·근거 | 실시간 관계 흐름 (APP-775, cycle 밖) |
| 검증 | 실제 원문·초안·연결·계약 | 코드 위반과 의미 오류를 구분한 판정 | `validate-resolve` 코드 검증 + `live/precision` 정밀 판정 (APP-773) |

역할별 템플릿 분리는 호출 수 증가를 뜻하지 않는다. 같은 정의 자료를 단일 호출과 다중 호출 팔에 조립해 역할 효과와 왕복 비용을 따로 잰다.

## 코드 검증과 의미 검증

| 누가 | 무엇을 |
|---|---|
| 코드 | 자료 형식·참조 존재·ID 범위·출력 계약·인용 범위·허용 상태 전이 |
| 사람과 교정된 의미 판정자 | 「채택된 결정인가」, 「조건을 보존했는가」, 「반례와 경계가 맞는가」 |

- YAML이 parse되고 스키마가 통과했다고 온톨로지가 맞다고 보고하지 않는다.
- 예시의 expected 값과 모델 출력의 단순 일치만으로 회귀 검사를 만들지 않는다.

## 변경 전후 예

- **지금.** 「미채택 제안 제외」 문장을 바꾸면 여러 kind와 생성·연결 동작에 함께 영향을 준다.
- **변경 후.** 사건 보존 정책과 DECISION 채택 정의의 변경을 각각 기록하고, 영향받는 대조쌍을 지정한다.
- 「금요일 배포 제안 → 채택 → 조건 추가 → 철회」를 하나의 시간순 자료로 평가한다. 매 시점의 정답은 그때까지 나온 발화만 쓴다.

## 비교 실험과 분모

- 원래 프롬프트, 내용 보존 조립본, 정의·반례 보강본을 비교한다.
- 내용 보존 조립본으로 조립 변경 자체의 회귀와 정의 변경 효과를 분리한다.
- kind별 정밀도 분모는 그 kind로 생성한 단위, 재현율 분모는 원문에서 독립 판정한 해당 kind 단위다.
- 경계 혼동률은 사전에 분류한 대조쌍별로 집계한다. 새로운 표현의 holdout을 따로 둔다.
- 조건·수치·기한·양태 보존과 false exclusion을 별도 지표로 남긴다.
- prompt 크기·cache usage·productive cycle 지연·비용을 같은 회차에 기록한다.
- judge에게 평가 대상의 구현 여부나 실험 팔 이름을 주지 않는다.

> 현재: 위 세 팔 비교의 결과 보고는 찾지 못했다(미확인). APP-600은 정의 보강을 「사람이 손댈 명제 수」 하나로 쟀고, 위 「APP-600이 정의에 대해 잰 것」처럼 가르지 못했다.

## 완료 판정과 의존성

- 모든 현재 kind의 정의와 대조쌍, 소스 ID, 의미 변경 내역이 추적돼야 한다.
- 컴파일과 fallback에서 같은 artifact를 재현하고, 출력 계약과 어긋나면 배포 전에 실패해야 한다.
- 사람 간 불일치와 judge 교정 결과를 확보한 뒤 수치 기준을 정한다. 현재 수치 문턱은 미확인이다.
- 구조 변경의 성공과 의미 품질 개선의 성공을 따로 판정한다.
- 선행 작업은 공통 원문 라벨·사건/기억 구분·동일성 기준이다. 검색 실험과 compiler 구현은 병렬로 할 수 있다.
- 예시 추가만으로 public enum이나 저장 스키마를 바꾸지 않는다.
- kind 추가·상태 의미 변경은 수신부 호환 배포와 데이터 영향 검토를 함께하는 별도 변경이다.
- 되돌리기는 이전 compiled artifact와 schema version을 함께 고른다. 새 kind를 기록한 뒤에는 본문만 되돌리지 않는다.

## 근거

[Anthropic의 workflow 설계 경험](https://www.anthropic.com/engineering/building-effective-agents)은 역할 분해와 routing의 적용 조건을 설명한다. 이 문서의 registry 구조가 검증됐다는 근거는 아니다. 제안 구조는 위 비교 실험으로 판단한다.
