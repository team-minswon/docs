# Decision 온톨로지 · 판정 방법론

작성: 2026-08-04 · 성격: **설계 초안** — [F8-5](feature-specs/06-project-memory.md)가 "착수 전 필수"로 명시한 Decision 도메인 스키마 설계 문서
정본 관계: 도메인 방향은 [domain-model](domain-model.md), 단계 배정은 [DECISIONS.md](../DECISIONS.md) S층, 구현 스키마는 `develop/`

## 0. 이 문서가 푸는 문제

[독립 검토 3](../6-sprints/insights/2026-08-01-independent-review-3.md)이 두 구멍을 지목했고, 둘 다 "정의가 없어서" 생긴 것이다.

> "두 번째 실패는 **conflict definition**이다. '다른 문장'은 충돌이 아니다. 조건 변경, 범위 축소, 계획 갱신, 의도적 번복, 단순 논의안을 모두 경고하면 false positive가 폭발한다. **현재 `P-007`의 C3 한 줄은 판정 가능한 taxonomy가 아니다.**"

그리고 남은 차별화가 이미 좁혀져 있다:

> "tiro는 결정을 독립 엔티티로 추출하고 회의 간 연결까지 이미 한다([F-020](../HYPOTHESES.md)). 남은 차이는 **상태 전이·버전·대체 관계·현재 유효값·충돌**뿐이다. 즉 `P-003` 전체가 아니라 **temporal decision ledger**만 남았다."

> **따라서 이 온톨로지의 설계 목표는 "결정을 표현하는 것"이 아니라 "결정의 시간축을 표현하는 것"이다.** 엔티티와 관계만 있는 스키마는 tiro와 같은 것이고, 만들 이유가 없다.

## 1. 엔티티

### 1.1 Decision

| 필드 | 필수 | 정의 |
|---|---|---|
| `id` | ✅ | |
| `subject` | ✅ | **무엇에 대한 결정인가.** §2의 decision key. 예: `출시일` |
| `value` | ✅ | **무엇으로 정했는가.** 예: `8월 21일` |
| `status` | ✅ | `agreed` / `needs_discussion` / `opposed` / `held` — [P-014](../DECISIONS.md) 4종 |
| `origin` | ✅ | `ai` / `user` |
| `evidence` | 조건부 | 전사 세그먼트 ID + 타임스탬프. **`origin=ai`면 필수** ([P-006](../DECISIONS.md)) |
| `proposer_speaker` | — | 제안자. **화자 분리 의존** |
| `decided_at` | ✅ | 회의 내 결정 시각 |
| `source_note_id` | ✅ | |
| `agenda_item_id` | — | §4 |
| `supersedes` | — | 이 결정이 대체하는 이전 결정 |
| `superseded_by` | — | 역방향 (조회 편의, 파생) |
| `valid_from` | ✅ | = `decided_at` (확정 시) |
| `valid_to` | — | `superseded_by`가 생길 때 채워진다. **null = 현재 유효** |
| `confirmed_by` | — | 확정한 사람. null이면 `proposed` 상태 |

**"현재 유효한 결정" 질의는 한 줄이다**: `project_id = ? AND subject = ? AND valid_to IS NULL AND status = 'agreed'`

> **`valid_to`를 두는 이유** — `superseded_by`만으로도 체인은 만들어지지만, **"3주 전 시점에 유효했던 결정"**을 물으려면 시간 구간이 필요하다. 이것이 [P-003](../DECISIONS.md)이 말한 "결정이 *바뀐 뒤*를 다루는 것"의 최소 형태다.

### 1.2 DecisionLink

`supersedes` 하나로는 §3의 taxonomy 5종을 표현할 수 없다.

| 필드 | 정의 |
|---|---|
| `from_decision_id` · `to_decision_id` | |
| `relation` | `supersedes` / `refines` / `contradicts` / `relates` |
| `detected_by` | `ai` / `user` |
| `confirmed_by` | **null이면 미확인 제안** |

> **관계도 `origin`과 `confirmed`를 갖는다.** AI가 "충돌 같다"고 판단한 것과 사람이 "충돌 맞다"고 확정한 것은 다른 데이터다. **이 구분이 없으면 ground truth가 오염되고, 오염된 원장 위에서 충돌 감지를 하면 [독립 검토 3](../6-sprints/insights/2026-08-01-independent-review-3.md)이 말한 "정교한 환각 생성기"가 된다.**

