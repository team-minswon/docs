# 경쟁 분석 리프레시 — 정체성 확정 이후의 재판정

조사일: 2026-08-01

- **작성 이유**: 2026-08-01 제품 정체성이 "회의를 입구로 한 프로젝트 기억"으로 확정됐다 ([vision-and-principles](../../1-vision/vision-and-principles.md)). 기존 딥리서치 4종(2026-07-25)은 이 확정 이전에 작성됐고, 전제한 경쟁 축이 다르다.
- **관계**: 기존 문서를 대체하지 않는다. 기존 4종은 2026-07-25 스냅숏으로 보존하고, 이 문서가 **재판정과 갱신분**을 담는다.
- **방법**: WebSearch·WebFetch 딥리서치 4트랙 병렬. 1차 출처(제품사 공식 문서·요금 페이지·릴리스 노트) 우선, 2차 출처는 등급 표기.
- **표기 규칙**:
  - **【사실】** = 출처 URL로 확인한 것. 출처 없는 문장은 이 표기를 쓰지 않는다.
  - **【해석】** = 우리 판단. 근거는 인접 【사실】.
  - **미확인** = 조사했으나 1차 근거를 찾지 못한 것. **추측으로 채우지 않았다.**
  - `[1차]` 제품사 공식 · `[2차]` 언론·리뷰·커뮤니티
- **조사 한계**: 세션 WebSearch 예산(200회)을 전량 소진했다. 후반부는 WebFetch만 사용했으며, JS 렌더링 페이지(다글로·Callabo 구독료·Zoom 한국 가격)는 본문 추출에 실패해 미확인으로 남았다. §10에 미확인 항목을 전부 나열한다.

---

## 0. 경영 요약

### 0-1. 우리 차별화 축의 생사 (요약)

| 축 | 2026-07-25 판정 | 2026-08-01 재판정 | 근거 |
|---|---|---|---|
| **D1 결정 이력** | ✅ 진짜 공백 | ⚠️ **절반 사망** — "결정 추출·구조화·근거 링크·관계 그래프"는 tiro Wiki가 이미 한국어로 제공. **남은 것은 "결정의 변경·번복·현재 유효성" 뿐** | §3-1 |
| **D2 변경 영향 분석** | ✅ 진짜 공백 | ✅ **여전히 공백** — 어떤 제품에서도 확인되지 않음 | §7-3 |
| **D3 회의 중 선택적 개입** | (Strong 목표) | ❌ **선점당함** — tiro "실시간 능동형 AI 보좌관"(2026-06-29), MS Facilitator 아젠다 타이머·미해결 질문 감지(로드맵 2026-08) | §3-1, §5-1 |
| **D4 승인 기반 실행** | ✅ 부분 공백 | ✅ **여전히 부분 공백** — 승인 게이트는 **흔해지지 않았다**. 확인된 보유 제품은 MS Facilitator(Planner 한정·조건부)와 Spinach 2곳뿐 | §8-1 |
| **오프라인 대면 캡처** | Strong(우위) | ❌ **차별화 소멸** — Google이 2026-04 대면 + Zoom/Teams 회의까지 흡수 | §5-2 |
| **한국어 + 위 축 결합** | ✅ 명백한 공백 | ✅ **가장 단단하게 남은 축** — 단 tiro라는 예외가 있다 | §7-2 |
| **원문 근거 연결** | 우리 원칙 2 | ❌ **차별화 아님 — 기준선** — Otter·Fireflies·Granola·tiro·Knoi 모두 보유 | §6 |

### 0-2. 확인된 시장 공백 상위 3

1. **결정의 "변경·번복·현재 유효성" 추적** — 결정을 *뽑는* 제품은 여럿(tiro Wiki, Gemini Decisions 섹션, Knoi 템플릿). 결정이 **바뀌었을 때 이전 결정을 무엇으로 처리하는지** 정의한 제품은 0개.
2. **한국어 + 결정 구조화의 교차점** — Google Decisions 섹션은 **영어 전용**, Zoom은 결정 섹션 없음, MS는 회의 1건 내부. 한국어로 결정을 다루는 곳은 tiro·Knoi뿐이고 둘 다 회의 간 추적이 없다.
3. **한국 결제 현실에 맞춘 소규모 팀 가격대** — 글로벌 미팅노트 도구 중 **KRW를 표시하는 곳이 한 곳도 없다**. 심지어 한국 제품 tiro도 USD로 받는다. 한국 협업툴 실거래가는 인당 월 3,000~11,000원인데, 글로벌 도구는 $13~29(약 19,000~42,000원)다.

### 0-3. 가장 큰 위협 1

**tiro.** Gemini도 Granola도 아니다. tiro는 2026년 상반기에 **"기록 → 위키 → 에이전트"**라는 3단계 서사로 제품을 재정의했다 `[1차]`. 이것은 우리 한 줄 요약 "녹음은 입구고, 남는 것은 프로젝트 기억이다"와 **같은 문장이다.** 우리보다 먼저, 한국어로, 이미 출시된 상태로. 상세: §8-2.

---

## 1. 기존 딥리서치 4종 재평가

각 문서가 **암묵적으로 전제한 경쟁 축**을 식별하고, 새 정체성("전사가 끝난 다음에 무엇이 남는가") 기준으로 판정한다.

### 1-1. `korean.md` (2026-07-25)

| 항목 | 내용 |
|---|---|
| **전제한 경쟁 축** | **전사 품질 + 요약 + "실행 계층까지 갔는가"**. 소결이 "한국어 강자 4곳 모두 기록·요약 단계에 머묾"으로 끝난다 — 즉 **경쟁사가 요약에서 멈춘다**는 것이 논증의 축이었다 |
| **여전히 유효** | 클로바노트·다글로가 요약에서 멈춘다는 판정은 유효. 리턴제로 Callabo의 "요약 전달 중심, 승인 워크플로 아님" 판정도 유효 |
| **무효화** | **"tiro는 Ask Tiro 검색은 있으나 회의 간 결정 변경 추적·프로젝트 축적 없음"** — 이 문장이 무너졌다. tiro Wiki가 2026년 상반기에 사람·주제·**결정**을 엔티티로 자동 추출하고 관계 그래프로 연결한다 `[1차: docs.tiro.ooo/ko/guide/notes/wiki]`. "프로젝트 축적 없음"은 더 이상 사실이 아니다 |
| **공백(누락)** | ① **SKT 에이닷 노트** — 2026-06 정식 출시, 전면 무료, 베타 1주 30만 명 `[2차]`. 조사 대상에 없었다 ② **Knoi(버즈니)** — 회의 횡단 질의 + 출처 제시를 명시적으로 내세우는 유일한 국내 제품 ③ **캐럿·하이퍼노트·AI레포토·회의록(hoirock)** ④ 클로바노트 **개인 유료 플랜이 존재하지 않는다**는 사실 (기존 문서의 "유료 월 9,900원 3,000분"은 오류) |

### 1-2. `global-notetakers.md` (2026-07-25)

| 항목 | 내용 |
|---|---|
| **전제한 경쟁 축** | **캡처 방식(봇 유무) + 한국어 약점**. "한국어는 공통 약점 — HeyMoa의 선점 시간 창"이 결론 |
| **여전히 유효** | Otter 한국어 **미지원** 확인 `[1차: help.otter.ai 지원 언어 6종]`. Granola **데스크톱 한국어 미지원**(모바일만) 확인 `[1차: docs.granola.ai]`. Fathom은 한국어 전사는 되나 **요약 번역 6개 언어에서 한국어 제외** `[1차]`. → **한국어 약점은 실재한다** |
| **무효화** | "봇 없는 로컬 캡처가 Granola/HeyMoa의 우위"라는 전제. Otter가 2026-04 Otter for Desktop을 냈고 `[1차]`, Notion·tiro·Knoi 모두 봇 없는 캡처를 한다. **봇 유무는 더 이상 축이 아니다** |
| **공백(누락)** | ① **Read AI가 한국어를 전사·요약·액션아이템까지 지원**한다는 사실(2025-02-17 추가) `[1차]` — 기존 문서는 Read를 "무단 봇 평판 이슈"로 축소했다 ② **Fireflies 한국어 공식 지원**(ko, ko-KR) `[1차]` ③ Granola의 Spaces·API·MCP(2026-03) |

### 1-3. `meeting-agents.md` (2026-07-25)

| 항목 | 내용 |
|---|---|
| **전제한 경쟁 축** | **외부 도구 쓰기의 자율성 스펙트럼** — 자동 push < 제안 < 반자동. "완전한 승인 워크플로 + GitHub/Linear는 공백" |
| **여전히 유효** | 스펙트럼 판정 전부 유효. Fireflies auto-push, Circleback automations 무승인 재확인 `[1차: support.circleback.ai — automations 18개 문서에 approval/review 언급 없음]` |
| **무효화** | 없음. **오히려 강화됐다** — 시장 서사가 승인 반대 방향(자율 실행)으로 가고 있다 (§8-1) |
| **공백(누락)** | ① **Spinach가 명시적 승인 게이트를 갖고 있다** — "Spinach holds tickets for your approval… before they reach your team" `[1차: spinach.ai 블로그·헬프센터]`. 기존 문서는 "제안(suggest)"으로 약하게 기술했으나 실제로는 draft → 검토·수정 → 승인 → push의 완결된 워크플로다 ② **Fellow만 아젠다를 1급 기능으로 다룬다**(AI Agenda Builder) — 안건 관리 축이 기존 매트릭스에 없었다 |

### 1-4. `platform-bundles.md` (2026-07-25)

| 항목 | 내용 |
|---|---|
| **전제한 경쟁 축** | **번들의 생태계 종속 + 문서 단위 산출물(축적 없음)**. "온라인 회의를 잠식하나 오프라인·크로스플랫폼은 못 온다" |
| **여전히 유효** | "문서 단위 산출물, 프로젝트 축적 없음"은 3사 모두 유효. MS는 결정 요약이 **회의 1건 안에 갇혀** 있고, Zoom은 decisions 전용 섹션 자체가 없다 `[1차]` |
| **무효화** | **가장 크게 무너진 문서다.** ① "Gemini는 Meet 안에서만" → **2026-04-23 Cloud Next '26에서 대면 회의 + Zoom/Teams 회의까지 흡수** `[1차: workspace.google.com/blog]`. ② "MS Facilitator만 승인 게이트, Planner 한정" → 승인 게이트는 맞으나 **범위가 더 좁다**: AI가 자동 추출한 task에만 걸리고, 사용자가 지시한 task는 게이트 없이 자동 sync `[1차]` ③ "Zoom AI Companion 3.0" → **ZoomMate(2026-06-01)로 에이전틱 계층이 분리**됐고 별도 $20/user/mo다 `[1차]` |
| **공백(누락)** | ① **Google Decisions 섹션의 실제 스펙** — 2026-04-30 공식 발표, Aligned/Needs further discussion/Disagreed/Shelved 4상태, **영어 전용** `[1차]`. 기존 문서는 "섹션 추가"로만 기술 ② **Google Drive Projects**(2026-04-22 GA) — 프로젝트 단위 공유 지식 베이스 ③ MS Teams Rooms QR 대면 노트(Preview) + 로드맵 560318/560700(2026-08 목표) |

### 1-5. `summary.md` 매트릭스의 갱신 필요 셀

