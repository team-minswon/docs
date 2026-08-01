# 인사이트: 기획 단계 산출물 요구 수준 상향 — pm-skills 미채택 판정의 전제가 깨졌다

- 날짜: 2026-07-31
- 출처: 팀 논의 (범위 재설정)
- 기록자:

## 관찰 (사실만)

논의에서 현재 단계와 요구 수준을 아래와 같이 규정했다 (원문).

> 지금은 기획과 산출물의 구체화의 시간이야. 경쟁사 분석, 시장분석, 차별화 포인트를 이전에는 대강 만들어왔다면 지금은 정말로 **기업 보고서에 맞먹을 수준**으로 제대로 각 분류별로 나와야하며, user story 와 flow, 어떤 화면이 있어야하고 (추가 포함), 어떤 기능이 구현되어야하는지, 어떤 기능적 비기능적 요구사항이 있는지 **프로젝트 PRD** 등 모든 핵심 문서가 산출되어야해.
>
> 현재 단계가 다음 MVP2에 넘어가기 전의 기획단계인거야.

현행 [pm/skills/README.md](../../skills/README.md)(2026-07-26 판정)의 미채택 근거:

> | `create-prd` · `product-vision` · `product-strategy` · `lean-canvas` · `business-model` · `startup-canvas` · `swot`/`pestle`/`ansoff`/`porters-five-forces` | `1-vision/`·`2-product/`가 이미 그 자리를 채우고 있다. 캔버스를 새로 채우면 방향성 정본이 둘로 갈라진다 |
> | `dummy-dataset` · `analyze-feature-requests` · `sentiment-analysis` · `user-personas` · `user-segmentation` · `market-sizing` · `market-segments` | 사용자·피드백 데이터가 없어 입력이 비어 있다 |

같은 문서의 Tier 3 판정:

> | `competitor-analysis` · `competitive-battlecard` | 우리 [5-research/competitive/](../../5-research/README.md) 4종 딥리서치가 이미 더 깊다. 프레임 대조용 |

플러그인 설치 현황 (2026-07-31 기준): `pm-execution`(docs), `pm-ai-shipping`(코드 repo 3개). 전략·리서치 계열 7개 플러그인은 미설치.

## 해석

**미채택 판정 자체는 당시 근거로 타당했으나, 전제가 바뀌었다.**

판정의 핵심 근거는 두 가지였다 — (a) 정본이 둘로 갈라진다, (b) 입력 데이터가 없다. 이 중 (a)는 여전히 유효하지만 (b)는 요구 수준이 올라가면서 성격이 달라졌고, 무엇보다 **판정이 암묵적으로 "현행 수준으로 충분하다"를 전제했다.** 논의가 그 전제를 명시적으로 부정했다 — "이전에는 대강 만들어왔다".

세 가지로 나뉜다.

**1. 정본 분리 원칙은 유지해야 한다.** 스킬을 설치해 캔버스를 새로 채우면 `1-vision/`과 중복 정본이 생긴다는 판정은 지금도 맞다. 해법은 설치 여부가 아니라 **산출물의 위치**다 — 스킬은 *프레임*(무엇을 빠뜨렸는지 점검하는 목록)으로 쓰고, 산출물은 기존 층위 문서에 넣는다. `north-star-metric`을 "플러그인을 깔지 않고 프레임만 흡수"하기로 한 선례가 이미 있다.

**2. PRD는 위치를 먼저 정해야 한다.** PRD는 배경·목표·사용자·요구사항·범위·지표를 한 문서에 모으는 형식인데, 우리 체계에서 그 내용은 `1-vision/`(왜)·`2-product/`(무엇)·`3-screens/`(어떻게 보이나)·`4-user-stories/`(어떻게 검증하나)에 **이미 분산 정본으로 존재한다.** PRD를 새로 쓰면 네 층위와 충돌하는 다섯 번째 정본이 생긴다. 두 가지 선택지가 있다:
   - **조립형** — PRD를 각 층위를 참조·인용하는 얇은 문서로 두고, 내용의 정본은 기존 층위에 유지. `pm/README.md`의 "같은 사실을 두 곳에 복사하지 않는다" 원칙과 정합.
   - **대체형** — PRD를 정본으로 승격하고 기존 층위를 그 하위로 재편. 전환 비용이 크고 이미 확립된 FR 번호·에픽 번호 불변 규칙과 충돌한다.

   조립형이 기존 원칙과 정합하나, "기업 보고서 수준의 단일 문서"라는 요구를 만족하는지는 팀 판단이 필요하다.

**3. 리서치 계열 스킬의 입력 부재 문제는 여전히 남는다.** `user-personas`·`user-segmentation`·`market-sizing`은 1차 데이터가 있어야 동작한다. 우리는 아직 설문·인터뷰 결과가 없다 — [시장조사 범위](2026-07-31-market-research-scope.md) 참조. 따라서 이 스킬들은 지금 설치해도 채울 입력이 없고, **2차 자료(문헌·공개 통계·경쟁사 공시)로 채울 수 있는 것**과 **1차 데이터가 필요한 것**을 구분해야 한다. `market-sizing`(TAM/SAM/SOM)은 2차 자료로 가능하고, `user-personas` 정제는 1차 데이터가 필요하다.

**MVP2 진입 전 단계라는 점이 일정 제약이다.** [insight-loop](../../0-operations/insight-loop.md)는 환류를 스프린트 경계에서 일괄 처리하도록 규정하는데, 지금이 바로 그 경계다. 따라서 이 인사이트들의 반영은 MVP2 계획 확정과 같은 시점에 이뤄져야 한다 — [mvp-2-plan.md](../mvp-2-plan.md)가 아직 "초안 — 팀 확정 필요" 상태다.

## 제안 반영

| 층위 | 문서 | 제안 변경 |
|---|---|---|
| skills | [pm/skills/README.md](../../skills/README.md) | **재판정** — `pm-product-strategy`·`pm-market-research` 미채택 근거를 요구 수준 상향에 맞춰 갱신. 프레임 차용 vs 설치를 스킬 단위로 재분류. `create-prd`는 위치 결정(조립형/대체형) 후 판단 |
| research | [5-research/](../../5-research/README.md) | 경쟁사·시장 분석 재작성 범위와 목표 수준 정의. 2차 자료로 가능한 것 / 1차 데이터 필요한 것 분리 |
| product | [2-product/quality-requirements.md](../../2-product/quality-requirements.md) | 비기능 요구사항 재점검 — 논의가 명시적으로 요구 |
| sprints | [6-sprints/mvp-2-plan.md](../mvp-2-plan.md) | 기획 산출물 작업을 MVP2 계획에 포함할지, 별도 기획 스프린트로 분리할지 |
| operations | [0-operations/insight-loop.md](../../0-operations/insight-loop.md) | 이번 경계에서 5건 일괄 환류 — 절차 실행 |

## 상태

- [ ] 스프린트 리뷰에서 논의
- [ ] 문서 반영 완료 (링크: )
