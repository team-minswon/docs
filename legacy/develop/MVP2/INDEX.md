# INDEX — develop/MVP2/

MVP 2(2026-08-03 ~ 08-21) 구현 문서. **제품 판단은 [pm/](../../pm/INDEX.md)에 있고, 여기는 그것을 코드로 옮기는 계약과 설계만 담는다.**

범위·일정: [pm/6-sprints/mvp-2-plan.md](../../pm/6-sprints/mvp-2-plan.md) · 요구사항: [pm/2-product/](../../pm/2-product/INDEX.md)

## 하위 폴더

| 폴더 | 담는 것 | 이럴 때 |
|---|---|---|
| [contracts/](contracts/INDEX.md) | 계약 **스키마 본문** — OpenAPI 2종 · AsyncAPI 2종 + 채팅 흐름 서술. **MVP2 시점의 정본** | 필드·enum·example 실제 값이 궁금할 때 |
| [interfaces/](interfaces/INDEX.md) | 계약을 **어떻게 쓰는가** — common-conventions · server-web · server-ai · api-registry(원본·미러 방향) | 새 엔드포인트·이벤트를 설계할 때 / 계약을 고치기 전에 |
| [analytics/](analytics/measurement-schema.md) | **계측 스키마·이벤트 계약·조회 SQL** ([analytics-spec](../../pm/2-product/analytics-spec.md) 대응) | 계측을 구현할 때 |
| [decision/](decision/INDEX.md) | 이슈 단위 목표 프롬프트 · 설계 · 결정 기록 | 어떤 판단이 왜 내려졌나 |
| [research/](research/stt-vendor-comparison.md) | **구현 판단용 벤더 조사** — STT 공급자 비교(Soniox vs ElevenLabs 외 5종). 결정이 아니라 [S-014](../../pm/DECISIONS.md) 아래의 근거 | 라이브러리·외부 서비스를 고르기 전에 |

## MVP1에서 안 바뀐 것

MVP2 폴더에 없는 축은 [MVP1/](../MVP1/INDEX.md)을 그대로 본다 — `architecture/` 5축, `ai/`·`server/`·`web/` 레포별 책임 요약, `features/` 기능별 왕복이 여기 해당한다. 달라지는 것이 생기면 그때 이 폴더에 만든다. **미리 만들지 않는다.**

## 계약이 MVP1에서 여기로 온 시점

**2026-08-02(APP-343).** [develop/INDEX.md](../INDEX.md)의 "계약은 단계마다 새로 두지 않는다" 규칙대로,
MVP2 첫 계약 변경에서 `contracts/`·`interfaces/`를 복사해 왔다. [MVP1/contracts/](../MVP1/contracts/INDEX.md)와
[MVP1/interfaces/](../MVP1/interfaces/INDEX.md)는 **그 시점 기록으로 동결**됐다 — 소급 수정하지 않는다.

APP-288·335·340의 계약 변경은 MVP2 기간 작업인데도 MVP1 폴더에 들어갔다. 그래서 MVP1
스냅숏은 순수한 MVP1 종료 시점이 아니라 **2026-08-02 직전 상태**다. 되돌리지 않는다 —
이관 시점을 여기 적어 두는 것으로 대신한다.

**`analytics/`는 이 폴더에 먼저 와 있었다** — 계약이 오기 전 `main`에서 만들어졌고, 이번 병합에서
같은 표로 합쳤다.

---

> **인덱스 갱신 의무** — 이 폴더의 문서를 추가·이동·삭제·개명하면 **같은 커밋에서** 위 표를 고친다. 규칙: [AGENTS.md](../../../AGENTS.md)