| 셀 | 기존 값 | 2026-08 실제 | 심각도 |
|---|---|---|---|
| tiro × 결정 변경 이력·근거 추적 | Absent | **Adequate**(결정 엔티티 + 근거 링크 + 그래프. 변경 이력만 없음) | 🔴 치명 |
| tiro × 회의 중 선택적 개입 | Absent | **Adequate**(실시간 능동형 AI 보좌관) | 🔴 치명 |
| Gemini Meet × 봇 없는 캡처 | Adequate(2026) | **Strong**(대면 + 타 플랫폼 회의 흡수) | 🟠 높음 |
| Gemini Meet × 결정 변경 이력 | Weak(섹션만) | **Weak — 단 4상태 추적. 영어 전용** | 🟡 중간 |
| Otter × 한국어 실시간 전사 | Absent | Absent (유지 — 확인됨) | — |
| Granola × 한국어 | Weak | **Weak(모바일만) — 데스크톱 Absent** | 🟡 중간 |
| (신규 행) 에이닷 노트 · Knoi · Notion | 없음 | 추가 필요 | 🟠 높음 |

---

## 2. 조사 범위와 대상

| 군 | 대상 | 조사 깊이 |
|---|---|---|
| 한국 | 클로바노트, tiro, 다글로, 리턴제로(Callabo/VITO), **에이닷 노트(신규)**, **Knoi(신규)**, 회의록(hoirock), 캐럿, 하이퍼노트, AI레포토, 두레이 AI | 1차 문서 + 요금 페이지 |
| 글로벌 노트테이커 | Otter, Fireflies, Granola, Fathom, Read AI, Circleback, Fellow, Spinach | 1차 요금·언어·연동 문서 |
| 플랫폼 번들 | MS Teams Copilot/Facilitator, Google Gemini in Meet/Workspace, Zoom AI Companion/ZoomMate | 1차 지원 문서 + 릴리스 노트 + 로드맵 |
| 인접 | Notion AI, Linear, Slack AI, Cloverpop, Engram | 1차 요금·헬프 문서 |

---

## 3. 한국 시장 갱신 (2026-08 기준)

### 3-1. tiro — 【사실】 제품이 재정의됐다

【사실】 tiro는 자사 서비스를 **3단계**로 기술한다 `[1차: docs.tiro.ooo/ko/guide/start/overview]`:

> "티로는 회의·강의·통화를 자동으로 받아 적고 요약하는 AI 노트테이커예요. **기록이 쌓이면 조직의 지식이 되고, AI 에이전트가 그 지식으로 일해요.**"
> - **기록**: "회의·통화·강의를 녹음하면 자동으로 받아쓰기와 요약이 만들어져요."
> - **위키**: "기록에 흩어진 **사람·주제·결정**이 조직의 언어로 자동 정리돼요."
> - **에이전트**: "Ask Tiro와 Claude 같은 AI가 그 지식을 바탕으로 우리 팀 맥락을 알고 일해요."

【사실】 **Tiro Wiki 스펙** `[1차: docs.tiro.ooo/ko/guide/notes/wiki]`:

| 항목 | 확인된 내용 |
|---|---|
| 엔티티 종류 | 회의에 등장한 **사람** / 반복 언급되는 **주제** / 합의된 **결정** 3종 |
| 자동 생성 | "노트를 작성하시는 순간부터 위키가 자동으로 채워집니다. 별도로 페이지를 만드실 필요가 없습니다" |
| 원문 근거 | "그 페이지가 어느 노트의 어느 발언에서 나왔는지 가리키는 링크입니다. **클릭하면 해당 노트 문단으로 바로 이동하면서 하이라이트됩니다.**" |
| 관계 그래프 | "사람·주제·결정이 관계선으로 이어진 지도" — hover/click/drag 지원. **위키 그래프에서 폴더 필터 사용 가능**(2026-07-02) |
| 제약 | **Pro 플랜($13/월) 이상** + 워크스페이스에서 명시적 활성화 필요. 초기 처리는 **최근 3개월치 노트만** |
| **결정 변경 추적** | **문서에 없음** — 결정의 상태 전이·버전·번복·"현재 유효한 결정" 개념이 기술되어 있지 않다 |

【사실】 **2026년 상반기 릴리스** `[1차: docs.tiro.ooo/ko/updates]` — 원문 인용:
- 2026-06-29 "**실시간 능동형 AI 보좌관**을 사용할 수 있어요" / "**의사결정 추출**이 누락되지 않도록 개선됐어요"
- 2026-07-02 "위키 페이지의 공개 범위를 직접 설정할 수 있어요" / "위키 그래프에서 폴더 필터를 사용할 수 있어요"
- 2026-01-26 "Slack 연동과 자동화를 설정할 수 있는 UI가 직관적으로 개선됐어요"
- 2026-07-24 Outlook 캘린더 실시간 동기화 · 2026-07-16 실시간 음성 인식 연결 안정성 · 2026-07-12 녹음 중 동시 번역

【사실】 **Ask Tiro** `[1차: docs.tiro.ooo/ko/guide/notes/ask-tiro]`: ① 단일 노트 ② 폴더 전체 ③ **워크스페이스 전체** 3단 스코프. 권장 질문 예시가 "주요 결정사항들을 알려줘". 답변에 **번호 인용**, 클릭 시 원문 문단 점프. 워크스페이스 전체 질의는 웹/데스크톱 전용.

【사실】 **외부 쓰기는 약하다** `[1차: docs.tiro.ooo/ko/guide/automation, /developers/mcp/tools/overview.md]`:
- 네이티브 쓰기는 **Slack 자동 공유가 유일**. Notion/Confluence는 마크다운 내보내기 수준.
- MCP 21개 툴 중 쓰기는 `update_note`·`update_folder`·`move_folder`·`reorder_folders` **4개뿐이며 전부 tiro 내부 대상**. 외부 태스크 생성 도구 없음.
- **승인 게이트 없음** — Slack 자동화는 녹음 종료 시점 자동 실행. 공식 문서에 "공유 링크는 비밀번호 없는 공개 링크이니 민감한 회의는 자동 공유 대상에서 제외하라"는 경고가 있다.
- 웹훅 이벤트 스키마에 **액션아이템·결정사항이 1급 필드로 없다** `[1차: /ko/developers/webhooks/events/schema.md]`.

【사실】 **가격** `[1차: tiro.ooo/pricing]`: 무료(가입 시 300분 크레딧, 노트당 50분) / Lite **$7**(300분) / Pro **$13**(1,000분, +화자분리 +Wiki) / Max **$29**(무제한) / Team **$29/시트** / Enterprise 문의. 연간 = 10개월치. 초과분 $0.025/분. 사업자등록번호 입력 시 VAT 10% 면제.

【해석】 tiro는 "결정을 뽑아 지식 그래프에 꽂는 것"까지 이미 왔고, 우리가 그 다음에 하려던 것(**결정이 바뀔 때 무슨 일이 일어나는가**)만 남겨두었다. 그리고 그 다음 칸은 tiro가 못 하는 게 아니라 **아직 안 한 것**으로 봐야 한다 — 위키·그래프·근거 링크라는 어려운 부분을 이미 끝냈기 때문이다.

### 3-2. 클로바노트 — 【사실】 개인 유료 플랜이 없다

【사실】 **개인용은 무료 단일 플랜**이며, 유료 결제 수단 자체가 없다 `[2차: smarttechnote.com, postcrue.com, linkareer 커뮤니티 — 공식 도움말 인용]`. 월 300분, 개인정보 수집·이용 동의 시 최대 600분. ⚠️ 기존 `korean.md`의 "유료 월 9,900원 3,000분"은 **오류**다.

【사실】 **기업용(네이버웍스 클로바노트) 요금** `[1차: naver.worksmobile.com/pricing/clovanote/]` — **좌석당이 아니라 도메인(기업) 단위 과금**, 세금 별도, 연간 계약 시 최대 20% 할인:

| 플랜 | 월간 | 연간(월 단가) | 월 변환시간 | AI 요약/월 | 화자 식별 | API |
|---|---|---|---|---|---|---|
| Lite | ₩20,000 | ₩18,000 | 1,000분 | 25회 | ✗ | ✗ |
| Team | ₩108,000 | ₩86,500 | 6,000분 | 150회 | ✗ | ✗ |
| Business | ₩510,000 | ₩423,000 | 30,000분 | 750회 | ✓ | ✗ |
| Business Plus | ₩1,920,000 | ₩1,651,000 | 120,000분 | 3,000회 | ✓ | ✓ |

【사실】 **2026-04 정기 업데이트** `[1차: naver.worksmobile.com/notice/96944/]`: **화자 자동 식별** 신규 추가 · 설정의 **"서비스 연동" 메뉴 삭제** · 공유 노트 알림 분리 · 스크린샷 제한 확대.

【해석】 "서비스 연동 메뉴 삭제"는 네이버가 **외부 도구 연동을 축소하고 네이버웍스 생태계 안으로 수렴**시키는 신호다. 클로바노트는 실행 계층 경쟁에서 이탈 중이다. 동시에 **개인 유료가 없다는 것**은 한국 개인 사용자의 "AI 회의록 = 공짜"라는 기준선을 네이버가 계속 유지한다는 뜻이며, 이것이 우리 유료화의 최대 심리적 장벽이다.

### 3-3. SKT 에이닷 노트 — 【사실】 대형 신규 진입 (기존 리서치 누락)

| 항목 | 내용 | 출처 |
|---|---|---|
| 정식 출시 | **2026-06-23 발표 / 6-29 전환** (베타 1년) | `[2차: newsway, news1]` |
| 초기 지표 | 2025-06 베타 출시 **1주 만에 누적 30만 명** | `[2차: newsway]` |
| 가격 | **전면 무료**. 정식 전환 후에도 기존 제공량 유지. 유료화 추진 중이나 구간·가격 **미확정** | `[2차: news1, mt.co.kr]` |
| 기능 | 실시간 받아쓰기 → 종료 시 템플릿 요약. 파일 최대 180분 | `[2차]` |
| 2026-04-03 업데이트 | **도식화**(회의록 → 다이어그램 자동 변환) · **폴더 분류** · 앱 내 직접 편집 · 선택 공유 | `[2차: ddaily]` |
| 결정 구조화 / 횡단 질의 / 외부 쓰기 | **모두 미확인** | — |
| 한계 | SKT 가입자 타깃 | `[2차]` |

### 3-4. Knoi (버즈니) — 【사실】 횡단 질의를 명시적으로 내세우는 유일한 국내 제품

【사실】 `[1차: knoi.ai/ko/service/features]` `[2차: buzzni.com/news/420, zdnet]`
- 2025-08-26 정식 출시. 2026-04-28 크롬 확장 출시.
- 가격: **무료 월 300분** / **Pro 월 ₩23,200**(녹음 무제한 + 파일 업로드) / Enterprise 문의.
- **Ask Knoi**: "모든 미팅을 검색하고, **출처와 함께** 답변" (Beta).
- 원문 근거: "전사 텍스트를 클릭하면 해당 시점으로 바로 이동".
- 결정사항: "의사결정, 액션 아이템을 한눈에 파악" — **AI 요약 내 섹션 수준이며 독립 객체 아님**.
- 외부 연동: Slack·Notion·Google Docs·PDF·Word·Markdown **원클릭 내보내기만**. 태스크 생성 없음.
- 실시간 전사 정확도 98% 주장(자사), 12개 언어, 화자분리, 오프라인 대면 지원.