### 1.3 AgendaItem

| 필드 | 필수 | 정의 |
|---|---|---|
| `id` · `note_id` · `title` | ✅ | |
| `origin` | ✅ | `ai_generated` / `carried_over` / `user` |
| `source_decision_id` · `source_action_item_id` | — | `carried_over`일 때 출처 |
| `started_at` · `ended_at` | — | **회의 내 시간 구간.** §4의 연결 근거 |
| `resolved` | ✅ | 이 안건에서 결정이 나왔는가 |

## 2. decision key — 두 발화가 "같은 결정"인가

**정해지지 않으면 번복 체인 자체를 만들 수 없다.** 대체 관계는 "같은 것에 대한 다른 답"일 때만 성립한다.

### 2.1 기각한 후보

| 후보 | 왜 기각 |
|---|---|
| 문장 임베딩 유사도 | "출시일을 3월로 하자"와 "3월로 하지 말자"가 **가장 유사하게** 나온다. **반대 결정을 같은 것으로 묶는다** |
| 사용자가 주제 태그 입력 | [H-X02](../HYPOTHESES.md) 기각 — 64%가 안건도 안 쓴다. 태그는 더 안 쓴다 |
| LLM에게 "같은 결정인가" 직접 질문 | 판정 기준이 매번 달라진다. 재현 불가 = 원장으로 못 쓴다 |

### 2.2 채택 — `subject` 정규화 + 사람의 1클릭 확인

```
1. 추출   AI가 (subject, value) 쌍으로 뽑고 subject를 명사구로 정규화
2. 조회   같은 프로젝트에서 subject가 일치·유사한 valid_to IS NULL 결정을 찾는다
3. 확인   후보가 있으면 확정 화면에 한 줄:
          "이 결정은 [8월 21일 출시] (7/29 회의)를 대체합니까?"  [예] [아니오]
4. 저장   [예] → supersedes 연결 + 이전 결정의 valid_to 설정
          [아니오] → 관계 없음. 별개 결정
```

**설계 근거 — [독립 검토 3의 3순위 권고](../6-sprints/insights/2026-08-01-independent-review-3.md)를 그대로 구현한 것이다:**

> "실시간 범용 충돌 감지를 만들지 말고, **사람이 확정한 동일 decision key의 명시적 supersession**만 처리한다. 최초 버전은 회의 후 review queue에서 '기존 결정을 대체합니까?'를 묻고, **승인된 변경만 current state로 승격**한다."

**[P-015](../DECISIONS.md) 준수** — 추가 조작은 **후보가 있을 때만, 예/아니오 1클릭**이다. 후보가 없으면 화면에 아무것도 늘지 않는다.

### 2.3 subject 정규화 규칙

| 규칙 | 예 |
|---|---|
| 명사구로. 서술어 제거 | "출시일을 언제로 할지" → `출시일` |
| 대상이 있으면 `대상.속성` | "결제 API의 응답 형식" → `결제API.응답형식` |
| 회의체·인물명은 넣지 않는다 | "민형이가 맡기로 한 것" → subject 아님 (Action Item의 assignee) |
| 시점 표현 제외 | "이번 스프린트 범위" → `스프린트범위` (어느 스프린트인지는 `decided_at`이 안다) |

> ⚠️ **이 규칙의 재현성을 먼저 실측한다.** 같은 전사를 2회 넣어 subject가 같게 나오는지, 사람 2인이 독립 라벨링했을 때 일치하는지. **불일치율이 높으면 체인이 끊긴다.** [MVP 2의 실전사 5건](../6-sprints/mvp-2-plan.md)이 이 측정의 재료다.

## 3. conflict taxonomy

**경고 대상은 5종 중 1종뿐이다.** 나머지는 관계만 저장하고 조용히 둔다.

| # | 유형 | 판정 조건 | 경고? | 저장 |
|---|---|---|---|---|
| 1 | **supersession** (의도적 대체) | 같은 subject · 다른 value · **이전 결정을 인지함** | ❌ | `supersedes` + `valid_to` |
| 2 | **contradiction** (충돌) | 같은 subject · 다른 value · **인지하지 못함** | ✅ **유일한 경고 대상** | `contradicts` |
| 3 | **refinement** (구체화) | 같은 subject · value가 이전의 **부분집합** | ❌ | `refines` |
| 4 | **scope change** | subject가 **부분적으로** 겹침 | ❌ | `relates` |
| 5 | **proposal** (논의안) | `status ≠ agreed` | ❌ | 관계 없음 |

