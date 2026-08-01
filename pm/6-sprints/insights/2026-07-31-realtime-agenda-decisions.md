# 인사이트: 실시간 안건·결정사항 UI 등록 — 안건 개념이 없고 결정은 종료 후에만 생성된다

- 날짜: 2026-07-31
- 출처: 팀 논의 (Microsoft Facilitator 벤치마킹 중 도출)
- 기록자:

## 관찰 (사실만)

논의에서 원하는 기능을 아래와 같이 특정했다 (원문).

> Microsoft의 Facilitator Agent를 벤치마킹하고 싶네
>
> 내가 하고 싶은건 **실시간으로 UI에 안건 및 결정사항이 등록**되는 거

**Microsoft Facilitator 기능** (2026-07-31 조사):

- 실시간 공유 노트 — 참여자 전원이 열람, Copilot 라이선스 보유자는 **공동 편집**
- 아젠다 + 타이머 — 회의 시작 시 아젠다를 채팅에 게시, 회의 중 `@Facilitator` 멘션으로 추가 가능
- 회의 중 Q&A — 회의 내용과 **웹**에서 답변
- 태스크 트래킹(프리뷰) — 멘션으로 생성·갱신·조회, **"Accept to sync"** 승인 후 Planner 반영
- 문서 초안 작성(프리뷰), 종료 시 Recap, timeline 마커·리마인더
- 출처: [MS Support](https://support.microsoft.com/en-us/teams/copilot/facilitator-in-microsoft-teams-meetings) · [MS Learn](https://learn.microsoft.com/en-us/microsoftteams/facilitator-teams) · [Inside Track](https://www.microsoft.com/insidetrack/blog/transforming-meetings-how-were-using-the-new-microsoft-365-copilot-powered-facilitator-feature-at-microsoft/)

**현행 HeyMoa 구조 확인 결과:**

1. **안건(agenda) 개념이 `pm/` 전체에 없다.** `2-product/`·`3-screens/`·`4-user-stories/`를 검색했으나 안건·아젠다·회의 주제 개념이 도메인 모델·화면·스토리 어디에도 정의되어 있지 않다.

2. **요약 3종은 회의 종료 시 생성된다.** [domain-model.md §회의 상태 머신](../../2-product/domain-model.md): "final 세그먼트는 확정 즉시 저장. **요약 3종(overview/actionItems/insights, markdown)은 종료 시 생성**, 실패 시 재분석"

3. **요약 탭은 ENDED에서만 노출된다.** [note-detail.md §S5](../../3-screens/note-detail.md): "탭: 전사 ↔ 요약 (**ENDED만 요약 탭 노출, 진행 중은 전사만**)"

4. **결정 구조화는 MVP 3 설계 예정이다.** [domain-model.md §프로젝트 기억](../../2-product/domain-model.md): "1급 객체(안): Decision·Change·ActionItem… 상태 규칙: AI 추출물은 항상 **제안(proposed) 상태로 저장** → 사용자 확정(confirmed) → 외부 실행(executed)"

5. 근접 항목이 개선 백로그에 있다 — note-detail: "결정·Action Item 하이라이트 인라인 표시 | MVP 3 확정 UI(S14)와 연결 | **아이디어**"

## 해석

**요구를 충족하려면 세 가지가 필요하고, 셋 다 현행에 없다.**

| 필요한 것 | 현행 | 간극 |
|---|---|---|
| 안건 등록·표시 | 개념 자체가 없음 | **도메인 신설** — 회의 전 등록인가, 회의 중 추가인가, 둘 다인가 |
| 결정사항 실시간 추출 | 종료 시 배치 분석 | **분석 파이프라인 전환** — 배치 → 스트림 |
| 회의 중 UI 표시 | 진행 중엔 전사 탭만 | **S5 탭 정책 변경** — ENDED 전용 해제 |

**세 가지 정합 판단이 이 요구를 뒷받침한다.**

**1. 원칙 6(최소 개입)과 충돌하지 않는다.** 이 점이 중요하다. [Agent 재정의](2026-07-31-agent-redefinition.md)에서 Event Agent가 "끼어드는" 성격이라 원칙 6 제약을 받는다고 기록했는데, **실시간 안건·결정 등록은 끼어듦이 아니라 화면에 누적되는 상태 표시(pull)다.** Facilitator가 2026-07 백래시로 미드미팅 토글을 내놓은 것도 *끼어드는 개입*에 대한 반발이지 노트 표시에 대한 것이 아니다. 따라서 이 기능은 원칙 개정 없이 채택 가능하다.

**2. "AI 추출물은 항상 proposed 상태" 규칙과 정합한다.** 실시간으로 등록되는 결정도 proposed로 쌓으면 원칙 2(모든 AI 산출물은 원문 근거와 연결)와 도메인 상태 규칙을 그대로 지킨다. 실시간이라고 해서 확정으로 올리는 것이 아니다.

**3. 실시간 채널이 이미 있다.** [FR-2](../../2-product/functional-requirements.md)의 "STOMP partial/final 세그먼트 push"가 동작 중이므로, 결정 이벤트를 같은 채널에 얹는 구조가 가능하다. 새 인프라가 아니라 기존 채널의 페이로드 확장 문제다.

**핵심 제약은 확인 부담이다.** [open-issues](../../2-product/open-issues.md)의 "확인 부담 UX — 리서치가 성패 요인으로 지목" 항목이 정확히 여기에 걸린다. 결정이 실시간으로 쌓이면 **확인해야 할 것도 실시간으로 쌓인다.** 회의 중에 참여자가 proposed 항목을 계속 확인해야 한다면 회의 자체를 방해한다 — 원칙 6의 취지를 우회로 위반하는 셈이다. 표시만 하고 확인은 종료 후로 미루는 설계가 필요할 수 있다.

**안건이 확보되면 Event Agent의 선행 조건이 풀린다.** [Agent 재정의](2026-07-31-agent-redefinition.md)에서 "방향성 이탈을 판정하려면 회의 주제가 구조화되어 있어야 한다"고 기록했다. 실시간 안건 등록이 그 기반을 제공하므로, **두 기능은 순서 의존이다 — 안건 먼저, Event Agent 나중.**

**MVP 단계 판단이 필요하다.** 결정 구조화는 FR-8로 MVP 3~4에 계획되어 있고, 실시간 추출은 그보다 더 나아간 요구다. 반면 안건 등록만 떼어내면 도메인·UI 추가만으로 MVP 2에 가능할 수 있다 — **안건과 결정을 분리해 단계를 다르게 잡는 선택지**가 있다.

**Facilitator 대비 우리 위치.** 기존 리서치([platform-bundles.md](../../5-research/competitive/platform-bundles.md))가 Facilitator의 "Accept to sync"를 "대형 플랫폼 중 유일한 명시적 승인 게이트"로 기록했는데, 이는 우리 원칙 1과 같은 설계다. **우리가 차별화로 삼은 승인 게이트를 Microsoft가 이미 갖고 있다** — 단 Planner 생태계 한정이고 한국어·크로스툴 워크플로는 약하다. 차별화 근거를 승인 게이트 자체가 아니라 그 적용 범위에서 찾아야 한다.

## 제안 반영

| 층위 | 문서 | 제안 변경 |
|---|---|---|
| product | [2-product/domain-model.md](../../2-product/domain-model.md) | **안건(Agenda) 1급 객체 신설** — 등록 시점(회의 전/중), 소유권(시작자 전용? 참여자 추가 가능?), 결정·발화와의 연결 |
| product | [2-product/functional-requirements.md](../../2-product/functional-requirements.md) | 실시간 안건·결정 등록 FR — FR-8 확장인지 신규인지. **안건과 결정을 분리해 단계를 다르게 잡을지 판단** |
| screens | [3-screens/note-detail.md](../../3-screens/note-detail.md) | S5 탭 정책 변경 (ENDED 전용 해제) 또는 전사 탭 내 안건·결정 패널. 개선 백로그의 "결정·Action Item 하이라이트 인라인 표시"를 아이디어에서 승격 |
| product | [2-product/open-issues.md](../../2-product/open-issues.md) | "확인 부담 UX"에 실시간 시나리오 추가 — 회의 중 확인 요구가 회의를 방해하지 않는 설계 |
| product | [2-product/domain-model.md](../../2-product/domain-model.md) | 분석 파이프라인 배치 → 스트림 전환의 제품 함의 (구현 방식은 각 repo) |
| research | [5-research/competitive/platform-bundles.md](../../5-research/competitive/platform-bundles.md) | Facilitator 항목 심화 — 승인 게이트가 우리 원칙 1과 동일함을 명시하고 차별화 근거 재설정 |
| vision | [1-vision/differentiation.md](../../1-vision/differentiation.md) | 승인 게이트를 차별화 축으로 유지할지 재검토 |

## 상태

- [ ] 스프린트 리뷰에서 논의
- [ ] 문서 반영 완료 (링크: )