### 3-5. 리턴제로 Callabo — 【사실】 안건 정리가 상대적 강점

【사실】 `[1차: callabo.ai/ko, /ko/pricing]`
- 플랜: Free(1시트, **5시간**, AI 기능 없음) / Personal(20시간) / Team(5시트+, 100시간) / Business(25시트+, 500시간+) / Enterprise.
- ⚠️ **기본 구독료가 공식 요금 페이지에 렌더링되지 않는다** → **미확인**. 확인된 부가 요금만: 시트 추가 **월 ₩20,000**, 초과 녹음 시간당 Free ₩2,000 / Personal ₩1,800 / Team ₩1,000. 연간 최대 75% 할인 표기.
- **"주요 논의 사항"을 안건별로 자동 정리** — 안건 축에서 국내 최상위.
- 액션아이템에 **타임스탬프 레퍼런스** 명시. **"관련 미팅 연결"** 기능 존재.
- 연동 40개+ (Meet/Teams/Zoom/Webex, Google·Outlook 캘린더, Slack, Notion, Confluence, Salesforce·HubSpot·Pipedrive, **Linear**, Zapier). **Linear/Notion에 태스크를 생성하는지, 승인 게이트가 있는지는 모두 미확인.**
- 마케팅 문구: "대면 회의도 이제 자유롭게 기록하세요". ISO/IEC 27001 (2027-12-25까지 유효).
- 2026-07-28경 iOS v5.260728.1: 통화녹음 파일 자동 인식·전화번호 연동.

### 3-6. 다글로 — 【사실】 회의록 전용에서 이탈 중

【사실】 `[준1차: daglo.ai/blog "2026년 다글로 완벽 가이드", 2026-03-06]` `[2차: linkareer 2026-04-21]`
- ⚠️ **가격 출처 상충** — A안: Pro ₩14,900 / Premium ₩24,900. B안: Pro ₩11,900 / Premium ₩16,580. **어느 쪽이 현재가인지 미확인.**
- 무료: 모바일 앱 녹음 받아쓰기 무제한 / 파일·YouTube 업로드 월 4시간 / AI 채팅 30회·템플릿 요약 7회.
- 14개 언어, 요약은 **4,000자 이상**이어야 동작.
- **멀티 LLM AI 채팅**(GPT·Gemini·Claude·Perplexity·Grok), PDF 분석, AI 슬라이드 생성 → **"세상 모든 AI를 한 번에" 올인원 플랫폼으로 리브랜딩**.
- 결정 구조화·횡단 질의·외부 쓰기 **모두 미확인(근거 없음)**.

【해석】 다글로는 회의록 전용 경쟁자에서 이탈해 **개인 생산성 도구**로 이동했다. 우리 직접 경쟁 세트에서 강등해도 된다.

### 3-7. 기타 국내

| 제품 | 확인된 사실 | 출처 |
|---|---|---|
| **회의록(hoirock)** — 위레이저 | 2026-02-10 정식 런칭. 실시간 요약 + 핵심 정리 + 액션아이템 자동 추출. **요금제 미확인** | `[2차: startupn, besuccess, elec4]` |
| **캐럿(Caret.so)** | 커스텀 템플릿, "슬랙·이메일 등 외부 연동이 잘 되어 있음", API 우수, 엔터프라이즈 감사 로그. IT 용어 인식 우수 평. **요금 미확인** | `[2차: teamcandid.kr, callabo 비교글]` |
| **하이퍼노트** | 완전 무료·로컬 처리. **한국어 지원 취약** 평 | `[2차: teamcandid.kr]` |
| **AI레포토** | 온프레미스/SaaS 선택, 최대 20명 화자분리, 회의 URL 봇 자동 입장 | `[2차]` |
| **NHN두레이 AI** | 화상회의 요약, 멀티 LLM, Dooray AI Agent. **AI Lite 월 15,000원/라이선스**, AI Premium 250,000원 | `[1차: dooray.com/home/pricing]` |
| 잔디·카카오워크 AI 회의 기능 | **미확인** (검색 예산 소진) | — |

---

## 4. 글로벌 노트테이커 갱신

### 4-1. 요약표 (【사실】, 전부 1차 출처)

| 제품 | 한국어 | 가격 (USD/user/mo) | 결정 객체 | 원문 근거 링크 | 횡단 질의 | 외부 쓰기 | 승인 게이트 |
|---|---|---|---|---|---|---|---|
| **Otter** | ❌ **미지원** (En/Es/Fr/De/Ja/Zh 6종) | Free 300분·대화당 30분 / Pro $8.33(연)·$16.99(월) / Business $19.99(연)·$30(월) | ❌ 자사가 한계 인정 | ✅ 요약→트랜스크립트 점프, "View in transcript" | ✅ Otter AI Chat | Notion·Gmail 등 | ❌ "the moment a call ends" 즉시 push |
| **Fireflies** | ✅ ko / ko-KR 공식 (자사 90%+ 주장, 독립검증 없음) | Free 400분 저장·20 credits / Pro $10(연)·$18(월) / Business $19(연)·$29(월) / Ent $39 | ❌ | ✅ AskFred 타임스탬프 + jump-to-moment | ✅ AskFred | Jira·Asana 태스크 자동 생성 | ❌ auto-push 기본 (수동 선택 경로는 별도 워크플로) |
| **Granola** | ⚠️ **모바일만** (데스크톱 10개 언어에 Korean 없음) | Free(히스토리 제한) / Business $14 / Ent $35 | ❌ | ✅ source-linked citations | ✅ Granola chat, Spaces | 네이티브 이슈트래커 쓰기 **없음** (Zapier/MCP 경유) | N/A |
| **Fathom** | ⚠️ 전사 ✅ / **요약 번역 6개 언어에서 한국어 제외** | Free 무제한 녹음·전사 / Premium $16(연)·$20(월) / Team $15(연)·$19(월) / Business $25(연)·$34(월) | ❌ | 미확인 | ✅ Ask Fathom (Team+ 계정 전체) | CRM field sync | 미확인 |
| **Read AI** | ✅ **전사·요약·액션아이템 전부** (2025-02-17 추가) | Free 월 5회 / Pro $15(연)·$19.75 / Ent $22.50(연)·$29.75 / Ent+ $29.75(연)·$39.75 | ❌ | 미확인 | ✅ Ask Read (미팅+이메일+메시지) | Jira·Confluence·Notion·Asana 연동 | 미확인 |
| **Circleback** | ✅ 100+ 언어, 산출물 133개 언어 | Individual $20.83(연)·$25 / Team $25(연)·$30 | ❌ | 미확인 | ✅ | **Linear 이슈 자동 생성 + 자동 assignee** | ❌ 헬프센터 18개 문서에 approval 언급 없음 |
| **Fellow** | 미확인 | Free(AI 노트 5개 평생) / Team $7(연)·$11 / Business $15(연)·$23 / Ent $25 | ❌ (검색만) | 미확인 | ✅ Ask Fellow ("key decisions") | Jira 양방향 동기화 | 미확인 |
| **Spinach** | 미확인 | Free / Pro $2.90/회의시간 / Business $19(연)·$29 `[2차 — 공식 페이지 fetch 실패]` | ❌ | 미확인 | 미확인 | Jira·**Linear**·Asana·Trello·ClickUp·Monday | ✅ **있음 (필수)** |

### 4-2. 결정적 인용 — Otter가 스스로 인정한 공백

【사실】 Otter 자사 블로그 `[1차: otter.ai/blog/best-decision-tracking-software, 2026-07-08]`:

> "Otter produces narrative meeting output, so teams needing formal governance records **with enforced rationale and rejected-alternatives fields** may need to pair it with a structured template."

같은 글이 대안으로 제시한 것은 Cloverpop·Loomio·Notion·Confluence·Coda — **전부 노트테이커가 아니다.**

【해석】 시장 리더가 "결정 추적" 카테고리 글을 썼다는 것 자체가 **수요 신호**이고, 동시에 **자사 제품으로 못 한다고 인정**한 것이다. 이 두 가지가 같은 문서에 있다.

### 4-3. Spinach의 승인 게이트 (기존 리서치 과소평가)

【사실】 `[1차: spinach.ai/blog/automatically-create-jira-tickets-from-zoom-meeting-notes, help.spinach.ai]`:

> "Spinach **holds tickets for your approval**, giving you time to verify summaries, add missing details, and correct any misassigned owners **before they reach your team**."

Spinach 대시보드에서 draft 티켓 검토 → 필드 조정 → 원클릭 push. Slack에서도 "Click Create to add a ticket to your board".

【해석】 이것은 우리 FR-6 승인 카드와 **거의 동일한 설계**다. 다행히 Spinach는 직원 13~14명 규모의 스크럼 특화 제품이고 한국어 지원이 미확인이다 — **위협도는 낮지만 "우리가 유일하다"는 주장은 못 한다.**

---

## 5. 플랫폼 번들 갱신

### 5-1. Microsoft Teams — Facilitator "Accept to sync"의 정확한 범위

【사실】 공식 지원 문서 원문 `[1차: support.microsoft.com/en-us/teams/copilot/facilitator-in-microsoft-teams-meetings]`:

> "Facilitator automatically captures tasks during the meeting that you can access in Notes. **Select 'Accept to sync' in Follow-up tasks to sync these tasks to Planner.**"
> "You can also ask Facilitator directly through the meeting chat to create, edit, and assign other tasks. **The tasks that you ask Facilitator to create automatically syncs to Planner.**"

【사실】 **2단 경로 구조**:

| 경로 | 승인 게이트 |
|---|---|
| Facilitator가 대화에서 **자동 추출**한 task | ✅ "Accept to sync" 수동 승인 필요 |
| 사용자가 채팅에서 **직접 요청**한 task | ❌ 게이트 없이 자동 sync |

【사실】 **범위 제약**:
- sync 대상은 **Planner 단 하나**. To Do·Loop·외부 도구는 공식 문서에 언급 없음 → 미확인.
- Loop는 sync 대상이 아니라 노트 **저장 포맷**이었고, **Loop 파일 생성은 2026-07-31부로 지원 종료** `[1차: learn.microsoft.com/microsoftteams/facilitator-teams]`.
- ⚠️ **GA 상태 충돌**: Learn 관리자 문서(ms.date 2026-07-16)는 task tracking을 **public preview**로 표기하고 Teams Public Preview 참여를 요구한다. 반면 Message Center MC1155927(2025-12-05)은 GA 전환·2026년 1월 말 롤아웃 완료로 기술 `[2차 아카이브]`. **최신 1차 문서 기준으로는 preview로 보는 것이 안전하다.**
- 누가 Accept 할 수 있는지 **미확인**.

【사실】 **기타 Facilitator 스펙**:
- 실시간 협업 노트(GA), "**Summarizes key decisions** and open questions" — **회의 1건 내부 한정**.
- **아젠다 감지 + 타이머**(초대장·Loop 컴포넌트에서 아젠다 읽음, 중간/마무리 리마인더, 초과 알림) — GA.
- **한국어 지원 ✅** (38개 언어 목록에 Korean 명시). 단 **Audio Recap은 한국어 미지원**(8개 언어 전용).
- 제약: **예약된 회의만**(instant meeting·통화·채널 회의 미지원), 1:1/그룹 채팅·외부 federated 회의 미지원, 외부 참가자 노트 접근 불가, **단일 언어만 — 선택 언어와 실제 발화가 다르면 노트가 아예 생성되지 않음**.
- 대면: **Teams Rooms 콘솔 QR 스캔**으로 즉석 대면 회의 지원 — 단 **Windows Public Preview**, Teams Rooms **Pro** 라이선스 필요, **"only the person who scans the QR code is identified"**(나머지는 Speaker 1, 2…) `[1차: learn.microsoft.com/microsoftteams/rooms/facilitator-teams-rooms]`.
- 로드맵 560318(Windows)/560700(Android) "AI-powered notes for in-person meetings" **2026년 8월 목표**, 558341 미해결 질문 자동 감지·웹 검색 답변, 558933 "AI-generated meeting archive for knowledge retention" `[2차: sharepointstuff 로드맵 인용]`.