### 3.1 "이전 결정을 인지했는가" — 판정 규칙

1번과 2번을 가르는 유일한 기준이고, **여기가 이 taxonomy의 핵심이다.**

**인지한 것으로 본다 (→ supersession, 경고 안 함):**

| 신호 | 근거 |
|---|---|
| 같은 회의에서 이전 결정이 **언급**됐다 (전사에 subject+이전 value 동시 등장) | 알고 바꾼 것 |
| 같은 회의에서 이전 결정을 **조회**했다 (계측 이벤트) | 명시적 확인 |
| 안건이 그 결정에서 **carried_over**됐다 | 그 얘기를 하려고 연 안건 |
| 사용자가 §2.2 확인에서 **[예]** | 최종 근거 |

**그 외 = 인지하지 못한 것 → contradiction → 경고.**

> **이 규칙이 왜 false positive를 막는가** — 대부분의 값 변경은 팀이 알고 하는 것이다. 위 신호 중 하나라도 걸리면 경고가 나가지 않는다. 경고는 **"3주 전에 정한 걸 아무도 기억 못 하고 다르게 정하는 중"**인 좁은 경우에만 발생한다. 그것이 [P1 결정 근거 단절](../1-vision/problem.md)이 말한 문제 그 자체다.

### 3.2 경고의 전달 — 회의 중이 아니다

| 채널 | 시점 | 계열 |
|---|---|---|
| **회의 후 review queue** | 종료 직후 확정 화면 | 확인 흐름에 자연 편입 |
| **다음 회의 전 brief** | 회의 생성 시 ([E9](../4-user-stories/e9-pre-meeting-brief.md)) | pull |
| ~~회의 중 실시간 개입~~ | — | **precision 입증 전까지 하지 않는다** ([S-011](../DECISIONS.md) MVP 4 유지) |

### 3.3 경고 품질 지표

| 지표 | 계산 | 목표 |
|---|---|---|
| **alert precision** | 사용자가 "맞다"고 확인한 경고 ÷ 전체 경고 | 기준선 확보 후 결정 — **미확인** |
| **interruption regret** | "이 알림 필요 없음" 클릭 ÷ 전체 경고 | 낮을수록 좋음 |
| **dismissal 후 재발생** | 같은 쌍에 반복 경고한 횟수 | **0이어야 한다** |

> **recall을 올리려고 경고를 늘리면 제품이 죽는다.** [F8-1의 근거 실패 폐기 정책](feature-specs/06-project-memory.md)과 같은 방향의 트레이드오프이고, 같은 방식으로 **놓친 수를 따로 센다.**

## 4. 안건 ↔ 결정 연결

### 4.1 연결 판정 — 시간 구간 기준

**의미 매칭이 아니라 시간 구간으로 정한다**: `decision.decided_at ∈ [agenda_item.started_at, agenda_item.ended_at)`

| 이유 | |
|---|---|
| 판정이 재현 가능하다 | 같은 입력 → 같은 결과. 의미 매칭은 매번 달라진다 |
| 시각화의 선이 임의로 그어지지 않는다 | "안건-결정 연결 뷰"의 근거가 명확해진다 |
| 구간 밖 결정도 표현된다 | `agenda_item_id = null` = "안건 밖에서 나온 결정" — **그 자체가 정보다** |

**구간 경계**: 사용자가 "다음 안건" 조작 시 또는 AI가 전환 감지 시. **둘 다 없으면 회의 전체가 한 구간**이고 모든 결정이 첫 안건에 붙는다 (열화 동작이 정의됨).

### 4.2 안건 자동 생성 — 입력 범위

[E9](../4-user-stories/e9-pre-meeting-brief.md)의 US-9.1·9.3이 이 규칙을 쓴다.

| 항목 | 규칙 |
|---|---|
| **범위** | 같은 프로젝트의 **직전 3회** 회의 |
| **미해결의 정의** | ActionItem `status ∈ {proposed, confirmed}` AND ≠ `done` · Decision `status ∈ {needs_discussion, held}` |
| **상한** | **최대 5건.** 초과 시 기한 임박 → 최근순, 나머지는 "외 N건" |
| **제외** | 2회 연속 이월된 항목은 3회차부터 제외 |
| **0건일 때** | 브리핑을 **띄우지 않는다** |

