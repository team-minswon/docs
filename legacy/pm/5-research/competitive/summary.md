# 경쟁 분석 종합 — 기능 매트릭스 · 공백 검증 · 전략 시사점

조사일: 2026-07-25 · 세부: [korean.md](korean.md) · [global-notetakers.md](global-notetakers.md) · [meeting-agents.md](meeting-agents.md) · [platform-bundles.md](platform-bundles.md)

![플랫폼 번들·노트테이커·한국어 도구·실행형 Agent 사이의 경쟁 구도](attachment/summary-overview.png)

1. 플랫폼 번들은 회의 기능의 바닥 가격을 낮춘다.
2. 글로벌 노트테이커는 전사와 요약을 빠르게 평준화한다.
3. 한국어 도구는 국내 회의 기록과 사용자 접근성을 선점한다.
4. 실행형 Agent는 외부 업무 자동화까지 넓어진다.
5. HeyMoa는 근거가 연결된 결정과 사람의 승인이라는 교차점에 선다.

## 기능 비교 매트릭스

평가: Strong(시장 선도) / Adequate(기능함) / Weak(제한적) / Absent(없음). HeyMoa는 MVP 1 기준 + (괄호)는 로드맵 목표.

| 역량 | HeyMoa | Tiro | 클로바노트 | Callabo | Otter | Fireflies | Granola | Fellow | Gemini Meet |
|---|---|---|---|---|---|---|---|---|---|
| 한국어 실시간 전사 | Adequate | **Strong** | **Strong** | **Strong** | Absent | Weak | Weak | Weak | Adequate |
| 봇 없는 캡처 (오프라인) | **Strong** | **Strong** | **Strong** | Absent | Absent | Absent | **Strong** | Adequate | Adequate(2026) |
| 요약·Action Item 추출 | Adequate | Adequate | Adequate | Adequate | **Strong** | **Strong** | **Strong** | **Strong** | Adequate |
| 회의 횡단 검색/질의 | Adequate | Adequate | Absent | Weak | Adequate | Adequate | **Strong** | Adequate | Absent |
| **결정 변경 이력·근거 추적** | (Strong 목표) | Absent | Absent | Absent | Absent | Absent | Absent | Weak(검색만) | Weak(섹션만) |
| **변경 영향 분석** | (Strong 목표) | Absent | Absent | Absent | Absent | Absent | Absent | Absent | Absent |
| 이슈 트래커 실행 (GitHub/Linear/Jira) | **Strong**(승인 기반) | Absent | Absent | Weak(전달) | Absent | Adequate(자동) | Weak | Adequate(반자동) | Absent |
| **승인 게이트 (HITL)** | **Strong** | Absent | Absent | Absent | Absent | Absent | Absent | Weak | Absent |
| 회의 중 선택적 개입 | (Strong 목표) | Absent | Absent | Absent | Adequate(음성 Q&A) | Absent | Absent | Absent | Absent |
| 팀 권한·워크스페이스 | Adequate | Adequate | Adequate(기업용) | Adequate | Adequate | Adequate | Adequate | Adequate | 생태계 종속 |

## 차별화 공백 검증 (b)

| HeyMoa 차별화 | 시장 현황 | 판정 |
|---|---|---|
| **D1 결정 변경 이력** | Fellow·Acta가 "결정 검색", Gemini가 "Decisions 섹션"까지 도달. **결정을 1급 객체로 버전·번복·근거 추적하는 제품은 전무** | ✅ **진짜 공백** |
| **D2 변경 영향 분석** | 어떤 제품에서도 발견 못 함 | ✅ **진짜 공백** |
| **D4 승인 기반 실행** | 자동 push(Fireflies·Circleback)·제안(Spinach)·반자동(Fellow)·Planner 한정 승인(MS). **GitHub/Linear 대상 승인 워크플로는 공백** | ✅ 부분 공백 |
| **한국어 + 3요소 결합** | 한국어 강자는 기록·요약에 머묾. 글로벌 에이전트는 한국어 약함 | ✅ **명백한 공백** — 단 Gemini(한국어+무료)·Teams(한국어+승인)가 아래에서 상승 중 |

⚠️ 반론 유의: "결정 이력"은 명시적 니즈보다 잠재 니즈에 가깝다. Granola가 증명한 지불 의사는 "축적된 컨텍스트"이지 "구조화된 결정 로그"가 아니다 — **구조화 비용(사용자 확인 부담)을 낮추는 UX가 성패를 가른다.** → MVP 3 확정 UX 설계의 핵심 제약으로 반영.

## 최대 위협 3 (c)

1. **Tiro** — 같은 시장(한국어)·같은 캡처(봇 없는 데스크톱)·유사 타깃·자금과 레퍼런스(Samsung, Toss). Ask Tiro가 "프로젝트 기억"으로 한 발만 더 가면 직접 잠식. **정면 충돌 경쟁자**
2. **Google Gemini in Meet** — 한국어 지원+개인 구독 확대. Meet 조직에 "무료로 이미 있는 것"이 되는 순간 지불 의사 붕괴. 온라인 회의 수요를 통째로 흡수 가능한 번들 위협
3. **Granola** — $1.5B 밸류로 HeyMoa와 가장 유사한 비전("회의→팀 기억→엔터프라이즈 컨텍스트")을 최대 자본으로 실행. MCP·API로 실행 레이어도 개방. 한국어 개선은 시간문제 — **"한국어 결정 구조화" 깊이로 선점 시간을 벌어야**

차점: MS Teams Facilitator(한국어+승인, Planner 한정), Callabo(국내 유일 Linear 연동)

## 전략 시사점

- "기록 품질"로는 클로바노트·티로와, "에이전트 비전"으로는 Granola·Otter와 싸울 수 없다. **결정 1급 객체 구조화 + 승인 기반 GitHub/Linear 실행을 한국어로 제공하는 제품은 2026-07 현재 없다** — 이 조합이 실증된 공백.
- **시간 창은 좁다**: Gemini "Decisions" 섹션(2026-04), Granola 엔터프라이즈 확장(2026-03)이 같은 방향을 가리킴. MVP 3~4(프로젝트 기억·변경 영향)의 일정 지연은 전략 리스크.
- 가속할 것: 결정 구조화 UX(확인 부담 최소화), 승인 실행의 신뢰 자산화(감사 추적).
- 패리티만 맞출 것: 전사 품질(API 활용), 요약 형식.
- 모니터링: 아래 계획 참조.

## 모니터링 계획

| 대상 | 신호 | 주기 |
|---|---|---|
| Tiro | Ask Tiro의 이력·프로젝트 기능, 이슈 트래커 연동 출시 | 매 MVP 단계 (3주) |
| Gemini in Meet | Decisions 섹션 고도화, 한국어 품질, 오프라인 확대 | 매 MVP 단계 |
| Granola | 한국어 지원, 결정 구조화 기능, MCP 생태계 | 매 MVP 단계 |
| Fireflies/Fellow | 승인 게이트 도입 여부 | 격 단계 |
| 갱신 방법 | 스프린트 리뷰 시 이 폴더 갱신 + [differentiation.md](../../1-vision/differentiation.md) 동기화 | — |