【사실】 **회의 간 결정 추적은 없다.** Copilot Memory는 **개인** 선호 저장(Preview, 감사 로그 없음), Work IQ는 API 계층, Copilot Notebooks는 **수동 큐레이션**이며 회의 자동 편입 근거 없음 `[1차: learn.microsoft.com]`.

【사실】 **가격**: M365 Copilot $30/user/mo(연간) = **한국 ₩40,500/user/mo, VAT 별도** `[1차: microsoft.com/ko-kr/microsoft-365/copilot/pricing/enterprise]`. Copilot Business 애드온(300석 이하) $18 프로모션. **Facilitator는 M365 Copilot 라이선스 필수.** 라이선스 없는 참가자도 노트를 볼 수는 있으나 Facilitator를 켜거나 프롬프트할 수 없다.

### 5-2. Google — 【사실】 대면 회의 차별화가 소멸했다

【사실】 **2026-04-23 Google Cloud Next '26** `[1차: workspace.google.com/blog/product-announcements/10-more-announcements-workspace-at-next-2026]`:

> "Regardless of whether your meeting is **in-person**, or hosted on another provider like **Zoom or Teams**"

Meet 홈에서 버튼 하나로 기기 근처 녹음 → Google Doc 노트 → 실행자 Drive + 이메일. 공식 헬프 문서 존재 `[1차: support.google.com/meet/answer/17020724]`. 제약: **Beta**, 관리자 활성화 필요, **최소 15분 권장**, 회의당 단일 언어(한국어 가능), 전 플랫폼.

【사실】 규모: "over **110 million attendees** have used Take Notes For Me in the last month", **전년 대비 8.5배 성장** `[2차: 9to5google 2026-04-22, Next '26 발표 인용]`.

【사실】 **Decisions 섹션 — 2026-04-30 공식** `[1차: workspaceupdates.googleblog.com/2026/04/new-ways-to-customize-ai-generated-meeting-notes.html]`:
- 노트 섹션 4종 **Summary / Decisions / Next steps / Details**를 회의 중 개별 on/off.
- Decisions는 결과를 **Aligned / Needs further discussion / Disagreed / Shelved** 4상태로 추적.
- ⚠️ **"The Decisions section will initially be available in English only"** — 한국어 지원문서에도 "이 섹션은 현재 영어로만 제공됩니다"로 동일 명시 `[1차: support.google.com/meet/answer/14754931?hl=ko]`.

【사실】 **한국어**: take notes for me는 8개 언어(En/Fr/De/It/Ja/**Ko**/Pt/Es), 한국어는 2025-03-12 추가, suggested next steps 한국어는 2025-08-07 `[1차: workspaceupdates]`.

