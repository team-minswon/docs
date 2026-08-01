# INDEX — develop/MVP2/

MVP 2(2026-08-03 ~ 08-21) 구현 문서. **제품 판단은 [pm/](../../pm/INDEX.md)에 있고, 여기는 그것을 코드로 옮기는 계약과 설계만 담는다.**

범위·일정: [pm/6-sprints/mvp-2-plan.md](../../pm/6-sprints/mvp-2-plan.md) · 요구사항: [pm/2-product/](../../pm/2-product/INDEX.md)

## 하위 폴더

| 폴더 | 담는 것 | 대응 pm 문서 |
|---|---|---|
| [analytics/](analytics/measurement-schema.md) | **계측 스키마·이벤트 계약·조회 SQL** | [analytics-spec](../../pm/2-product/analytics-spec.md) |

## 예정 (착수 시 생성)

| 폴더 | 언제 | 담을 것 |
|---|---|---|
| `contracts/` | 계약 갱신 시 | Action Item 구조화 스키마 · 삭제 API. **[MVP1/contracts](../MVP1/contracts/INDEX.md)의 원본·미러 방향을 그대로 따른다** |
| `architecture/` | 필요 시 | MVP 1 대비 변경된 구조만. 안 바뀐 것은 [MVP1/architecture](../MVP1/architecture/INDEX.md) 참조 |
| `decision/` | 구현 판단 발생 시 | 구현 결정 기록 |

**미리 만들지 않는다.** 빈 폴더는 인덱스만 무겁게 한다.

---

> **인덱스 갱신 의무** — 이 폴더의 문서를 추가·이동·삭제·개명하면 **같은 커밋에서** 위 표를 고친다. 규칙: [AGENTS.md](../../AGENTS.md)
