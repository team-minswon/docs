# INDEX — pm/0-operations/

`pm/`을 **살아있는 문서**로 유지하는 절차와 양식. `tools/`(제품을 굴리는 도구 운영)와 달리 이 폴더는 **이 문서 체계 자체**의 운영을 다룬다.

## 절차

| 파일 | 내용 | 이럴 때 읽는다 |
|---|---|---|
| [README.md](README.md) | 폴더 요약 · 한눈 요약 · 절차의 출처 | 진입점 |
| [insight-loop.md](insight-loop.md) | **핵심 절차** — 스프린트 배움을 층위별 문서로 환류하는 루프 (수시 기록 → 스프린트 경계에서 일괄 반영) | 스프린트 종료 시, 문서를 언제 고칠지 판단할 때 |

## 템플릿 (`templates/`)

| 파일 | 언제 쓰나 | 저장 위치 |
|---|---|---|
| [templates/insight.md](templates/insight.md) | 인사이트 1건 발견 즉시 (관찰/해석 분리) | `6-sprints/insights/YYYY-MM-DD-{slug}.md` |
| [templates/sprint-plan.md](templates/sprint-plan.md) | 스프린트 시작 — 캐파·착수 조건·의존·red-team·종료 판정 근거 | `6-sprints/mvp-N-plan.md` |
| [templates/sprint-review.md](templates/sprint-review.md) | 스프린트 종료 — 게이트 판정·실적·회고·문서 반영 체크리스트 | `6-sprints/mvp-N-review.md` |
| [templates/feature-proposal.md](templates/feature-proposal.md) | 새 기능 제안 — 원칙 정합성 + **red-team** | `6-sprints/expansion-backlog.md` 등재 전 |

---

> **인덱스 갱신 의무** — 이 폴더의 문서를 추가·이동·삭제·개명하면 **같은 커밋에서** 위 표를 고친다. 상위 폴더 INDEX의 항목 수·설명도 함께 본다. 규칙: [AGENTS.md](../../AGENTS.md)