## 5. MVP 2에 지금 넣을 것 — 스키마 선반영

[S-007](../DECISIONS.md)이 이미 같은 논리를 썼다: *"구현 비용 ≈ 0, 나중 마이그레이션 비용은 큼."*

| 항목 | MVP 2 | 근거 |
|---|---|---|
| ActionItem에 `subject` 필드 | **넣는다** (값은 채우지 않아도 됨) | Decision과 같은 key 체계를 쓰게 된다 |
| Decision 테이블 | **만들지 않는다** | F8-5는 MVP 3. 지금 만들면 빈 테이블 |
| `valid_from` / `valid_to` | Decision과 함께 (MVP 3) | — |
| **계약에 `subject` 선반영** | **넣는다** | 1주차 계약 갱신에 같이 태운다. 놓치면 MVP 3에서 계약을 또 깬다 |

> ⚠️ **[mvp-2-plan §4](../6-sprints/mvp-2-plan.md)가 "Action Item 계약 갱신 — 1주차 월요일"로 고정했고, 계약을 두 번 깨면 web·server·agent 세 저장소가 두 번 막힌다.**

## 6. 검증 시나리오

### V1. 번복 체인 (supersession, 경고 없음)

```
전제  7/29 회의에서 "출시일 = 8월 21일" 확정
단계  ① 8/5 회의에서 "출시일을 8월 28일로 미루자"
      ② 같은 회의 전사에 "원래 21일이었는데" 포함  ← 인지 신호
기대  · 확인 한 줄 → [예] → supersedes 연결 + 7/29 결정의 valid_to = 8/5
      · "현재 출시일" 질의 → 8월 28일 단 1건
      · ⛔ 충돌 경고가 발생하지 않는다
```

### V2. 충돌 (contradiction, 경고 발생)

```
전제  7/29 회의에서 "출시일 = 8월 21일" 확정
단계  8/5 회의에서 이전 결정 언급·조회 없이 "출시일 9월 4일로 하자"
기대  · relation = contradicts (confirmed_by = null)
      · 회의 후 review queue에 경고 1건
      · ⛔ 회의 중에는 아무것도 뜨지 않는다
      · "필요 없음" → dismissal 기록, 같은 쌍 재경고 없음
```

### V3. 구체화 (refinement, 경고 없음)

```
전제  "결제 API 응답 형식 = JSON" 확정
단계  "결제 API 응답은 JSON, camelCase로"
기대  · relation = refines · 이전 결정의 valid_to는 null 유지 · ⛔ 경고 없음
```

### V4. 안건 자동 생성

```
전제  직전 3회에 미완료 ActionItem 7건, needs_discussion Decision 2건
단계  새 회의 생성
기대  · preview 5건 + "외 4건" · 각 항목에 출처 회의 링크
      · 2회 연속 이월 항목 제외 · ⛔ 사용자 입력 요구 없음
```

### V5. 안건-결정 시각화

```
전제  안건 3개(구간 명시), 결정 5건(그중 1건은 구간 밖)
기대  · 안건별로 결정이 묶여 표시
      · 구간 밖 1건은 "안건 외"로 별도 표시 ← 누락이 아니라 정보
      · 안건 구간이 없으면 전체가 첫 안건에 묶임 (열화 동작)
```

## 7. 미확인 · 결정 필요

| # | 항목 | 왜 중요 |
|---|---|---|
| 1 | **subject 정규화의 재현율** — 2회 추출 일치율, 사람 2인 라벨링 일치율 | **낮으면 §2 전체가 무너진다.** MVP 2 실전사 5건으로 측정 |
| 2 | contradiction **경고 precision 목표값** | 기준선 없음. 실측 후 결정 |
| 3 | 안건 구간 **전환 감지**를 AI가 할 것인가 | §4.1 구간 경계의 신뢰도 |
| 4 | `subject` 필드를 **MVP 2 계약에 선반영**할 것인가 | **1주차 월요일** |
| 5 | 화자 분리 미도입 시 `proposer_speaker`를 비워둘 것인가 | §2 판정에는 영향 없음. 근거 품질에만 영향 |

---

> **인덱스 갱신 의무** — 이 문서를 추가·이동·삭제하면 [INDEX.md](INDEX.md)를 같은 커밋에서 고친다. 규칙: [AGENTS.md](../../../AGENTS.md)
