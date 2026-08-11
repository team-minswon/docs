# INDEX — develop/

**구현 단계별 아키텍처 문서**의 라우팅 표. 각 단계 폴더는 그 시점의 3-서비스 구조를 요약하고, 구현 상세는 각 레포의 commit SHA 영구 링크로 대체한다.

`pm/`이 "무엇을 왜"라면 `develop/`은 **"구조를 어떻게 잡았고, 실제로 어떻게 만들어졌으며, 서비스가 어떻게 연결되나"**다. 코드가 정본이므로 이 폴더는 코드를 복제하지 않고 가리키기만 한다.

| 폴더 | 담는 것 | 이럴 때 |
|---|---|---|
| [MVP1/](MVP1/INDEX.md) | MVP1(2026-07-13~07-25 개발분)의 교차 서비스 구조 + ai·server·web 레포별 책임 요약 + **[architecture/](MVP1/architecture/INDEX.md) 5축**(system · aws · application · information · data) + 단계별 decision 보관. **계약과 interfaces는 2026-08-02에 MVP2로 옮겼고 여기 사본은 동결됐다** | 구조가 왜 이렇게 생겼나 / 어느 레포가 무엇을 소유하나 / MVP1 시점의 계약이 궁금할 때 |
| [MVP2/](MVP2/INDEX.md) | MVP2(2026-08-03~08-21) — **[contracts/](MVP2/contracts/INDEX.md) 통신 계약 정본** + **[interfaces/](MVP2/interfaces/INDEX.md) 경계 규약**(공통 규약 · web↔server · server↔ai · 계약 registry) + **[analytics/](MVP2/analytics/measurement-schema.md) 계측 스키마** + [decision/](MVP2/decision/INDEX.md) 이슈별 판단 + [research/](MVP2/research/stt-vendor-comparison.md) 구현 판단용 벤더 조사 | 지금 돌아가는 시스템의 계약 / 경계 규약과 API·이벤트 스키마 / 계측을 구현할 때 / 외부 서비스를 고를 때 |

**계약은 단계 폴더 안에 있다** — 지금 정본은 [MVP2/contracts/](MVP2/contracts/INDEX.md)다. 2026-07-26에 저장소 루트 `contracts/`에서 `MVP1/contracts/`로 내려왔고, 2026-08-02에 MVP2로 옮겼다. 파일명과 원본·미러 성격은 두 번 다 바뀌지 않았다.

## 여기 없는 것

| 찾는 것 | 어디로 |
|---|---|
| 무엇을 왜 만드나 (요구사항·도메인 규칙·스프린트) | [pm/](../pm/INDEX.md) |
| MVP 단계에서 무엇이 만들어졌나 (이슈 단위 기준선) | [pm/6-sprints/](../pm/6-sprints/INDEX.md) |

## 단계 폴더를 늘릴 때

MVP2 이후를 추가하면 `develop/MVPN/`을 만들고 **위 표에 행을 추가**한 뒤 그 폴더에 `INDEX.md`를 둔다. 이전 단계 폴더는 그 시점의 구조 기록이므로 소급 수정하지 않고, 달라진 점은 새 단계 폴더에 적는다.

**계약은 단계마다 새로 두지 않는다.** MVP2에서 계약이 바뀌면 `develop/MVP2/contracts/`를 만들지, MVP1 계약을 고치지 않는다 — 옛 단계 폴더는 그 시점의 계약을 그대로 보존한다.

---

> **인덱스 갱신 의무** — 이 폴더의 문서를 추가·이동·삭제·개명하면 **같은 커밋에서** 위 표를 고친다. 상위 폴더 INDEX의 항목 수·설명도 함께 본다. 규칙: [AGENTS.md](../../AGENTS.md)
