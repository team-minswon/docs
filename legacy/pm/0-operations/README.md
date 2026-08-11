# 0-operations — 문서 운영 체계

> 파일 목록: [INDEX.md](INDEX.md) — 문서를 추가·이동·삭제하면 INDEX.md를 같은 커밋에서 갱신한다.

`pm/`을 **살아 있는 문서**로 유지하기 위한 절차와 템플릿을 모아 둔다.

| 문서 | 내용 |
|---|---|
| [insight-loop.md](insight-loop.md) | **핵심 절차** — 스프린트 인사이트를 층위별 문서로 환류하는 루프 |
| [templates/insight.md](templates/insight.md) | 인사이트 1건 기록 양식 (수시 작성 → `6-sprints/insights/`) |
| [templates/sprint-plan.md](templates/sprint-plan.md) | 스프린트 계획 양식 (캐파 · 착수 조건 · 의존 · red-team · 종료 판정 근거) |
| [templates/sprint-review.md](templates/sprint-review.md) | 스프린트 종료 리뷰 양식 (게이트 판정 + 회고 + 문서 반영 체크리스트) |
| [templates/feature-proposal.md](templates/feature-proposal.md) | 새 기능 제안 양식 (원칙 정합성 + red-team) |

## 한눈 요약

- **수시**: 인사이트 발견 → `insight.md` 양식으로 `6-sprints/insights/YYYY-MM-DD-{slug}.md` 기록
- **스프린트 시작**: `sprint-plan.md` 양식으로 캐파 산정 → red-team → 종료 판정 근거 확정 → `6-sprints/mvp-N-plan.md`
- **3주마다**: 스프린트 리뷰 → 게이트 판정 → 회고 → 층위별 문서 갱신 → 다음 MVP 계획
- **문서·실물 불일치 발견 즉시**: [open-issues](../2-product/open-issues.md) [등재 규격](../2-product/open-issues.md#등재-규격)대로 등재

## 절차의 출처

계획·회고·red-team·pre-mortem·검증 시나리오의 틀은 [pm-skills 채택 카탈로그](../skills/README.md)의 채택 결과를 우리 체계에 맞게 바꾼 것이다. 원본 스킬과의 대응 관계, 채택하지 않은 이유도 그 문서에서 확인할 수 있다.
