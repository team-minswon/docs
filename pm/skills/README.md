# PM Skills 채택 카탈로그

> 파일 목록: [INDEX.md](INDEX.md) — 문서를 추가·이동·삭제하면 INDEX.md를 같은 커밋에서 갱신한다.

- 조사 기준: 2026-07-26
- 대상: [phuryn/pm-skills](https://github.com/phuryn/pm-skills) v2.1.0 (MIT) — 저장소를 클론해 스킬 68개 전수 확인
- 원칙: **저장소 구성**은 확인한 사실이고, **채택 판정** 이후는 우리 문서 체계 기준의 제안이다.

## 결론

9개 플러그인 중 **2개(`pm-ai-shipping`, `pm-execution`)만 설치**하고 나머지 7개는 설치하지 않는다.

`pm/`이 이미 비전·요구사항·화면·스토리·리서치 층위를 정본으로 갖고 있으므로, 전략·리서치 계열 스킬을 깔면 정본이 둘로 갈라진다 ([pm/README.md](../README.md)의 정본 관계 원칙). 설치 대상 2개는 반대로 우리 문서 체계에 **절차가 비어 있던 자리**를 메운다.

| 우리 공백 | 메우는 스킬 |
|---|---|
| 문서·실물 불일치를 "발견하면 등재"만 하고 판정 방법이 없었다 | `intended-vs-implemented` |
| 코드 repo에 리뷰 가능한 문서 최소 세트가 없었다 | `shipping-artifacts` |
| 스프린트 리뷰에 회고 프레임이 없었다 | `retro` |
| MVP 계획에 캐파 계산이 없었다 | `sprint-plan` |
| 계획을 확정 전에 공격하는 단계가 없었다 | `strategy-red-team` · `pre-mortem` |
| 게이트 종료 판정이 "실사용 가능" 같은 검증 불가 문구였다 | `test-scenarios` |

## 저장소 구성

Claude Code plugin marketplace 구조다. `.claude-plugin/marketplace.json`에 9개 플러그인이 등록되어 있고, 각 플러그인은 `skills/*/SKILL.md`(방법론)와 `commands/*.md`(스킬을 체이닝하는 워크플로)로 나뉜다. Codex CLI도 같은 marketplace 파일을 읽는다.

| 플러그인 | 스킬 | 커맨드 | 판정 |
|---|---|---|---|
| `pm-ai-shipping` | 2 | 5 | **설치** |
| `pm-execution` | 16 | 11 | **설치** |
| `pm-marketing-growth` | 5 | 2 | 프레임만 차용 (`north-star-metric`) |
| `pm-product-discovery` | 13 | 5 | 조건부 — 우선순위·인터뷰 시점 대기 |
| `pm-data-analytics` | 3 | 3 | 조건부 — 사용자·데이터 확보 후 |
| `pm-market-research` | 7 | 3 | 프레임만 차용 (`customer-journey-map`) |
| `pm-product-strategy` | 12 | 5 | 미채택 — `1-vision`·`2-product`와 중복 |
| `pm-go-to-market` | 6 | 3 | 미채택 — 현재 범위 밖 |
| `pm-toolkit` | 4 | 5 | 조건부 — `privacy-policy`만, 실팀 배포 전 |
| 합계 | 68 | 42 | |

## Tier 1 — 지금 도입

| 스킬 | 무엇을 규정하는가 | 도입 지점 | 상태 |
|---|---|---|---|
| `intended-vs-implemented` | 문서화된 의도와 코드의 격차를 찾는 방법. 발견 1건은 **문서 인용 · 코드 인용(파일:줄) · 영향받는 주체 · 구체 수정** 4요소를 모두 갖춰야 하고, 경계(신뢰·데이터·비용·테넌트)를 넘는 드리프트만 남긴다 | [2-product/open-issues.md](../2-product/open-issues.md) 등재 기준 · [contracts/README.md](../../develop/MVP2/contracts/README.md) mirror 방향 검증 | 문서 반영 완료 |
| `shipping-artifacts` | 리뷰 가능한 코드 repo의 문서 최소 세트 — core 5종(`architecture` `flows` `permissions` `variables` `tests`) + 조건부 4종(`emails` `cron` `seo` `automation`) | **`docs`가 아니라** `heymoa-web`·`heymoa-server`·`heymoa-agent` 각 repo. [tools/github/README.md](../tools/github/README.md) "repo별 최소 보완"에 연결 | 미반영 — repo별 적용 필요 |
| `retro` | 회고 포맷 3종(Start/Stop/Continue · 4Ls · Sailboat), 테마 그룹핑, 증상↔근본원인 분리, 액션 2~3개로 제한, 지난 회고 액션 이행 확인 | [templates/sprint-review.md](../0-operations/templates/sprint-review.md) §6 | 문서 반영 완료 |
| `sprint-plan` | 캐파 추정(가용일 → velocity → 15~20% 버퍼), Definition of Ready, 의존성·크리티컬 패스, 지식 집중 리스크 | [templates/sprint-plan.md](../0-operations/templates/sprint-plan.md) (신설) | 문서 반영 완료 |
| `strategy-red-team` | load-bearing 주장만 골라 steelman 후 공격. 각 항목에 **"…면 실패한다" · 이번 주 확보할 근거 · kill 기준 · 최소 실험**. (영향 × 틀릴 확률 × 검증 저렴함)으로 정렬 | [templates/feature-proposal.md](../0-operations/templates/feature-proposal.md) §red-team · [release-gates.md](../2-product/release-gates.md) 계획 확정 전 | 문서 반영 완료 |
| `pre-mortem` | 실패를 가정하고 역추적. Tiger(실재) / Paper Tiger(과장) / Elephant(논의되지 않은 것) 분류 후 Tiger를 launch-blocking / fast-follow / track으로 판정 | [release-gates.md](../2-product/release-gates.md) 게이트 운영 규칙 — 릴리스 전 | 문서 반영 완료 |
| `test-scenarios` | 스토리 인수 조건 → 목적 · 시작 조건 · 역할 · 단계별 관찰 결과 · 엣지 케이스 | [release-gates.md](../2-product/release-gates.md) 종료 판정 근거 · [4-user-stories/](../4-user-stories/README.md) Given/When/Then에서 파생 | 문서 반영 완료 |
| `north-star-metric` | business game 분류(Attention / Transaction / **Productivity**) + North Star 7 criteria 검증 + input metric 3~5개 | [1-vision/success-metrics.md](../1-vision/success-metrics.md) — North Star가 아직 "(후보)" 상태 | **미반영 — 팀 확정 필요** |

`intended-vs-implemented`는 문서화된 의도가 먼저 있어야만 동작한다. 의도가 없거나 낡았다면 그 부재 자체가 첫 발견이다 — 우리는 `pm/`과 `contracts/`가 이미 의도의 원본이므로 코드 repo 쪽 core 5종만 채우면 감사가 성립한다.

## Tier 2 — 시점 대기

| 스킬 (플러그인) | 조건 | 도입 지점 |
|---|---|---|
| `prioritization-frameworks` · `prioritize-features` (discovery/execution) | 지금 가능 | [6-sprints/expansion-backlog.md](../6-sprints/expansion-backlog.md) — 현재 "수집처"이고 정렬 규칙이 없다. RICE/ICE 점수 열 |
| `metrics-dashboard` (discovery) | MVP 2 지표 수집 시작 | `success-metrics.md`의 "측정 시작" 열 → 데이터 소스·시각화·알림 임계값 |
| `release-notes` (execution) | MVP 2 종료 | `6-sprints/mvp-N-review.md` 부록 또는 [tools/github/](../tools/github/README.md) |
| `ab-test-analysis` · `cohort-analysis` · `sql-queries` (data-analytics) | 사용자·데이터 확보 후. MVP 4 자동 개입 수락률 측정 | 미정 |
| `interview-script` · `summarize-interview` (discovery) | MVP 6 실팀 검증 | `5-research/` 하위 신설 |
| `privacy-policy` (toolkit) | 실팀 배포 전 (MVP 5~6) | 회의 **녹음 데이터**를 다루므로 실제로 필요 |
| `opportunity-solution-tree` (discovery) | MVP 3 결정 구조화 범위 확정 시 | `expansion-backlog` → FR 승격 판단 |

## Tier 3 — 제품 레퍼런스 (스킬 설치 X)

| 스킬 | 우리에게 무슨 의미인가 | 대조 대상 |
|---|---|---|
| `summarize-meeting` | **우리 제품이 하는 일 그 자체.** 출력 스키마(date · participants · topic · key decisions · summary points · action items)를 우리 AI 요약 출력과 대조하면 누락 필드가 드러난다 | [3-screens/note-detail.md](../3-screens/note-detail.md) · `heymoa-agent` 요약 프롬프트 |
| `customer-journey-map` | `user-flows.md`는 화면 전이만 있고 감정·페인포인트·기회 축이 없다 | [3-screens/user-flows.md](../3-screens/user-flows.md) |
| `competitor-analysis` · `competitive-battlecard` | 우리 [5-research/competitive/](../5-research/README.md) 4종 딥리서치가 이미 더 깊다. 프레임 대조용 | — |

## 미채택과 근거

| 스킬 | 근거 |
|---|---|
| `user-stories` · `job-stories` · `wwas` | `US-{에픽}.{번호}` + Given/When/Then + 번호 영구 불변 규칙이 이미 확립되고 FR과 1:1 대응 중이다. 형식 교체는 전환 비용만 크다. 단 `job-stories`의 "When [상황]" 프레임은 E8 프로젝트 기억처럼 상황 의존 기능에 부분 차용 가능 |
| `create-prd` · `product-vision` · `product-strategy` · `lean-canvas` · `business-model` · `startup-canvas` · `swot`/`pestle`/`ansoff`/`porters-five-forces` | `1-vision/`·`2-product/`가 이미 그 자리를 채우고 있다. 캔버스를 새로 채우면 방향성 정본이 둘로 갈라진다 |
| `beachhead-segment` · `gtm-strategy` · `gtm-motions` · `growth-loops` · `ideal-customer-profile` · `pricing-strategy` · `monetization-strategy` | GTM·과금은 현재 범위 밖 (MVP 5 "팀 요금제 골격" 시점에 재검토) |
| `marketing-ideas` · `positioning-ideas` · `product-name` · `value-prop-statements` | 제품명·포지셔닝은 확정됨 ([1-vision/differentiation.md](../1-vision/differentiation.md)) |
| `draft-nda` · `review-resume` · `grammar-check` | 팀 운영과 무관 |
| `dummy-dataset` · `analyze-feature-requests` · `sentiment-analysis` · `user-personas` · `user-segmentation` · `market-sizing` · `market-segments` | 사용자·피드백 데이터가 없어 입력이 비어 있다 |

## 설치

```bash
claude plugin marketplace add phuryn/pm-skills
claude plugin install pm-ai-shipping@pm-skills   # intended-vs-implemented / shipping-artifacts
claude plugin install pm-execution@pm-skills     # retro / sprint-plan / strategy-red-team / pre-mortem / test-scenarios
```

`pm-marketing-growth`의 `north-star-metric`은 1회성 사용이므로 플러그인을 깔지 않고 스킬 본문의 프레임만 `success-metrics.md`에 흡수한다.

`pm-ai-shipping`의 커맨드(`/ship-check`, `/document-app`, `/derive-tests`, `/security-audit-static`, `/performance-audit-static`)는 **코드 repo에서 실행**해야 한다. `docs`에서 실행하면 감사할 코드가 없다.

### 결정 필요 — 설치 위치

| 선택지 | 장점 | 비용 |
|---|---|---|
| 개별 개발자 Claude Code | 즉시 사용, 홈서버 설정 변경 없음 | 3인이 각자 설치, 버전 드리프트 |
| Hermes `pm` 프로필 | Slack에서 `/sprint retro` 호출 가능. [heymoa-pm 스킬](../tools/hermes/skills/heymoa-pm/SKILL.md) 전례 있음 | 홈서버 설정 변경 필요. [tools/hermes/README.md](../tools/hermes/README.md)의 "적용 상태 구분" 원칙상 실제 변경 후에만 적용된 것으로 간주 |

권장: Tier 1을 개별 Claude Code로 먼저 검증하고, `retro`·`sprint-plan`처럼 팀 전체가 쓰는 것만 나중에 Hermes `pm` 프로필로 올린다.

## 적용 상태

- [x] 저장소 전수 조사 및 채택 판정
- [x] `pm/` 절차 반영 — sprint-review·sprint-plan·feature-proposal·release-gates·open-issues
- [ ] 플러그인 실제 설치 (위치 결정 후)
- [ ] `success-metrics.md` North Star 확정 (팀 합의 필요)
- [ ] 코드 repo core 5종 문서 — `/document-app`으로 생성, repo별 순차
- [ ] `expansion-backlog`에 RICE 점수 열 추가

문서에 적힌 설치 명령과 Hermes 프로필은 실제로 실행한 뒤에만 적용된 것으로 간주한다.

## 갱신 이력

| 날짜 | 변경 |
|---|---|
| 2026-07-26 | 신설. pm-skills v2.1.0 전수 조사 → Tier 1 8종 채택, 2개 플러그인만 설치 결정 |