【사실】 **인접 축적 기능**:
- **Drive Projects** 2026-04-22 GA — "curate related files and folders into a central, always up-to-date, and **shared knowledge base**". 2026-06-03 Gmail도 소스로 추가. ⚠️ **Meet 회의록이 Drive project에 자동 편입된다는 공식 언급은 없음 → 미확인.**
- 2026-07-24 Meet 산출물이 Drive "Google Meet" 폴더 아래 회의별 하위 폴더로 자동 정리, 반복 회의는 한 폴더 공유.
- **Workspace Studio** Meet starter step이 2026-05-06 "When meeting outputs are ready"로 개편, **최대 100개 회의** 지정 가능. **승인 스텝은 공개 자료에 없음 → 미확인.**
- Workspace MCP Server & CLI 발표(Next '26).

【사실】 **가격** `[1차: workspace.google.com/pricing.html]`: Business Starter $7(노트 ❌) / Standard $14(✅) / Plus $22(✅) / Enterprise 비공개. **한국 페이지도 "모든 가격은 $USD 기준입니다"** `[1차: workspace.google.com/intl/ko/pricing.html]`. 소비자는 Google AI Pro/Ultra에 포함(AI Plus 미포함). ⚠️ Google AI 구독 KRW 정가는 페이지별로 상충 → **미확인**.

### 5-3. Zoom — 【사실】 제품이 둘로 쪼개졌다

【사실】 타임라인 `[1차: news.zoom.com]`: 2025-09-17 AI Companion 3.0 발표 → 2025-12-15 GA → 2026-03-10 "system of action" 비전 → **2026-06-01 ZoomMate 출시, Custom AI Companion 단종**.
- **"AI Companion 4.0"은 존재하지 않는다 → 미확인.** 3.0이 마지막 넘버링.
- 현재 이중 구조: **AI Companion**(유료 Workplace 플랜 포함, 추가 비용 없음) + **ZoomMate**(에이전틱 계층, **별도 $20/user/mo**, AI credits 2,200/user/mo 포함).
- ⚠️ **ZoomMate는 북미 한정 GA** — "for online and direct customers in **North America**". **한국 출시 미확인.**

【사실】 ZoomMate 3축: **Agentic Search** / **Orchestrate**("automatically initiate follow-up actions") / **Complete**("Turn meetings into finished work"). MCP 지원 + Zoom 자체 MCP 서버.

【사실】 **외부 쓰기 O, 승인 게이트 ✗**: "Updates records, creates follow-up tasks, drafts customer communications, and triggers onboarding or support workflows" — Salesforce·Jira·Slack·ServiceNow·Google Calendar·Outlook·Workday. **공식 자료 5건에서 approval/confirmation/review/human-in-the-loop 문구 전무**이며, 오히려 "automatically initiate", "send emails automatically"를 마케팅 포인트로 쓴다. (정확히는 "게이트가 없다는 증명"이 아니라 "공개 자료에 없음")

【사실】 **한국어 ✅**: meeting summary 33개 언어에 Korean, smart recording 17개 언어에 Korean. 단 **"Smart recording highlights are currently supported in English only"** `[1차: support.zoom.com KB0078144]`.

【사실】 **결정 추적 ❌**: smart recording 출력 섹션은 smart chapters / highlights(영어 전용) / next steps 3종. **decisions 전용 섹션 없음** `[1차: KB0061101]`.

【사실】 **회의 간 메모리 ✅ 명시**: "ZoomMate follows your work with a **memory layer**… **remembers your preferences, team dynamics, and project history over time**" `[1차: zoom.com/en/products/ai-assistant/]`. 단 "meeting series 단위 연속성"은 미확인 — 서술은 개인화 수준.

【사실】 무료 Basic: note-taking 3회/월, meeting summary 3회/월. Zoom 한국 페이지는 **가격 숫자 미표시 → 미확인**.

---

## 6. 인접 제품 갱신

### 6-1. Notion — 【사실】 번들 압박의 실물

| 항목 | 확인된 내용 | 출처 |
|---|---|---|
| 가격 | **한국 방문자에게 KRW 표시** — 무료 ₩0 / 플러스 **₩14,000** / 비즈니스 **₩30,000** (사용자당·월, 월간 결제). 연간 최대 20% 할인 문구 있으나 정확 KRW **미확인** | `[1차: notion.com/ko/pricing]` |
| AI 번들링 | **별도 애드온 아님.** Business 플랜에 Notion Agent + AI Meeting Notes + Enterprise Search + Research Mode 전부 포함. Free/Plus는 체험판만 | `[1차]` |
| AI Meeting Notes | **Business/Enterprise 플랜 필수.** 일 사용 한도 **사용자당 10시간** | `[1차: notion.com/help/ai-meeting-notes]` |
| 한국어 | ✅ 16개 언어에 Korean. 단 **화자 구분(speaker labeling)은 영어 전용** | `[1차]` |
| 대면 캡처 | ✅ 데스크톱 앱 마이크+시스템 오디오, 모바일 "Works best for in-person meetings". 브라우저는 마이크만 | `[1차]` |
| 결정 객체 | ❌ 산출물은 transcript / summary / key points / **action items**. 마케팅 문구엔 "decision"이 있으나 **별도 객체·DB로 다루는 기능은 문서상 확인 안 됨** | `[1차]` |
| 횡단 질의 | ✅ "Ask anything about past meetings". Enterprise Search(Slack·Drive·GitHub·Jira) Business+ | `[1차]` |
| 한국 결제 | 직불/신용카드·Apple Pay. **계좌이체 불가.** 사업자등록번호 입력 시 후속 청구서 VAT 면제. 세금계산서 **미확인** | `[1차: notion.com/ko/help/payment-methods, /sales-tax]` |
| Custom Agents | "$10 per 1,000 monthly Notion credits", Business/Enterprise 전용 | `[1차: notion.com/pricing]` |

### 6-2. Linear — 【사실】 경쟁자가 아니라 연동 대상. 그런데 그 자리를 Granola가 먼저 가져갔다

【사실】 Linear에 AI 미팅/전사 기능은 **없다** `[1차: linear.app/docs/linear-agent]`. Linear Agent는 이슈·프로젝트 생성/갱신, 워크스페이스 질의를 한다.

【사실】 **2026-04-23 체인지로그** `[1차: linear.app/changelog]` — 원문:

> "Pull meeting takeaways from **Granola** into a project update and create follow-up issues."

MCP 지원 발표의 대표 예시로 Granola가 지목됐다. 다른 예시: Glean, Notion, PostHog.

【사실】 가격: Free $0 / Basic **$10** / Business **$16**(연간 청구) / Enterprise 문의.

【해석】 **Linear는 "회의 메모리 소비자" 자리를 공식 문서에서 Granola에게 내줬다.** 우리가 "GitHub·Linear 쓰기"를 차별화로 잡을 때, 경쟁 상대는 Linear가 아니라 **이미 Linear 문서에 이름이 박힌 Granola**다.

### 6-3. Slack — 【사실】 AI가 플랜에 흡수됐다

【사실】 `[1차: slack.com/help/articles/39264531104275]`: 2025년 6월 발표, **2025-08-17 이후 첫 갱신일부터** 적용. **"The Slack AI add-on is no longer available to purchase on the Slack website."**
- Free/Pro: 대화·스레드 요약 + **huddle notes**만 / Business+: 검색·recaps·번역·워크플로 / Enterprise+: enterprise search.
- 가격 `[1차: slack.com/pricing]`: Free / Pro **$7.25**(연)·$8.75 / Business+ **$15**(연)·$18 / Enterprise+ 문의. **한국 페이지도 USD 표시.**
- huddle AI notes 산출물: 참가자 목록, 논의 주제, **action items** → Canvas. **decision 없음.** 외부 사용자·게스트 참여 허들에서는 사용 불가. **한국어 지원 미확인.**

### 6-4. "결정을 1급 객체로" 다루는 제품이 나왔는가

| 제품 | 판정 | 근거 |
|---|---|---|
| **tiro Wiki** | 🔴 **가장 근접 — 이미 존재** | 사람·주제·**결정** 3종 엔티티 자동 추출 + 출처 링크 + 관계 그래프. 한국어 네이티브. Pro $13에 포함 |
| **Cloverpop** | decision이 core object인 엔터프라이즈 제품. "captures decision interactions as structured data", Decision Bank | 단 **회의/전사 수집 없음**, 가격 미공개, 2026 신규 아님 |
| **Google Gemini Decisions** | 4상태 추적이나 **회의 1건 문서 안**, **영어 전용** | §5-2 |
| Granola | organizational memory 포지셔닝이나 객체는 여전히 *미팅/노트* | 2026-03-25 $125M Series C, 밸류 $1.5B |
| Circleback / Fellow / Notion / Slack | decision 별도 객체 **없음** | §4-1, §6-1, §6-3 |
| Engram | 2026년 $98M으로 스텔스 해제. **AI 메모리 인프라 레이어**(Notion·Microsoft·Harvey가 파트너), 미팅 제품 아님 | `[1차: PR Newswire]` |

---

## 7. 기능 매트릭스 (2026-08-01)

범례: ✅ 명확히 제공 · **부분** 제한적/조건부 · ❌ 없음 · **?** 미확인
HeyMoa는 **구현 완료 기준**(FR-1~7 ✅), 괄호는 로드맵 목표.

### 표 A — 기본기

| 경쟁사 | 실시간 전사 | 화자분리 | 한국어 품질 | 요약 | 오프라인 대면 | 안건 관리 | 가격(진입) |
|---|---|---|---|---|---|---|---|
| **HeyMoa** | ✅ WebSocket partial/final `a` | 부분 (MVP 2 APP-124) | ✅ 한국어 전용 설계 | ✅ 3종(overview/action/insights) | ✅ 브라우저 마이크, 봇 없음 | ❌ (MVP 3 실시간 안건) | 미정 |
| **tiro** | ✅ **0.5초** `b` | ✅ Pro($13)+ | ✅ ko_KR 네이티브 | ✅ 템플릿 3초 | ✅ 웹/데스크톱/모바일 | ? | 무료 300분 → $7 |
| **클로바노트** | 부분 `c` | ✅ (2026-04 자동 식별) | ✅ 국내 인지도 1위 | ✅ + 다음 할 일 | ✅ 기기 마이크 | ? | 개인 **무료 전용** / 기업 ₩20,000 |
| **다글로** | ✅ | ✅ | ✅ | ✅ (4,000자 이상) | ✅ 앱 | ? | 무료(앱 녹음 무제한) → ₩11,900~14,900 `d` |
| **Callabo** | 부분 `e` | ✅ + 발언 비중 | ✅ 자체 STT | ✅ 3~6문단 | ✅ 모바일 | ✅ **안건별 자동 정리** | Free 5시간 / 구독료 **?** |
| **에이닷 노트** | ✅ | ? | ✅ | ✅ + 도식화 | ✅ | ? | **전면 무료** |
| **Knoi** | ✅ (98% 주장) | ✅ | ✅ 12개 언어 | ✅ | ✅ | ? | 무료 300분 → ₩23,200 |
| **Otter** | ✅ | ✅ | ❌ **미지원** | ✅ | ✅ Desktop(2026-04) | ? | Free 300분 → $8.33 |
| **Fireflies** | 부분(봇) | ✅ | ✅ ko/ko-KR | ✅ | ? | ? | Free 400분 → $10 |
| **Granola** | ✅ 로컬 | ✅ | **부분 — 모바일만** | ✅ | ✅ **최강**(시스템+마이크 병합) | ? | Free → $14 |
| **Fathom** | ? | ? | 부분(전사만) | ✅ | ? | ? | **Free 무제한** → $16 |
| **Read AI** | ✅ | ✅ | ✅ **전 파이프라인** | ✅ | ? | ? | Free 5회 → $15 |
| **Circleback** | ? | ? | ✅ 133개 산출 언어 | ✅ | ✅ 봇 없는 캡처 | ? | $20.83 |
| **Fellow** | ✅ 봇/무봇 선택 | ✅ | ? | ✅ | 부분 | ✅ **AI Agenda Builder** | Free 5회 → $7 |
| **Spinach** | ? | ? | ? | ✅ | ? | ✅ 스탠드업 특화 | Free → $19 |
| **MS Facilitator** | ✅ 실시간 협업 노트 | ✅ (대면은 QR 스캔자 1명만) | ✅ 38개 언어 | ✅ | **부분** Rooms Pro + QR, Windows Preview | ✅ **아젠다 감지 + 타이머** | M365 Copilot **₩40,500** |
| **Gemini in Meet** | ✅ | ✅ | ✅ 8개 언어 | ✅ 4섹션 | ✅ **Beta, 15분+, Zoom/Teams 회의도** | ? | Workspace Standard **$14** |
| **Zoom AI Companion** | ✅ | ✅ | ✅ 33개 언어 | ✅ | 부분(ZoomMate My Notes) | 부분 `f` | 유료 플랜 포함 / ZoomMate +$20 |
| **Notion AI** | ✅ | 부분 **영어 전용** | ✅ 16개 언어 | ✅ | ✅ 데스크톱·모바일 | ❌ | **₩30,000**(Business 필수) |
| **Slack AI** | ✅ 허들 | ? | ? | ✅ Canvas | ❌ | ❌ | Pro $7.25 / Business+ $15 |

### 표 B — 차별화 축

| 경쟁사 | **결정·Action Item 구조화** | **원문 근거 연결** | **이력 질의(회의 횡단)** | **외부 쓰기 + 승인 게이트** |
|---|---|---|---|---|
| **HeyMoa** | Action Item ✅ / **결정 구조화 (FR-8 목표)** | ✅ 원칙 2 — 필수 | 부분 (FR-5 agentic 검색 3종, 자사 데이터) → (FR-8 목표) | ✅ GitHub·Linear + **승인 카드** (FR-6 완료) |
| **tiro** | 🔴 **✅ 결정 = 위키 엔티티** + 관계 그래프. **변경 이력 ❌** | ✅ 발언 링크 클릭 → 문단 이동 + 하이라이트 | ✅ **노트/폴더/워크스페이스 3단**, 번호 인용 | Slack 자동 공유만. **승인 없음**(공개 링크 경고 존재). MCP 쓰기 4종 전부 내부 |
| **클로바노트** | ❌ 요약 섹션 | 부분(타임스탬프·북마크, 요약→발화 점프 **?**) | ❌ | **연동 메뉴 삭제(2026-04)** |
| **다글로** | ? | ? | ? | ? |
| **Callabo** | 부분 — "주요 논의 사항" 내 decision point, "관련 미팅 연결" | ✅ 액션아이템 타임스탬프 레퍼런스 | 부분 (AI Chat, 횡단 범위 **?**) | Linear·Notion 등 40+ 연동. **쓰기 여부·승인 모두 ?** |
| **에이닷 노트** | ? | ? | ? | ? |
| **Knoi** | 부분 — 결정 템플릿(요약 내) | ✅ 클릭 → 시점 이동 | ✅ **Ask Knoi, 출처 제시** | 내보내기만. 태스크 생성 ❌ |
| **Otter** | ❌ **자사가 한계 인정** | ✅ "View in transcript" | ✅ Otter AI Chat | Notion·Gmail. ❌ 통화 종료 즉시 push |
| **Fireflies** | ❌ | ✅ AskFred 타임스탬프 + 점프 | ✅ AskFred | Jira·Asana 자동 생성. **❌ auto-push** |
| **Granola** | ❌ | ✅ source-linked citations | ✅ chat + Spaces | 네이티브 이슈트래커 쓰기 ❌ (Zapier/MCP). 커뮤니티가 승인 UI를 **직접 만들어 씀** |
| **Fathom** | ❌ | ? | ✅ Ask Fathom (Team+) | CRM sync. 승인 ? |
| **Read AI** | ❌ | ? | ✅ Ask Read (미팅+메일+메시지) | Jira·Confluence·Notion·Asana. 승인 ? |
| **Circleback** | ❌ | ? | ✅ | **Linear 이슈 자동 생성 + 자동 assignee**. ❌ 승인 없음 |
| **Fellow** | ❌ 검색만 | ? | ✅ Ask Fellow ("key decisions") | Jira 양방향. 승인 ? |
| **Spinach** | ❌ | ? | ? | Jira·Linear·Asana·Trello·ClickUp·Monday. ✅ **승인 게이트 필수** |
| **MS Facilitator** | 부분 — 결정 요약 **회의 1건 내부** | ? | ❌ (Audio Recap 최대 8개, **한국어 미지원**) | **Planner 단일**. ✅ **"Accept to sync" — 단 AI 자동 추출분에만** |
| **Gemini in Meet** | 부분 — **Decisions 4상태**(Aligned/Needs further discussion/Disagreed/Shelved), **영어 전용**, 회의 1건 문서 | ✅ 원클릭 타임스탬프 점프 `[2차]` | 부분 — Drive Projects(**Meet 자동 편입 ?**), Workspace Studio 최대 100개 회의 | Tasks 자동 등록 **?**. 승인 스텝 **?** |
| **Zoom / ZoomMate** | ❌ 전용 섹션 없음 | ? | ✅ **memory layer 명시** | Salesforce·Jira·Slack·ServiceNow·Workday 등 **다수**. **자율 실행을 마케팅** |
| **Notion AI** | ❌ (마케팅 문구만) | ? | ✅ + Enterprise Search | Notion Agent가 내부 실행. 외부 태스크 생성 ? |
| **Slack AI** | ❌ (action items만) | ? | 부분 (Enterprise+ 검색) | ❌ |

### 매트릭스 근거 각주

`a` FR-2 (STOMP partial/final push) — [functional-requirements](../../2-product/functional-requirements.md)
`b` tiro.ooo/ko "발화 0.5초 이내 텍스트 변환"
`c` 요금 페이지는 "실시간 녹음/파일 업로드 지원"으로 표기(=녹음이지 실시간 자막 아님). App Store 설명은 실시간을 시사하나 페이지 버전이 2024-05 캐시 → **상충, 미확정**
`d` 출처 A(daglo 자사 블로그 2026-03-06) ₩14,900/₩24,900 vs 출처 B(linkareer 2026-04-21) ₩11,900/₩16,580 — **상충**
`e` 홈페이지는 "실시간 기록" 표현, 2차 자료는 "종료 후 약 30초 내 변환" → **준실시간/사후 성격**
`f` AI Companion 3.0 발표에 "tracking agenda items and key decisions"(2025-11 예정) 언급, **실제 출시 형태 미확인**

---

## 8. 가격 벤치마크 — 한국 사용자 실제 접근 가격

### 8-1. 환율

【사실】 **1.00 USD = 1,442.9989 KRW** (2026-08-01 06:29 UTC) `[1차: xe.com]`

### 8-2. 한국 사용자가 실제로 내는 돈

| 제품 | 표시 통화 | 개인/소규모 진입가 | 원화 환산(1,443원) | 한국 결제 편의 |
|---|---|---|---|---|
| **클로바노트 개인** | KRW | **₩0** (300~600분/월) | ₩0 | ✅ 네이버 계정 |
| **에이닷 노트** | KRW | **₩0** (전면 무료) | ₩0 | ✅ |
| **Knoi** | KRW | 무료 300분 / Pro **₩23,200** | ₩23,200 | ✅ |
| **다글로** | KRW | 무료(앱 녹음 무제한) / ₩11,900~14,900 | 동일 | ✅ |
| **Callabo** | KRW | Free 5시간 / 구독료 **미확인** (시트 추가 ₩20,000) | — | ✅ |
| **클로바노트 기업** | KRW | Lite **₩20,000/도메인** (1,000분, AI 요약 25회) | ₩20,000 | ✅ 세금계산서 |
| **두레이 AI** | KRW | AI Lite **₩15,000/라이선스** | ₩15,000 | ✅ |
| **tiro** | **USD** | $7 (300분) / Pro $13 / Team $29 | **₩10,101 / ₩18,759 / ₩41,847** | ⚠️ Stripe, 사업자번호 시 VAT 면제 |
| **Fellow** | USD | $7(연) | ₩10,101 | ❌ 카드만 |
| **Otter** | USD | $8.33(연) — **한국어 미지원** | ₩12,020 | ❌ |
| **Fireflies** | USD | $10(연) | ₩14,430 | ❌ |
| **Granola** | USD | $14 — **데스크톱 한국어 없음** | ₩20,202 | ❌ Stripe |
| **Read AI** | USD | $15(연) | ₩21,645 | ❌ |
| **Fathom** | USD | Free 무제한 / $16(연) | ₩23,088 | ❌ |
| **Circleback** | USD | $20.83(연) | ₩30,057 | ❌ |
| **Notion Business** | **KRW** | **₩30,000** (AI 회의록 쓰려면 필수) | ₩30,000 | 🟢 KRW + 사업자번호 VAT 면제. **계좌이체 불가** |
| **Slack Business+** | USD (ko 페이지도) | $15(연) | ₩21,645 | ❌ |
| **Google Workspace Standard** | USD (ko 페이지도) | $14 (정가) | ₩20,202 | ❌ |
| **M365 Copilot** | **KRW** | **₩40,500**(연간 결제, VAT 별도) | ₩40,500 | 🟢 |
| **Zoom** | 한국 페이지 가격 **미표시** | 미확인 | — | — |
| **ZoomMate** | USD | +$20 — **북미 한정 GA** | ₩28,860 | ❌ 한국 미출시 추정 |

### 8-3. 한국 협업툴 실거래 가격 앵커 (【사실】, 인당/월 KRW)

| 서비스 | 하위 | 중위 | 상위 | 출처 |
|---|---|---|---|---|
| 네이버웍스 | Lite 연 3,000 / 월 4,000 | Standard 연 7,000 / 월 8,500 | Std Plus 연 11,000 / 월 13,000 | `[1차: naver.worksmobile.com/pricing/]` |
| 카카오워크 | Mini 연 2,400 / 월 2,900 | Standard 연 6,500 / 월 7,900 | Premium 연 9,900 / 월 11,900 | `[1차: kakaowork.com/pricing]` |
| 두레이 | — | — | **AI Lite 15,000** / AI Premium 250,000 | `[1차: dooray.com/home/pricing]` |
| 잔디 | 미확인 | 미확인 | Enterprise 9,000 (2025-03) | `[2차: 디지털투데이]` |

### 8-4. 지불 의사 지표 (【사실】)

| 지표 | 수치 | 출처 |
|---|---|---|
| 중소기업 AI 활용률 | **28.7%** (대기업 48.8%, 중견 30.1%) | 중기부 『중소기업 AI 활용·확산 지원방안』 2025-11-24 `[1차: korea.kr]` |
| **회사가 맞춤형 AI 도구를 제공하는 비율** | **중소기업 5.7%** (대기업 11.4%) | 대한상의 경제연구원 2026-06-10 `[2차: g-enews]` |
| 서울 소상공인 AI 활용 | 9.7%, **도입 비용 부담이 최대 애로 69%** | 중기중앙회 2025-11-21 `[1차: kbiz.or.kr]` |
| 개인 생성형 AI 유료 구독률 | **24.3%** (20대 30.1%, 60대+ 5.3%) — **월 지출액 분포는 미확인** | 한국소비자원 1만명 조사 2026-05-29 `[2차: 시사월드]` |
| 국내 SaaS 시장 | 3조 2,200억원(+24.2%), SaaS 기업 1,894개 | 과기정통부·NIPA 실태조사, 보도 2026-03-30 `[2차: nkeconomy]` |
| 잔디 참고치 | 2025 매출 약 50.5억 / 유료 고객사 5,000개사 → **고객사당 연 약 100만원** | `[2차: 뉴스에포크, IT데일리]` |
| **정부 보조 채널** | **K-비대면 바우처(SaaS 구독료 최대 90%)는 사실상 종료** — 2023년 공고가 마지막. 2026년 운영 중인 AI 통합 바우처는 **60개사 한정** | `[1차: mss.go.kr 2023 공고, nipa.kr 공고]` |

【해석】 세 가지가 동시에 성립한다.
1. **한국 가격 천장은 인당 월 1만 원 근처다.** 협업툴 실거래가 3,000~11,000원, AI 애드온 15,000원.
2. **글로벌 도구는 전부 그 위에 있다.** $13~29 = 19,000~42,000원. 게다가 **KRW를 표시하는 곳이 Notion·M365 둘뿐**이고, 한국 제품 tiro조차 USD로 받는다.
3. **정부 보조가 걷혔다.** "지원금이 있어서 산다"는 왜곡 없이 순수 지불 의사를 시험할 수 있는 시점이자, **아무도 대신 내주지 않는 시점**이다. 중소기업의 5.7%만 회사 돈으로 AI 도구를 사준다는 수치가 이것을 직접 말한다.

---

## 9. 공백 판정

### 9-1. (a) 오프라인 대면 회의 — ❌ **공백이 닫혔다**

| 【사실】 | 근거 |
|---|---|
| Google이 2026-04-23 대면 회의 + **Zoom/Teams 회의까지** 흡수. 월 1억 1천만 명 사용, 전년비 8.5배 | §5-2 |
| MS Teams Rooms QR 대면 노트 Preview + 로드맵 560318/560700 **2026년 8월 목표** | §5-1 |
| tiro·Granola·Notion·Knoi·클로바노트·에이닷 모두 봇 없는 기기 캡처 지원 | §3, §4 |

【해석】 **"오프라인 대면"은 더 이상 공백이 아니라 기준선이다.** 남은 틈은 *제약의 차이*뿐이다 — Google은 Beta·15분 이상·단일 언어, MS는 Rooms Pro 라이선스 + QR 스캔자 1명만 화자 식별, Zoom은 북미 한정. **"제약 없는 대면"은 아직 좁게 열려 있으나, 이것으로 제품을 팔 수는 없다.**

### 9-2. (b) 한국어 — ✅ **공백이지만 좁아졌고, 예외가 있다**

| 제품 | 한국어 상태 |
|---|---|
| ❌ 미지원 | **Otter** |
| ⚠️ 부분 | **Granola**(모바일만), **Fathom**(전사만, 요약 번역 제외), **Notion**(화자 구분 영어 전용), **Gemini Decisions 섹션**(영어 전용), **MS Audio Recap**(한국어 미지원), **Zoom highlights**(영어 전용) |
| ✅ 전 파이프라인 | **Read AI**, **Fireflies**, **Circleback**, 그리고 국내 전부 |

【해석】 "글로벌 도구는 한국어가 안 된다"는 명제는 **더 이상 통째로 참이 아니다.** 정확한 명제는 이것이다 — **고급 기능일수록 한국어에서 먼저 잘린다.** Google Decisions, MS Audio Recap, Zoom highlights, Notion 화자 구분이 전부 같은 패턴이다. 【해석】 이것이 우리에게 남은 실질적 한국어 우위이며, 전사 정확도가 아니다.

### 9-3. (c) 회의 후 남는 구조화 이력 — ⚠️ **부분 공백. 우리가 믿던 것보다 훨씬 좁다**

【사실】 결정을 **뽑아서 구조화**하는 제품은 이미 있다:
- tiro Wiki — 사람·주제·**결정** 엔티티 + 관계 그래프 + 원문 링크. 한국어. $13.
- Google Gemini — Decisions 섹션 4상태. 영어 전용, 회의 1건 내부.
- Knoi — 결정 템플릿. 요약 내 섹션.

【사실】 결정의 **변경·번복·현재 유효성**을 다루는 제품은 **0개**다.
- tiro 위키 문서에 결정의 상태 전이·버전 개념이 **기술되어 있지 않다**.
- Gemini의 4상태(Aligned/Needs further discussion/Disagreed/Shelved)는 **한 회의 안에서의 합의 수준**이지 시간에 따른 번복 이력이 아니다.
- Otter가 자사 블로그에서 "rationale and rejected-alternatives fields"를 못 한다고 인정했다.

【해석】 **공백은 "결정을 구조화한다"가 아니라 "결정이 바뀌었을 때 무슨 일이 일어나는가"로 이동했다.** D1을 그대로 두면 tiro와 정면 충돌하고, 우리가 진다(그쪽이 이미 출시돼 있다). **D1을 "결정 변경 이력"으로 좁혀 재정의해야 한다.** 이것은 FR-8이 이미 쓰고 있는 문장("이전·현재 결정 + 제안자/승인자 + 원문 + 영향 업무. 현재 유효한 결정 우선")과 일치한다 — **우리 FR은 맞았고, differentiation.md의 D1 서술이 낡았다.**

### 9-4. (d) 소규모 팀 가격대 — ✅ **가장 확실한 공백**

【사실】
- 한국 협업툴 실거래가 인당 월 3,000~11,000원 (§8-3).
- 글로벌 미팅노트 도구 중 **KRW 표시 0곳**. Notion·M365만 KRW (§8-2).
- 한국 제품 tiro도 USD·Stripe.
- Notion AI 회의록은 **Business ₩30,000 이상**에서만 열린다.
- 클로바노트 기업 Lite ₩20,000은 **AI 요약 월 25회** 제한 — 주간 회의 팀에게는 충분하나 매일 회의하는 팀에겐 부족.
- 중소기업의 **5.7%만** 회사 돈으로 AI 도구를 사준다.

【해석】 **3~6인 팀이 "팀 전체가 쓸 수 있는 AI 회의 도구"를 인당 1만 원 이하, 원화로, 세금계산서 받으며 사는 경로가 사실상 없다.** 이것은 기능 공백이 아니라 **유통·과금 공백**이며, 그래서 기술적으로 방어하기 쉽지 않지만 **초기 진입에는 가장 잘 듣는다.**
⚠️ 단 반대편에 클로바노트·에이닷 노트라는 **무료 앵커**가 있다. 한국 개인 사용자에게 "AI 회의록 = 공짜"는 이미 학습된 기준선이다 ([target-users](../../1-vision/target-users.md) — 대학생층 "유료 의지 낮음").

---

## 10. 위협 평가

### 10-1. 승인 게이트는 흔한가 — 【사실】 아니다. 하지만 우리가 생각한 이유로 아니다

`problem.md` S3은 "대형 플랫폼(MS Facilitator)이 승인 게이트를 이미 갖고 있다 — 승인 게이트 자체는 차별화가 아니다"로 기록되어 있다. **이 판단은 절반만 맞다.**

【사실】 **승인 게이트 보유 현황 (조사한 19개 제품 중)**

| 보유 | 제품 | 범위 |
|---|---|---|
| ✅ | **MS Facilitator** | **Planner 단 하나.** 그리고 **AI가 자동 추출한 task에만** 걸린다 — 사용자가 지시한 task는 게이트 없이 자동 sync |
| ✅ | **Spinach** | Jira·Linear·Asana·Trello·ClickUp·Monday. draft → 검토·수정 → 승인 → push. 직원 13~14명 규모 |
| ✅ | Tana (인접) | Linear·Jira·GitHub, "proposals requiring human approval" `[2차: tana.inc 블로그]` |
| ❌ | Otter, Fireflies, Circleback, Granola, Fathom, Read, Fellow, tiro, Zoom/ZoomMate | auto-push이거나 승인 개념이 공개 자료에 없음 |
| ? | Google Workspace Studio | 승인 스텝 **미확인** |

【사실】 **시장 서사는 반대 방향으로 간다.** ZoomMate 공식 문구는 "automatically initiate follow-up actions", "send emails automatically"이고, 업계 비교글은 "whether decisions turn into assigned work **automatically**"를 우위 프레임으로 쓴다 `[2차: tana.inc]`. Granola 사용자는 승인 UI가 없어서 **직접 서드파티 툴을 만들어 쓴다** `[2차: github.com/KarlRaf/granola-linear-integration]`.

【해석】 **S3을 정정해야 한다.** 정확한 문장은 이렇다:

> 승인 게이트는 **개념으로는 존재하지만, 이슈 트래커를 대상으로 하는 완결된 승인 워크플로는 여전히 희소하다.** MS는 Planner 하나이고 그마저 조건부다. 유일한 정면 사례 Spinach는 14인 규모의 스크럼 특화 제품이다.

**단 — 승인 게이트는 이제 "차별화 축"이 아니라 "신뢰 장치"로 재배치해야 한다.** 이유는 흔해져서가 아니라, **승인 게이트 자체를 사고 싶어하는 사용자가 없기 때문이다.** 사용자는 "승인할 수 있어서" 돈을 내지 않는다. "잘못 등록될까 봐 안 쓰는 것"을 막아주기 때문에 쓴다. 이것은 D4를 **판매 논리에서 빼고 제품 신뢰 기반으로 내리라**는 뜻이다.

### 10-2. 가장 큰 위협 — tiro

【사실】 tiro는 2026년 상반기에 다음을 **전부** 갖췄다:

| 우리 차별화 | tiro의 대응물 | 시점 |
|---|---|---|
| D1 결정 구조화 | 위키의 **결정 엔티티** + 관계 그래프 | 출시됨 |
| 원문 근거 연결(원칙 2) | 발언 링크 클릭 → 문단 이동 + 하이라이트 | 출시됨 |
| FR-8 이력 질의 | Ask Tiro 워크스페이스 스코프 + 번호 인용 | 출시됨 |
| M1 관계 그래프 (MVP 3~4 계획) | 위키 그래프 + 폴더 필터 | 2026-07-02 |
| M3 실시간 개입 (MVP 4 계획) | **실시간 능동형 AI 보좌관** | 2026-06-29 |
| 한 줄 요약 "녹음은 입구, 남는 건 프로젝트 기억" | "기록 → 위키 → 에이전트" | 공식 overview |

【사실】 tiro가 **아직 안 한 것**: ① 결정의 변경·번복·현재 유효성 ② 변경 영향 분석 ③ 외부 이슈 트래커 쓰기 ④ 승인 게이트 ⑤ 안건 관리(미확인).

【해석】 tiro는 우리 로드맵 MVP 3~4를 **이미 출시한 상태**이고, 우리가 남겨둔 것은 그 다음 칸 3개뿐이다. 그리고 그 3개는 tiro가 **기술적으로 못 하는 게 아니라 아직 안 한 것**이다 — 어려운 부분(엔티티 추출·그래프·근거 링크)을 이미 끝냈기 때문이다.
동시에 tiro의 약점은 명확하다: **외부 쓰기가 Slack 자동 공유뿐**이고 MCP 쓰기 툴 4개가 전부 자기 내부다. 웹훅 스키마에 액션아이템·결정이 1급 필드로 없다. **tiro는 "지식을 만드는 쪽"에 서 있고 "일을 실행하는 쪽"에는 아직 안 왔다.**

### 10-3. 위협 순위 (재정렬)

| 순위 | 위협 | 근거 | 우리를 무너뜨리는 시나리오 | 감시 신호 |
|---|---|---|---|---|
| **1** | **tiro** | §10-2 | 위키 결정 페이지에 **상태·이력 필드**를 추가하고 Jira/Linear 쓰기를 붙이는 순간, 우리 차별화가 전부 없어진다 | `docs.tiro.ooo/ko/updates` **주 1회** — "결정", "이력", "Jira", "Linear", "승인" 키워드 |
| **2** | **Google Gemini in Meet** | §5-2. 월 1.1억 명, 8.5배 성장, 대면+타 플랫폼 흡수 | **Decisions 섹션의 한국어 지원**. 그 순간 "무료로 이미 있는 것"이 된다 | `workspaceupdates.googleblog.com` — Decisions 언어 확대 · Drive Projects에 Meet 자동 편입 |
| **3** | **Granola** | $1.5B, Spaces·API·MCP. **Linear 공식 체인지로그에 이름이 박힘** | 데스크톱 한국어 지원 추가 | `granola.ai/blog`, `docs.granola.ai` 언어 페이지 |
| **4** | **번들 압박 (Notion·Slack·M365)** | Notion ₩30,000에 회의록+에이전트+검색 전부, KRW 표시. Slack AI 애드온 폐지 후 플랜 흡수 | 팀이 이미 내는 돈에 포함되면 별도 구독을 안 한다 | Notion Business 가격·AI 한도 변경 |
| **5** | **무료 앵커 (클로바노트·에이닷 노트)** | 개인 유료 플랜 부재 + SKT 전면 무료 | 유료화 자체가 안 된다 | 에이닷 노트 유료화 발표 (현재 구간 미확정) |
| — | MS Facilitator | 승인 게이트는 있으나 **Planner 한정 + 예약 회의만 + 단일 언어 + M365 Copilot ₩40,500** | 소규모 팀에 도달하지 못한다 | 낮음 — 감시만 |

---

## 11. 정직한 결론

**질문: 우리가 이길 수 있는가.**

### 11-1. 이길 수 없는 곳 (명확)

| 영역 | 왜 |
|---|---|
| **전사 품질** | 이미 결정된 사항이고, 재확인됐다. 국내 5개 이상이 98% 정확도를 주장하고 클로바노트는 무료다 |
| **오프라인 대면 캡처** | 2026-04 이후 공백이 아니다. Google이 대면 + Zoom/Teams까지 흡수했다 |
| **원문 근거 연결** | 기준선이다. Otter·Fireflies·Granola·tiro·Knoi 전부 갖고 있다 |
| **회의 횡단 질의** | 기준선이다. AskFred·Ask Tiro·Ask Knoi·Granola chat·Ask Read·Ask Fellow가 전부 한다 |
| **승인 게이트를 "팔 것"으로** | 흔해서가 아니라, **아무도 그것을 사려고 하지 않기 때문이다** (§10-1) |
| **연동 개수** | Callabo 40+, Fireflies 200+ |

### 11-2. 이길 수 있는 곳 (좁고, 조건부)

**단 하나의 조합이다: 한국어로, 결정이 바뀔 때 무슨 일이 일어나는지 아는 것.**

- **결정의 변경 이력 (D1을 좁게 재정의)** — 결정을 *뽑는* 것은 tiro가 이미 한다. 결정이 *바뀌었을 때* 이전 결정을 무엇으로 처리하고, 지금 유효한 것이 무엇인지 답하는 제품은 조사한 19개 중 **0개**다.
- **변경 영향 분석 (D2)** — 여전히 어디에도 없다. D1의 파생이므로 D1 없이는 못 한다.
- **한국어 × 위 두 가지** — Google Decisions가 영어 전용이라는 사실이 이 교차점을 지켜준다. **다만 이것은 Google의 롤아웃 일정에 의존하는 시간 창이지 해자가 아니다.**
- **원화·1만 원 이하·세금계산서** — 기능 해자는 아니지만 **초기 진입에서 가장 잘 듣는다.**

### 11-3. 정직한 판정

**"이길 수 있다"고 쓰지 않겠다. 정확한 판정은 이것이다.**

1. **차별화 4축 중 D3(회의 중 개입)는 이미 졌다.** tiro가 2026-06-29에 출시했다. MVP 4에 배치된 M3를 "차별화"로 부르는 것은 더 이상 사실이 아니다.
2. **D1은 절반 졌다.** 결정 추출·구조화·근거 링크·그래프는 tiro가 갖고 있다. 우리가 D1을 그대로 유지하면 **이미 출시된 제품과 미출시 제품의 대결**이 되고, 그건 진다. **D1을 "결정 변경 이력"으로 좁혀야만 살아남는다.**
3. **D2와 D4는 살아 있다.** 단 D4는 판매 논리가 아니라 신뢰 장치로 내려야 한다.
4. **그래서 우리 방어 가능한 면적은 4축에서 사실상 1.5축으로 줄었다.** D2(변경 영향) + 좁게 재정의한 D1(변경 이력). 그 위에 한국어와 원화 가격이 얹힌다.
5. **시간 창은 우리가 통제하지 못한다.** tiro가 위키 결정 페이지에 상태 필드 하나를 추가하면 1.5축 중 1축이 사라진다. Google이 Decisions 섹션에 한국어를 켜면 무료 대안이 생긴다. **둘 다 몇 달 단위의 일이지 몇 년 단위가 아니다.**

【해석】 **결론: 이길 수 있는 시나리오는 존재하지만, 우리가 가정했던 것보다 훨씬 좁고 훨씬 급하다.** "결정 변경 이력 + 변경 영향"을 MVP 3~4가 아니라 **가능한 가장 빠른 시점에 검증 가능한 최소 형태로** 내놓지 않으면, 우리가 검증을 끝내기 전에 tiro가 그 칸을 채운다.

**그리고 그 전에 확인해야 할 것이 하나 더 있다.** `problem.md` H3("기존 전사 서비스 사용자가 전사 자체에는 만족하나 그 다음에 불만이 있다")이 아직 미검증이다. 이번 조사는 **경쟁 구도상 그 다음 칸이 비어 있다**는 것만 확인했지, **사용자가 그 칸을 원한다**는 것을 확인하지 못했다. Otter가 "결정 추적" 블로그를 썼다는 것은 수요 신호이지 수요 증거가 아니다.
**공백이 있다는 것과 사람이 그것을 원한다는 것은 다른 명제다.** 이번 문서는 앞의 것만 답했다.

---

## 12. 기존 문서에 대한 갱신 제안

이 문서는 조사 결과이고, 아래는 **제안**이다. 반영은 별도 판단이다.

| 문서 | 제안 변경 | 근거 |
|---|---|---|
| [1-vision/differentiation.md](../../1-vision/differentiation.md) | **D1 재정의** — "결정 변경 이력"으로 좁힘. **D3 강등** — 차별화 축에서 제외하거나 "선점당함" 명시. **D4 재배치** — 판매 논리 → 신뢰 장치. "승부하지 않는 곳"에 **오프라인 대면 우위·원문 근거 연결** 추가 | §9-1, §9-3, §10-1, §10-2 |
| [1-vision/differentiation.md](../../1-vision/differentiation.md) 리스크 표 | 위협 순위 재정렬 (§10-3). tiro의 위협 서술을 "Ask Tiro가 진화하면"에서 **"이미 진화했다"**로 교정 | §10-2 |
| [2-product/open-issues.md](../../2-product/open-issues.md) | **S3 정정** — "승인 게이트가 흔하다"가 아니라 "MS는 Planner 한정 조건부, Spinach가 유일한 정면 사례" | §10-1 |
| [1-vision/problem.md](../../1-vision/problem.md) | S3 문장 교체. S2에 "포화 + **tiro는 이미 위키·그래프·실시간 보좌관까지 출시**" 추가 | §10-1, §10-2 |
| [5-research/README.md](../README.md) · [INDEX.md](../INDEX.md) | 이 문서 등재 (오케스트레이터가 일괄 갱신) | — |
| [5-research/competitive/summary.md](summary.md) | 매트릭스 갱신 필요 셀 §1-5 반영. **에이닷 노트·Knoi·Notion 행 추가** | §1-5 |
| [6-sprints/](../../6-sprints/INDEX.md) 로드맵 | **FR-8(결정 변경 이력)의 검증 가능한 최소 형태를 앞당기는 안** 검토 | §11-3 |

---

## 13. 미확인 항목 (추측하지 않고 남긴 것)

**우선순위 높음 (전략 판단에 영향)**
1. **tiro 위키의 결정 변경 처리 메커니즘** — 문서에 없음. 실제 계정으로 결정을 번복시켜 동작 확인 필요. **우리 D1 생사가 여기 달렸다.**
2. **MS Facilitator task sync의 GA/preview 상태** — Learn 문서(preview) vs MC1155927(GA) 충돌. 실제 테넌트 확인 필요.
3. **Google Decisions 섹션의 한국어 확대 일정** — 공식 로드맵 미공개.
4. **Callabo 플랜별 월 구독료** — 공식 페이지 JS 렌더링으로 추출 실패.
5. **Google Workspace Studio에 승인 스텝이 있는가** — 스텝 전체 목록 공식 URL 404.

**우선순위 중간**
6. 다글로 공식 요금 (출처 A/B 상충)
7. 클로바노트 실시간 전사 여부 1차 확인 (요금 페이지 표기 vs 앱 설명 상충)
8. Fathom·Fireflies·Granola·Circleback의 한국어 전사 **실측 품질**
9. Slack huddle AI notes 한국어 지원 여부 (공식 언어 목록 미발견)
10. 에이닷 노트 유료화 구간·가격 / 결정 구조화·횡단 질의 유무
11. 캐럿·하이퍼노트·회의록(hoirock) 요금제
12. 잔디·카카오워크 AI 회의 기능
13. Spinach 공식 가격표 (페이지 fetch 실패)
14. Fellow 한국어 지원 / 승인 워크플로 유무
15. Notion 연간 결제 KRW 정확 금액 / 세금계산서 발행 여부
16. Zoom 한국 KRW 가격 (페이지에 숫자 미표시)

**1차 리서치로만 채울 수 있는 것**
17. **한국 3~10인 팀의 SaaS 지불 의사 직접 측정치** — 공개 조사 없음. `5-research/user-research/` 설문으로만 확보 가능.
18. NIA 『2025년 기업정보화통계집』(2025-12-30), TIPA 『중소기업정보화수준조사』(data.go.kr 2026-03-25) 원자료 — 중소기업 SaaS 유료 이용률이 있을 가능성.
19. 스타트업얼라이언스·오픈서베이 『스타트업 트렌드리포트 2025』 PDF (10MB 초과로 fetch 실패, 로컬 다운로드 필요).

---

## 14. 모니터링 계획 (갱신)

| 대상 | 신호 | 주기 | 확인처 |
|---|---|---|---|
| **tiro** 🔴 | 위키 결정 페이지의 **상태·이력 필드**, Jira/Linear 쓰기, 승인 UI, 웹훅에 decision 필드 추가 | **주 1회** | `docs.tiro.ooo/ko/updates` |
| **Gemini in Meet** 🟠 | **Decisions 섹션 한국어 지원**, Drive Projects에 Meet 자동 편입, 대면 GA 전환 | 격주 | `workspaceupdates.googleblog.com` |
| **Granola** 🟠 | 데스크톱 한국어 지원, 결정 구조화 | 월 1회 | `docs.granola.ai`, `granola.ai/blog` |
| **에이닷 노트** 🟡 | 유료화 발표(구간·가격), 결정 구조화 | 월 1회 | SKT 뉴스룸 |
| **Notion** 🟡 | Business 가격·AI 회의록 한도 변경, decision DB 기능 | 분기 | `notion.com/ko/pricing` |
| **MS Facilitator** 🟢 | Planner 밖 sync 타깃 확대, 로드맵 560318/560700/558933 출시 | 분기 | `learn.microsoft.com`, M365 로드맵 |
| **Spinach** 🟢 | 한국어 지원, 인수 여부 | 분기 | — |

---

## 부록 — 주요 출처

**한국**
tiro: [pricing](https://tiro.ooo/pricing) · [overview](https://docs.tiro.ooo/ko/guide/start/overview) · [wiki](https://docs.tiro.ooo/ko/guide/notes/wiki) · [ask-tiro](https://docs.tiro.ooo/ko/guide/notes/ask-tiro) · [automation](https://docs.tiro.ooo/ko/guide/automation) · [updates](https://docs.tiro.ooo/ko/updates) · [MCP tools](https://docs.tiro.ooo/ko/developers/mcp/tools/overview.md) · [webhooks schema](https://docs.tiro.ooo/ko/developers/webhooks/events/schema.md)
클로바노트: [기업 요금](https://naver.worksmobile.com/pricing/clovanote/) · [2026-04 업데이트 공지](https://naver.worksmobile.com/notice/96944/) · [개인 무료 정리(2차)](https://smarttechnote.com/clovanote-guide/)
Callabo: [callabo.ai/ko](https://callabo.ai/ko) · [pricing](https://callabo.ai/ko/pricing)
다글로: [2026 가이드(자사 블로그)](https://daglo.ai/blog) · [2차 정리](https://community.linkareer.com/employment_data/5856658)
Knoi: [기능](https://knoi.ai/ko/service/features) · [출시 보도](https://buzzni.com/news/420)
에이닷 노트: [정식 출시(2차)](https://www.news1.kr/it-science/cc-newmedia/5897721) · [2026-04 업데이트(2차)](https://www.ddaily.co.kr)
두레이: [pricing](https://dooray.com/home/pricing) · 네이버웍스: [pricing](https://naver.worksmobile.com/pricing/) · 카카오워크: [pricing](https://www.kakaowork.com/pricing)
국내 비교: [캔디드 2026 비교(2차)](https://teamcandid.kr/blog/best-ai-notetaker)

**글로벌 노트테이커**
[Otter pricing](https://otter.ai/pricing) · [Otter 지원 언어](https://help.otter.ai/hc/en-us/articles/360047247414-Supported-languages) · [Otter 결정 추적 블로그](https://otter.ai/blog/best-decision-tracking-software)
[Fireflies pricing](https://fireflies.ai/pricing) · [지원 언어](https://guide.fireflies.ai/articles/2973706448-learn-about-fireflies-supported-languages) · [Jira 연동](https://fireflies.ai/integrations/project-management/jira)
[Granola pricing](https://www.granola.ai/pricing) · [multi-language](https://docs.granola.ai/help-center/customising-granola/multi-language) · [Series C(2차)](https://techcrunch.com/2026/03/25/granola-raises-125m-hits-1-5b-valuation-as-it-expands-from-meeting-notetaker-to-enterprise-ai-app/)
[Fathom pricing](https://fathom.ai/pricing) · [요약 번역 언어](https://help.fathom.video/en/articles/296192)
[Read AI pricing](https://www.read.ai/pricing) · [한국어 추가](https://www.read.ai/post/korean-polish-catalan-and-ukrainian-now-added-to-read-ai)
[Circleback pricing](https://circleback.ai/pricing) · [automations 헬프](https://support.circleback.ai/en/collections/11484455-automations) · [Linear 연동](https://linear.app/integrations/circleback)
[Fellow pricing](https://fellow.ai/pricing) · [Jira 연동](https://fellow.ai/integrations/jira)
[Spinach 승인 워크플로](https://www.spinach.ai/blog/automatically-create-jira-tickets-from-zoom-meeting-notes) · [Jira 헬프](https://help.spinach.ai/en/articles/6143457-jira-integration)

**플랫폼**
[MS Facilitator 지원 문서](https://support.microsoft.com/en-us/teams/copilot/facilitator-in-microsoft-teams-meetings) · [Learn 관리자 문서](https://learn.microsoft.com/en-us/microsoftteams/facilitator-teams) · [Teams Rooms QR](https://learn.microsoft.com/en-us/microsoftteams/rooms/facilitator-teams-rooms) · [Copilot 한국 가격](https://www.microsoft.com/ko-kr/microsoft-365/copilot/pricing/enterprise)
[Google take notes for me](https://support.google.com/meet/answer/14754931) · [대면 회의](https://support.google.com/meet/answer/17020724) · [Decisions 섹션 발표](https://workspaceupdates.googleblog.com/2026/04/new-ways-to-customize-ai-generated-meeting-notes.html) · [Next '26 발표](https://workspace.google.com/blog/product-announcements/10-more-announcements-workspace-at-next-2026) · [Drive Projects GA](https://workspaceupdates.googleblog.com/2026/04/ask-gemini-in-drive-now-generally-available.html) · [Workspace pricing](https://workspace.google.com/pricing.html)
[ZoomMate 출시](https://news.zoom.com/zoom-launches-zoommate/) · [AI Companion 3.0 GA](https://news.zoom.com/zoom-launches-ai-companion-3-0/) · [Zoom AI 지원 언어](https://support.zoom.com/hc/en/article?id=zm_kb&sysparm_article=KB0078144)

**인접**
[Notion 한국 pricing](https://www.notion.com/ko/pricing) · [AI Meeting Notes 헬프](https://www.notion.com/help/ai-meeting-notes) · [결제 수단](https://www.notion.com/ko/help/payment-methods)
[Linear changelog](https://linear.app/changelog) · [Linear pricing](https://linear.app/pricing)
[Slack 플랜 변경 공지](https://slack.com/help/articles/39264531104275-Updates-to-feature-availability-and-pricing-for-Slack-plans) · [Slack pricing](https://slack.com/pricing) · [huddle AI notes](https://slack.com/help/articles/31377193680019-Use-AI-to-take-huddle-notes-in-Slack)
[Cloverpop](https://www.cloverpop.com/) · [Engram $98M](https://www.prnewswire.com/news-releases/engram-launches-with-98m-to-build-ai-that-actually-knows-your-organization-302807126.html)

**시장·환율**
[USD/KRW (xe.com)](https://www.xe.com/currencyconverter/convert/?Amount=1&From=USD&To=KRW) · [중기부 중소기업 AI 활용](https://www.korea.kr/news/policyNewsView.do?newsId=148955241) · [중기중앙회 소상공인 조사](https://www.kbiz.or.kr/ko/contents/bbs/view.do?mnSeq=207&seq=161618) · [NIPA AI 통합 바우처 공고](https://www.nipa.kr/home/2-2/16518)

---

## 갱신 이력

| 날짜 | 변경 |
|---|---|
| 2026-08-01 | 최초 작성 — 정체성 확정 이후 기존 4종 재평가 + 2026-08 갱신 + 매트릭스·가격·공백·위협 재판정 |
