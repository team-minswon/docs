# INDEX — pm/6-sprints/

3주 단위 MVP 스프린트의 계획·리뷰·인사이트가 쌓이는 곳. [insight-loop](../0-operations/insight-loop.md)의 물리적 저장소.

| 파일 | 내용 | 수명 |
|---|---|---|
| [README.md](README.md) | 폴더 요약 + 파일 수명 규칙 | — |
| [mvp-1-baseline.md](mvp-1-baseline.md) | **MVP 1 회고적 기준선** — 이미 개발된 것의 사후 구조화 (2026-07-13~25, APP-102) | 스냅숏, 불변 |
| [mvp-2-plan.md](mvp-2-plan.md) | **MVP 2 계획 확정판** (2026-08-03~08-21) — 골 변경(완성도 → 정체성 검증) · 캐파 36일 · 범위 32일 · red-team · **성공 게이트(2회차 재열람)** | 시작 시 확정, 진행 중 수정 금지 |
| [expansion-backlog.md](expansion-backlog.md) | 추가 구현안·부족한 부분의 수집처 (채택/기각 이력 보존) | 상시 갱신 |

## 인사이트 (`insights/`)

수시 기록. 환류는 스프린트 경계에서 일괄 — 절차: [insight-loop](../0-operations/insight-loop.md) · 양식: [insight 템플릿](../0-operations/templates/insight.md)

**MVP 2 진입 전 기획 논의 (2026-07-31, 9건)** — 서로 참조하므로 아래 순서로 읽는다. 범위 논의 안건으로는 [mvp-2-plan.md](mvp-2-plan.md) §범위 확정 전 논의 안건에 정리되어 있다.

| 문서 | 무엇 | 이럴 때 읽는다 |
|---|---|---|
| [2026-07-31-planning-deliverable-bar.md](insights/2026-07-31-planning-deliverable-bar.md) | 기획 산출물 요구 수준 상향 → [pm/skills](../skills/README.md) 미채택 판정의 전제가 깨짐 | 왜 지금 기획 문서를 다시 쓰나 |
| [2026-07-31-vision-mission-restatement.md](insights/2026-07-31-vision-mission-restatement.md) | 비전·미션 4개 재진술이 현행 FR과 어긋나는 3지점 (M2 공백 · M3 원칙 6 충돌) | 비전과 FR의 대응 관계 |
| [2026-07-31-product-identity-and-integrations.md](insights/2026-07-31-product-identity-and-integrations.md) | **정체성 미결** (회의 중심 vs 프로젝트 중심) · 연동 방향 쓰기→읽기 · 타깃 개발자 vs 일반 | 가장 상위 결정 — 나머지가 여기에 의존 |
| [2026-07-31-realtime-agenda-decisions.md](insights/2026-07-31-realtime-agenda-decisions.md) | 실시간 안건·결정 UI 등록 (MS Facilitator 벤치마킹) — **안건 개념이 도메인에 없음**, 결정은 종료 후에만 생성 | 회의 중 화면에 무엇을 띄울지 |
| [2026-07-31-agent-redefinition.md](insights/2026-07-31-agent-redefinition.md) | 참여형 Agent를 Event 기반 Assistant로 재정의 (챗봇과 **별개 계열**) → 원칙 6 충돌 해소 경로 | Agent 개입 조건을 설계할 때 (안건이 선행) |
| [2026-07-31-meeting-typology-mentoring.md](insights/2026-07-31-meeting-typology-mentoring.md) | 멘토 피드백 — 회의 유형별 진행 방식 조사가 선행 (**우선사항**) | 타깃·개입 조건의 선행 조사 |
| [2026-07-31-market-research-scope.md](insights/2026-07-31-market-research-scope.md) | 시장조사의 목적은 "명분 만들기" · 설문/인터뷰 역할 분리 | 리서치 범위를 정할 때 |
| [2026-07-31-planning-deliverables-abcd.md](insights/2026-07-31-planning-deliverables-abcd.md) | 산출물 A~D 정의 · 설문 8문항 · **정본 위치 미결** (Docs·FigJam) | 산출물을 어디에 쓸지 |
| [2026-07-31-beta-blocking-gaps.md](insights/2026-07-31-beta-blocking-gaps.md) | 베타 진입 차단 기능 공백 — **노트 삭제 API 부재 확인** (코드 근거) | 베타 모집 가능 여부 |


**독립 검토 (2026-08-01, 3건)** — 외부 관점의 반증. 팀 내부 문서와 **의도적으로 다른 결론**을 담고 있으므로 기획 판단 전에 읽는다.

| 문서 | 무엇 | 이럴 때 읽는다 |
|---|---|---|
| [2026-08-01-independent-review.md](insights/2026-08-01-independent-review.md) | **1차** — 정체성 판정 · **MVP 2 범위 재구성(30 사람·일)** · 기획 투자 기회비용 · 문서 체계 약점 · **Elephant 5건** | MVP 2 범위를 의심할 때, "우리가 못 보는 것"을 찾을 때 |
| [2026-08-01-independent-review-2.md](insights/2026-08-01-independent-review-2.md) | **2차** — 권고 반영 판정(형식만/왜곡 포함) · **Action Item 세로 조각 13~18일 재추정** · 삭제 명세 구멍 · 리서치 신뢰도 · 실패 시나리오 | 명세·일정이 낙관적인지 확인할 때 |
| [2026-08-01-independent-review-3.md](insights/2026-08-01-independent-review-3.md) | **3차 red-team** — 차별화 축 생사 · push moat · 가격·구매자 · A5 병목 판정 | 최종 기획 전제를 반증할 때 |

## 규약 (아직 파일 없음)

| 경로 | 언제 생기나 | 양식 |
|---|---|---|
| `mvp-N-plan.md` | 스프린트 시작 | [sprint-plan 템플릿](../0-operations/templates/sprint-plan.md) |
| `mvp-N-review.md` | 스프린트 종료 (MVP 2부터) | [sprint-review 템플릿](../0-operations/templates/sprint-review.md) |

---

> **인덱스 갱신 의무** — 이 폴더의 문서를 추가·이동·삭제·개명하면 **같은 커밋에서** 위 표를 고친다. 상위 폴더 INDEX의 항목 수·설명도 함께 본다. 규칙: [AGENTS.md](../../../AGENTS.md)
