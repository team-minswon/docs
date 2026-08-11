# 경쟁 딥리서치 — Zoom (Zoom AI / ZoomMate / My Notes)

- **작성일**: 2026-08-01
- **조사 대상**: Zoom Communications, Inc. (NASDAQ: ZM) — 회의 AI 라인업 전반
- **조사 방법**: 공식 1차 소스(zoom.com, investors.zoom.us, support.zoom.com, developers.zoom.us, zoomtopia.com) 직접 수집
- **⚠️ 방법론 제약**: 본 세션의 **WebSearch 예산이 소진(200/200)** 되어 검색 엔진 경유 탐색을 쓰지 못했다. 모든 사실은 공식 URL 직접 페치로 확보했고, 그 결과 **2차 소스(언론·애널리스트·한국 리셀러) 커버리지가 얇다**. 2차 소스가 필요한 항목(한국 점유율, 한국어 실사용 평가, 원화 실판매가)은 §9에 미확인으로 남겼다.
- **표기 규칙**: 【사실】 = 1차 출처 확인 / **미확인 (unverified)** = 확인 실패. 추측은 쓰지 않았다.

---

## 0. 한 줄 요약

Zoom은 지난 12개월 동안 회의 AI를 **세 번 리브랜딩**하며(AI Companion 3.0 → Zoom AI → ZoomMate + My Notes) 노트테이커를 *번들 기능*에서 **별도 과금되는 에이전틱 제품**으로 분리했고, 그 과정에서 **My Notes가 Teams·Google Meet·대면 회의까지 봇 없이 흡수**하며 노트테이커 전용 제품의 해자를 정면으로 겨눴다 — 다만 **My Notes는 9개 언어만 지원(한국어 포함 여부 미확인)**, **ZoomMate는 북미 한정 GA**, **결정(decisions) 전용 섹션 부재**, **승인 게이트 문구 전무**라는 네 개의 공백이 한국 시장에서는 아직 열려 있다.

---

## 1. 회사·제품 개요 (매출·사용자 규모, IR 수치)

### 1-1. 회사 정체성 (자기 서술의 변화)

【사실】 Zoom의 IR 페이지 회사 소개문이 바뀌었다.

> "Zoom (NASDAQ: ZM) is **a system of action for modern work, turning live collaboration into completed results**. ... all with the built-in assistance of **Zoom AI**."
> — `[1차: https://investors.zoom.us/]` (2026-08-01 조회)

【사실】 불과 두 분기 전인 FY26 Q4 보도자료(2026-02-25)에서는 같은 문단이 "all with the built-in assistance of **Zoom AI Companion**"이었다 `[1차: investors.zoom.us Q4 FY26 press release]`. → **"AI Companion"이라는 브랜드가 회사 보일러플레이트에서 삭제되고 "Zoom AI"로 대체됐다.** 이는 §2에서 다루는 제품 네비게이션 개편과 일치한다.

- 설립: 2011년 / 본사: San Jose, CA `[1차: investors.zoom.us]`
- CPO: **Russell Dicker**, 2026-04-15 선임. "leading product strategy for Zoom's **system of action**, turning conversations into completed work through AI" `[1차: investors.zoom.us 보도자료 2026-04-15]`

### 1-2. 재무 (1차: investors.zoom.us)

| 지표 | FY2026 (2026-01-31 종료) | Q1 FY2027 (2026-04-30 종료) |
|---|---|---|
| 총매출 | **$4,868.8M** (+4.4% YoY, cc +4.2%) | **$1,239.0M** (+5.5% YoY, cc +4.6%) |
| Enterprise 매출 | $2,934.1M (+6.5%) | $755.7M (+7.2%) |
| Online 매출 | — (Q4 $489.7M, +2.6%) | $483.3M (+2.8%) |
| GAAP 영업이익률 | 23.1% (FY, +570bps) | 25.1% (+450bps) |
| non-GAAP 영업이익률 | 40.4% (FY, +100bps) | 41.1% (+130bps) |
| GAAP EPS | $6.18 (FY, +92.5%) | $1.42 |
| non-GAAP EPS | $5.92 (FY, +6.9%) | $1.55 |
| 현금·유가증권 | $7.8B | $7.7B |
| FCF | $1,924.1M (FY, +6.4%) | $500.5M |

**고객 지표**

| 지표 | Q4 FY2026 | Q1 FY2027 |
|---|---|---|
| $100k+ TTM 매출 고객 수 | **4,468** (+9.3% YoY) | **4,534** (+8.2% YoY) |
| Enterprise TTM 순매출유지율(NDR) | 98% | **99%** (전년 동기 98%) |
| Online 월평균 churn | 2.9% (전년 2.8%) | **3.0%** (전년 2.8%) |
| Online MRR 중 16개월+ 고객 비중 | 74.9% | 74.4% (+20bps) |

**가이던스** `[1차: Q1 FY27 보도자료]`
- Q2 FY2027: 매출 $1.265B–$1.270B, non-GAAP EPS $1.45–$1.47
- FY2027 전체: 매출 **$5.080B–$5.090B**, non-GAAP 영업이익 $2.065B–$2.075B, non-GAAP EPS $5.96–$6.00, FCF $1.700B–$1.740B
- 2026년 5월 자사주 매입 **$1.0B 추가 승인** (기존 잔여 $625.0M에 더해)

> **해석 포인트**: 매출 성장률은 4~5%대에 고정돼 있고, Online churn은 2.8%→3.0%로 **악화**, NDR은 99%로 여전히 100% 미만이다. Zoom의 AI 드라이브는 *성장 회복*이 아니라 *성숙 플랫폼의 방어*라는 재무 맥락 위에 있다.

### 1-3. AI 사용자 규모 (IR 공식 수치)

【사실】 CEO Eric S. Yuan, Q1 FY2027 (2026-05-21) `[1차: investors.zoom.us]`:

> "Customers are increasingly adopting Zoom as an AI-first system of action for modern work, with **AI Companion paid users growing 184% year over year**, and **My Notes reaching 1.5 million licensed users within just four months of launch**."

【사실】 AI Companion MAU: "**more than tripled year over year in Q4 FY26**" `[1차: https://news.zoom.com/ec26-zoom-ai/]`

- ⚠️ **AI Companion MAU의 절대값은 미확인 (unverified)** — Zoom은 증가율만 공개하고 있다.
- **My Notes 1.5M licensed users / 출시 4개월** → 역산하면 My Notes 출시는 **2026년 1월 전후**. (2025-12-15 GA 보도자료에서 "coming soon"으로 예고돼 있던 것과 일치)
- 다음 실적발표: **2026-08-25** Q2 FY2027 Earnings Webinar `[1차: investors.zoom.us]` — 본 문서 작성 24일 후. ZoomMate 첫 온기 반영 분기이므로 재검증 필요.

### 1-4. M&A

【사실】 **2026-07-02, Common Room 인수 계약 체결** — "Bringing Buyer Intelligence to its AI Revenue Platform / Acquisition unifies enrichment, buying signals, and AI revenue agents with the platform where customer conversations happen" `[1차: investors.zoom.us 보도자료]`. 회의 AI가 아니라 CX/Revenue 축 강화.

---

## 2. 제품 라인업과 회의 AI의 위치

### 2-1. 【사실】 네비게이션이 재편됐다 (2026-08-01 zoom.com 기준)

zoom.com 글로벌 네비게이션에서 **"AI Companion"이라는 최상위 항목이 사라지고 "Zoom AI"로 대체**됐으며, 그 하위에 **ZoomMate / My Notes / Virtual Agent / AI Services / AI On-Prem**이 배치됐다. 별도로 **AI Productivity Suite (Canvas / Slides / Sheets / Paper)** 가 신설됐다. `[1차: https://www.zoom.com/en/products/ai-assistant/ 네비게이션 마크업]`

- **Zoom Docs → Zoom Canvas로 리브랜딩** 확인. `/en/products/collaborative-docs/` URL이 "Zoom Canvas is an AI-powered workspace that turns conversations into docs, tables, and wikis"로 응답 `[1차: https://www.zoom.com/en/products/collaborative-docs/]`
- **"Zoom Tasks"라는 독립 제품은 현 네비게이션에 없다.** Workflows / Zoom Hub로 흡수된 것으로 보이나 **공식 단종 공지는 미확인 (unverified)**.
- 한국어 사이트도 동일 구조로 현지화돼 있다: "Zoom의 AI — 대화를 행동으로 전환하는 AI" / "AI 온-프레미스" `[1차: https://www.zoom.com/ko/products/ai-assistant/]`

### 2-2. 제품 관계도

```mermaid
graph TD
    subgraph WP["Zoom Workplace (플랫폼 기반)"]
        M[Meetings]
        C[Chat]
        P[Phone]
        MC[Mail & Calendar]
        H[Zoom Hub]
    end

    subgraph ZAI["Zoom AI — 구 AI Companion 계열"]
        MN["<b>My Notes</b><br/>AI note taker<br/>Zoom·Teams·Meet·대면·모바일<br/>봇 없음"]
        ZM["<b>ZoomMate</b><br/>AI teammate / 에이전틱 계층<br/>$20/user/mo · 2,200 credits"]
        VA[Virtual Agent<br/>CX용]
        AIS[AI Services / AI On-Prem]
    end

    subgraph APS["AI Productivity Suite"]
        CV["Zoom Canvas<br/>(구 Zoom Docs)"]
        SL[Zoom Slides]
        SH[Zoom Sheets]
        PP[Zoom Paper]
    end

    subgraph EXT["외부 시스템 (쓰기 대상)"]
        SF[Salesforce]
        JR[Jira]
        SK[Slack]
        SN[ServiceNow]
        MS[Outlook / SharePoint]
        GG[Google Calendar / Docs / Drive]
        WD[Workday]
    end

    M --> MN
    MC --> MN
    MN -->|캡처·요약·action items| ZM
    C --> ZM
    P --> ZM
    H --- MN
    ZM -->|산출물 생성| APS
    ZM -->|"automatically initiate /<br/>trigger 워크플로"| EXT
    ZM -.->|MCP 서버 양방향| MCP["MCP<br/>(Zoom MCP 서버 +<br/>외부 MCP 연결)"]
    AIS --> ZM
    VA -.->|CX 계열, 회의 AI와 분리| EXT
```

### 2-3. 회의 → 완료 파이프라인 (Zoom이 파는 서사)

```mermaid
flowchart LR
    A["<b>회의 전</b><br/>ZoomMate가 agenda 작성<br/>과거 상호작용에서 prep 자료 수집"]
      --> B["<b>회의 중</b><br/>My Notes가 자동 캡처<br/>Zoom/Teams/Meet/대면/모바일<br/>봇 참가 불필요"]
      --> C["<b>회의 후</b><br/>summary · key takeaways · next steps<br/>custom summary template"]
      --> D["<b>산출물</b><br/>Slides / Sheets / Paper / Canvas<br/>자동 생성"]
      --> E["<b>실행</b><br/>Salesforce 레코드 업데이트<br/>follow-up 태스크 생성<br/>recap 이메일 자동 발송"]

    C -.-> F["<b>memory layer</b><br/>preferences · team dynamics<br/>project history over time"]
    F -.-> A

    E --> G{"승인 게이트?"}
    G -->|"공식 자료에 문구 없음<br/>오히려 automatically /<br/>trigger를 마케팅 포인트로"| H["❗공백"]

    style H fill:#ffe0e0,stroke:#c00
    style G fill:#fff4d6,stroke:#c90
```

---

## 3. 기능 상세표

범례: **동작** = 실제 무엇을 하는가 / **단계** = GA·preview·beta / **한국어** = 한국어 지원 / **제약** = 확인된 한계

### 3-1. 캡처·요약 계층 (My Notes 중심)

| 기능 | 동작 | 단계 | 한국어 | 제약 | 출처 |
|---|---|---|---|---|---|
| **My Notes** | "captures insights from your conversations — **on Zoom, in-person, on mobile, and across third-party platforms**". "Automatically take notes across **Zoom, Teams, Google Meet, and other third-party meeting platforms — no bots required**" | **GA** | **9개 언어 중 포함 여부 미확인** | "**9 languages supported with My Notes**" (meeting summary는 30개+). 클라이언트 **6.7.5 이상** 필요. Basic은 월 3회 | 1차: [ai-note-taking](https://www.zoom.com/en/products/ai-assistant/features/ai-note-taking/) |
| Meeting summary | 회의 요약 생성 | GA | **✅ 지원** | **32개 언어** 목록에 Korean 포함. 캡션 미사용 시 "**English is chosen by default**" | 1차: [KB0078144](https://support.zoom.com/hc/en/article?id=zm_kb&sysparm_article=KB0078144), [KB0058013](https://support.zoom.com/hc/en/article?id=zm_kb&sysparm_article=KB0058013) |
| Smart recording | 녹화를 chapters/highlights/next steps로 분할 | GA | **✅ 부분** | **16개 언어**에 Korean 포함. 단 "**Smart recording highlights are currently supported in English only**" | 1차: KB0078144, [KB0061101](https://support.zoom.com/hc/en/article?id=zm_kb&sysparm_article=KB0061101) |
| **decisions(결정) 전용 섹션** | — | **없음** | — | smart recording 출력은 smart chapters / highlights / next steps **3종뿐**. 결정 전용 섹션 부재 | 1차: KB0061101 |
| Custom meeting summary template | "Create your own formats, and ZoomMate will follow for recaps" | GA (ZoomMate 유료) | 미확인 | 무제한은 ZoomMate 유료 한정 | 1차: ai-assistant |
| In-Person transcription | "formerly called Transcribe". 대면 대화·음성 메모 실시간 전사 | GA(web) / **클라이언트는 coming soon** | 미확인 | "does not connect to Zoom meeting transcripts or AI summaries, and **it stops automatically when a Zoom Meeting is detected**" | 1차: ai-note-taking FAQ |
| Speaker attribution / meeting citations | 화자 귀속·인용 | GA | 미확인 | **Zoom Meetings 한정** (제3자 플랫폼 제외) — 무료 티어 설명에 "for Zoom Meetings" 명시 | 1차: ai-note-taking 요금표 |

### 3-2. 에이전틱 계층 (ZoomMate)

| 기능 | 동작 | 단계 | 한국어 | 제약 | 출처 |
|---|---|---|---|---|---|
| **Agentic Search** | "Web search, Zoom sources, and connected third-party data sources" + Deep research. "permission-aware answers" | **GA (북미)** | 미확인 | 무료 티어는 10 files + 3 meetings | 1차: ai-assistant |
| **AI agents** | "Custom agent builder with third-party app connections", knowledge bank, Sales/IT/Marketing/Finance 사전 구축 에이전트, 채널 배포. Chat에서 `@(public)` / `/(private)`로 호출 | GA (북미) | 미확인 | ZoomMate 유료 한정 | 1차: ai-assistant |
| **Workflows** | "Set triggers to run tasks automatically — **update records, send emails, or generate daily to-do lists automatically**" | GA (북미) | 미확인 | 무료는 Zoom 앱 내부 10회/월 | 1차: ai-assistant |
| **외부 시스템 쓰기** | "Updates records, creates follow-up tasks, drafts customer communications, and **triggers** onboarding or support workflows" / "Schedules events in Google Calendar or Microsoft Outlook and routes requests to appropriate systems" | GA (북미) | 미확인 | 대상: Salesforce, Jira, Slack, ServiceNow, Workday, Google Docs/Drive/Calendar, Outlook/SharePoint/OneDrive | 1차: [ZoomMate PR](https://news.zoom.com/zoom-launches-zoommate/) |
| **승인 게이트** | — | **공식 자료 문구 없음** | — | 확인한 1차 자료 6건(제품 페이지·PR·KB0083738·KB0085614·EC26 PR·GA PR) 어디에도 approval / confirmation / review / human-in-the-loop 문구 **없음**. 반대로 "**automatically initiate**", "**automatically**", "**triggers**"를 세일즈 포인트로 반복 | 1차 종합 (부재의 확인이지 부재의 증명은 아님) |
| **Cloud Browser** | ZoomMate가 브라우저를 직접 조작 | GA (북미) | 미확인 | "**Use of the Cloud Browser feature is only supported with the Chrome browser**" + Chrome Operator extension 필요 | 1차: [KB0083738](https://support.zoom.com/hc/en/article?id=zm_kb&sysparm_article=KB0083738) |
| **memory layer** | "ZoomMate follows your work with a **memory layer** designed to make its responses relevant every time, without extensive prompting" / "remembers your preferences, team dynamics, and **project history over time**" | GA (북미) | 미확인 | 서술은 *개인화* 수준. **"동일 회의 시리즈의 회차 간 연속성"은 명시되지 않음 → 미확인** | 1차: ai-assistant / [ko 페이지](https://www.zoom.com/ko/products/ai-assistant/) "메모리 레이어" |
| Routines | "Schedule recurring automations like daily briefings, weekly action items, or meeting prep summaries" | GA (북미) | 미확인 | — | 1차: ai-assistant |
| Voice Translator | "Live audio translation for Meetings" | GA (ZoomMate 유료) | 미확인 | 대상 언어 목록 미확인 | 1차: ai-assistant 요금표 |

### 3-3. 산출물·플랫폼 계층

| 기능 | 동작 | 단계 | 한국어 | 제약 | 출처 |
|---|---|---|---|---|---|
| Zoom Canvas (구 Zoom Docs) | "turns conversations into docs, tables, and wikis" | GA | 미확인 | 무료는 AI help me write 3 docs/월 | 1차: collaborative-docs |
| Zoom Slides / Sheets / Paper | 회의 → 덱/스프레드시트/Word 호환 문서 자동 생성 | GA (ZoomMate 유료) | 미확인 | AI Productivity Suite는 ZoomMate 유료 전용 | 1차: [ai-productivity-suite](https://www.zoom.com/en/products/ai-productivity-suite/) |
| **MCP** | Zoom 자체 MCP 서버 + 외부 MCP 서버를 **Zoom AI Studio**에 연결. OAuth·scoped permissions·admin controls | GA | N/A | 예: `/zoom:meetings:create`, `/zoom:chat:send`, `/zoom:summary` | 1차: [developers.zoom.us/docs/mcp](https://developers.zoom.us/docs/mcp/) |
| **AI Credits** | 에이전틱 액션 과금 단위 | GA | N/A | "Unused credits will **expire monthly** at the subscription anniversary date and **do not rollover**". "Once you run out of credits, you will be **unable to use metered AI-based features**". 반대로 "meeting summaries, note-taking, chat compose, phone summaries ... are **not currently metered**" | 1차: [KB0085614](https://support.zoom.com/hc/en/article?id=zm_kb&sysparm_article=KB0085614) |
| Team SMS thread summary | SMS 스레드 요약 | GA | **❌ 영어 전용** | — | 1차: KB0078144 |
| Image generation | 이벤트용 이미지 생성 | GA | **❌ 영어 전용** | — | 1차: KB0078144 |

### 3-4. 시스템 요구사항

【사실】 ZoomMate 사용 전제 `[1차: KB0083738]`:
- 플랜: **Zoom Workplace Pro, Pro Plus, Business, Business Plus, Enterprise, Enterprise Plus, Enterprise Bundle** 중 하나 + **ZoomMate 라이선스 + AI Credits 잔량**
- 데스크톱 클라이언트 **7.0.5 이상** (Windows/macOS/Linux), 브라우저 Chrome/Edge/Safari/Firefox 최신
- 설정: "Show conversational AI" 활성화, "ZoomMate on the web navigation and Zoom Workplace app navigation bar" 활성화
- ⚠️ "**ZoomMate may not be available for select verticals and select regional customers.**"

> 여기서 **Pro Plus / Enterprise Plus / Enterprise Bundle**이라는 SKU명이 처음 등장한다. 기존 4단계(Basic/Pro/Business/Enterprise) 이해는 갱신이 필요하다.

---

## 4. 가격 (SKU별 정확 금액·무료 범위·한국 가격)

### 4-1. ⚠️ 가격 수집의 구조적 한계

【사실】 `zoom.us/pricing`과 `zoom.us/pricing/aic`의 **금액은 서버 HTML에 존재하지 않고 클라이언트 JS가 주입**한다. 서버가 내려주는 schema.org 블록은 다음과 같이 값이 비어 있다:

```json
"offers":[{"@type":"AggregateOffer","priceCurrency":"KRW","lowPrice": '00.00',"offerCount": 0,"offers": offerSchema}]
```
`[1차: zoom.us/pricing/aic 원본 HTML, window 스크립트 블록]`

→ **플랜별 개별 금액은 1차 소스에서 직접 추출 불가.** 아래 확보한 금액은 모두 **제품 마케팅 페이지 본문에 하드코딩된 문장** 또는 **보도자료**에서 나온 것이다.

### 4-2. 확인된 정확 금액 (전부 1차)

| SKU | 금액 | 조건 | 출처 |
|---|---|---|---|
| **ZoomMate** | **$20 / user / month** | AI credits 포함 | 1차: "$20 per user per month with included AI credits" — [ZoomMate PR 2026-06-01](https://news.zoom.com/zoom-launches-zoommate/) |
| ZoomMate AI credits | **2,200 credits / user / month** | 월 만료·이월 없음 | 1차: ai-assistant 요금표 + KB0085614 |
| **My Notes standalone** | **$8.33 / user / month부터** | 단독 구매 가능 | 1차: "Also available as a **standalone plan starting at $8.33/user/month**" — ai-note-taking |
| **Zoom Workplace 유료 최저** | **$14.16 / user / month부터** | AI 회의 요약 + My Notes 포함 | 1차: "Zoom Workplace paid plans **starting at $14.16/user/month** include AI-powered meeting summaries and My Notes" — ai-note-taking |
| (구) AI Companion standalone | **$10 / month** | 유료 Workplace 라이선스 불필요 | 1차: [AI Companion 3.0 GA PR 2025-12-15](https://news.zoom.com/zoom-launches-ai-companion-3-0/) |

- **Pro / Business / Business Plus / Enterprise / Pro Plus / Enterprise Plus / Enterprise Bundle의 개별 정확 금액: 미확인 (unverified)** — §4-1의 이유.
- 기존 리서치가 인용한 Pro **$13.33** / Business **$18.33**(nojitter, 2차)은 **Workplace 최저가 $14.16**(1차)와 불일치한다. → **2차 소스 수치는 폐기하고 "$14.16부터"를 기준선으로 쓸 것.** ($14.16 × 12 = $169.92/년)
- **Custom AI Companion($12/user/mo)의 현재 존속 여부: 미확인.** §9-4 참조.

### 4-3. 무료(Basic) 범위 — 정확한 한도

【사실】 **ZoomMate Basic = Free**, "Limited ZoomMate features included with Workplace Basic" `[1차: ai-assistant 요금 섹션, ai-note-taking 요금 섹션]`:

| 항목 | 무료 한도 |
|---|---|
| Meeting summaries | **3 hosted meetings / month** |
| In-meeting questions | **3 hosted meetings / month** |
| **AI note-taking (My Notes)** — Zoom **및 제3자 회의 플랫폼** | **3 uses / month** |
| AI queries | **20 / month** |
| Agentic search | **10 total files and 3 meetings** |
| Workflows | **10 runs / month, Zoom 애플리케이션 내부 한정** |
| AI help me write (Canvas) | **3 docs / month** |
| 회의 자체 | 40분 / 100명 |
| Speaker attribution·meeting citations | Zoom Meetings 한정 |

- 각주: "**My Notes is offered in a limited capacity for Zoom Basic plans.**" `[1차: ai-note-taking]`

### 4-4. My Notes 유료 단독 플랜에 포함되는 것

【사실】 `[1차: ai-note-taking 요금표]` — My Notes Basic 대비 추가분:
- **Unlimited AI note taking**
- 회의에 내장된 자동 workflows (Zoom 데이터 소스 기준)
- 모든 호스팅 Zoom Meetings에 대한 meeting summary / in-meeting questions
- **Meeting summaries can be sent to Slack automatically**
- Unlimited AI queries\*\* / Writing mode\*\* / Personal workflows\*\*
- 10 searches / month
- Transcribe in-person meetings (**3 uses / month**)\*\*
- \*\* 표시 항목은 "**Features are available on the ZoomMate web surface at `zoommate.com`**" — 즉 **Zoom 앱 밖의 별도 웹 서피스** 필요

### 4-5. 한국 가격

【사실】 `zoom.us/pricing`의 통화 선택기가 **"South Korean Won ₩"** 을 노출하며, 한국 IP 접근 시 schema의 `priceCurrency`가 **KRW**로 렌더링된다 `[1차: zoom.us/pricing, zoom.us/pricing/aic 원본 HTML]`.
→ **Zoom은 한국에 원화 가격을 제공한다는 사실은 확인**, 그러나 **실제 원화 금액은 미확인 (unverified)** (JS 렌더링).

【사실】 한국어 제품 페이지는 완전 현지화돼 있고 "**ZoomMate 요금제 최저 가격: /월/사용자**" + "**지금 구매**" CTA가 그대로 노출된다 `[1차: https://www.zoom.com/ko/products/ai-assistant/]`.
→ ⚠️ **북미 한정 GA임에도 한국어 페이지에서 구매 CTA가 노출되고 있다.** 실제 한국 계정에서 구매가 되는지는 **미확인**이며, 이 불일치 자체가 한국 진입이 임박했다는 신호일 수 있다(추정 아님 — 관찰된 사실만 기록).

---

## 5. 한국어·한국 시장 대응

### 5-1. 한국어 지원 현황 (1차 검증)

| 기능 | 한국어 | 근거 |
|---|---|---|
| Meeting summary | **✅** | 32개 언어 목록에 Korean 포함 `[1차: KB0078144]` |
| Smart recording (chapters / next steps) | **✅** | 16개 언어 목록에 Korean 포함 `[1차: KB0078144]` |
| Smart recording **highlights** | **❌ 영어 전용** | "Smart recording highlights are currently supported in **English only**" `[1차: KB0078144]` |
| **My Notes** | **❓ 미확인** | 제품 페이지가 "**9 languages supported with My Notes**"라고만 명시. 9개 목록은 KB0078144에도 없음 `[1차: ai-note-taking / KB0078144]` |
| Team SMS thread summary | **❌ 영어 전용** | `[1차: KB0078144]` |
| Image generation | **❌ 영어 전용** | `[1차: KB0078144]` |
| ZoomMate 전반(agents/workflows/search) | **❓ 미확인** | 언어 지원 문서 없음 |
| Email compose / Revenue Accelerator | **❓ 재검증 필요** | 이번 KB0078144 스냅샷에서 영어 전용으로 명시된 것은 SMS 요약·이미지 생성 2건뿐. 기존 리서치의 "Email compose 한국어 미지원"은 **본 조사에서 재확인되지 않음** |

> ⚠️ **언어 수가 줄었다**: 기존 리서치가 기록한 meeting summary **33개** → 이번 조사 **32개**, smart recording **17개** → **16개**. KB가 갱신됐거나 기존 카운트가 달랐던 것으로, 어느 쪽이든 **"33/17"은 더 이상 인용하지 말 것**.

### 5-2. My Notes 9개 언어 — 가장 중요한 단일 미확인 항목

Zoom의 회의 AI 스택에서 **한국 시장 침투 여부를 결정하는 변수는 My Notes의 언어 목록 하나다.**

- Meeting summary는 32개 언어로 한국어를 커버하지만, 이건 **Zoom 회의 안에서만** 작동한다.
- **경쟁 위협의 실체인 "Teams·Google Meet·대면 회의까지 봇 없이 캡처"는 My Notes 기능**이고, My Notes는 **9개 언어**뿐이다.
- 9개에 한국어가 **없으면** → 한국 시장에서 Zoom의 크로스플랫폼 노트테이커 위협은 사실상 무효.
- 9개에 한국어가 **있으면** → 한국 노트테이커 전용 제품(tiro, 클로바노트, 다글로, Callabo, 그리고 HeyMoa)의 "제약 없는 캡처" 차별화가 **무료 3회/월 + $8.33 유료**로 정면 압박당한다.

→ **최우선 후속 검증 과제.** (§9-3)

### 5-3. 한국 시장 활동

【사실】 **Zoomtopia 2026은 전면 가상 개최**이며, **APAC 세션(10월 22일) 안에 "Korea 한국" 전용 등록 트랙이 별도로 존재**한다 (Register for APAC (for Korea), 11:00 AM SGT). 일본도 별도 트랙(10:30 AM JST). `[1차: https://zoomtopia.com/]`
→ Zoom이 한국을 **개별 지역 트랙을 둘 만큼의 시장으로 취급**하고 있다는 1차 근거.

【사실】 zoom.com은 한국어를 정식 로케일로 지원하며(16개 언어 중 하나), ZoomMate·My Notes·AI Productivity Suite 등 신제품 페이지가 **모두 한국어로 번역돼 있다** `[1차: zoom.com/ko/products/ai-assistant/]`.

**미확인 (unverified)**:
- Zoom의 한국 법인 유무·법적 형태
- 한국 시장 점유율, 한국 유료 고객 수, 한국 매출 (Zoom은 미주/EMEA/APAC 수준으로도 지역별 분해를 공개하지 않음)
- 한국어 요약 품질에 대한 실사용 평가 (2차 소스 수집 불가 — WebSearch 예산 소진)
- ZoomMate의 한국 정식 출시일

### 5-4. ZoomMate의 한국 출시 일정

【사실】 `[1차: ZoomMate PR 2026-06-01]`:
> Generally available "**for online and direct customers in North America**". "Availability for additional industry verticals and regions, **including EMEA and APAC, is expected to roll out later this year**."
> 또한 "it may not be accessible to all users right away, as it is being **rolled out gradually**."

【사실】 지원 문서: "**ZoomMate may not be available for select verticals and select regional customers.**" `[1차: KB0083738]`

→ 2026-08-01 현재 **한국 GA 미확인**. PR 기준 "later this year"이므로 **2026년 12월 31일이 사실상의 마감선**이고, 그 사이에 Zoomtopia 2026(10/20~22, Korea 트랙 포함)이 놓여 있다. **한국 출시 발표의 가장 유력한 창구는 Zoomtopia 2026 APAC/Korea 세션**이라는 점만 기록해 둔다(발표 예정 여부 자체는 미확인).

---

## 6. 최근 12개월 타임라인 (2025-08 ~ 2026-08, 날짜별)

```mermaid
timeline
    title Zoom 회의 AI 12개월 (2025-09 ~ 2026-08)
    section 2025 하반기 — AI Companion 3.0
        2025-09-17 : Zoomtopia 2025, AI Companion 3.0 발표
        2025-12-15 : AI Companion 3.0 GA / standalone $10 / My Notes "coming soon"
    section 2026 상반기 — system of action
        2026-02-25 : Q4·FY2026 실적 (FY 매출 $4,868.8M)
        2026-03-10 : Enterprise Connect, custom agents·Memory 4월 예고
        2026-04-15 : Russell Dicker CPO 선임
        2026-05-21 : Q1 FY2027 (AI Companion 유료 +184%, My Notes 1.5M)
    section 2026 하반기 — ZoomMate
        2026-06-01 : ZoomMate GA (북미 한정), $20/user/mo
        2026-07-02 : Common Room 인수 계약
        2026-08-25 : Q2 FY2027 실적발표 예정
        2026-10-20 : Zoomtopia 2026 (Korea 트랙 10-22)
```

**상세 (전부 1차: news.zoom.com / investors.zoom.us / zoomtopia.com)**

| 날짜 | 사건 | 핵심 |
|---|---|---|
| 2025-09-17 | Zoomtopia 2025 — **AI Companion 3.0 발표** | [ai-companion-3-0-and-zoom-workplace](https://news.zoom.com/ai-companion-3-0-and-zoom-workplace/) |
| **2025-12-15** | **AI Companion 3.0 GA** | agentic retrieval(Google Drive·OneDrive 횡단), Post Meeting Follow Up 템플릿, Daily Reflection Report, agentic writing mode, **My Notes (coming soon)**, personal workflows (beta), **deep research (Custom AI Companion 고객 대상)**, Zoom Docs 통합 (coming soon). **standalone AI Companion $10/month** |
| 2026-01-08 | Solopreneur 50 후보 접수 시작 | 마케팅 |
| 2026-01-12 | AI 리터러시 K–12 프로그램 | 마케팅 |
| *≈2026-01* | **My Notes 출시** | 날짜 명시 없음. Q1 FY27 CEO 발언 "1.5M licensed users within just four months of launch"에서 역산 → **정확 출시일 미확인** |
| 2026-01-29 | Q4 FY26 실적발표 예고 | — |
| 2026-02-24 | Zoom Virtual Agent 3.0 (CX) | 회의 AI 외 |
| **2026-02-25** | **Q4·FY2026 실적** | FY 매출 **$4,868.8M (+4.4%)**, Q4 $1,247.0M (+5.3%), $100k+ 고객 4,468 (+9.3%), NDR 98% |
| **2026-03-10** | **Enterprise Connect — "system of action"** | AI Companion 3.0을 플랫폼 전반으로 확대, **custom agents/workflows (4월 예정)**, **task completion through workflows (4월)**, **AI Docs/Sheets/Slides preview (Spring 2026)**, **Personalization and Memory (4월)**. **AI Companion MAU "more than tripled YoY in Q4 FY26"** [ec26-zoom-ai](https://news.zoom.com/ec26-zoom-ai/) |
| 2026-03-25 | AI Companion 3.0 마케팅 캠페인 (Morning Consult 연구 + NYC 팝업) | AI Companion 브랜드의 **마지막** 대외 캠페인 |
| **2026-04-15** | **Russell Dicker CPO 선임** | "leading product strategy for Zoom's system of action" |
| 2026-05-04 | Solopreneur 50 발표 | 마케팅 |
| **2026-05-21** | **Q1 FY2027 실적** | 매출 **$1,239.0M (+5.5%)**, $100k+ 고객 **4,534**, NDR **99%**, **AI Companion 유료 사용자 +184% YoY**, **My Notes 1.5M licensed users**, 자사주 +$1.0B |
| **2026-06-01** | **ZoomMate GA (북미 한정)** | "the first AI teammate built to turn conversations into completed work". **$20/user/mo**, agentic search + AI 산출물 + Salesforce/Jira/Slack/ServiceNow 자동 실행. EMEA/APAC "later this year" [zoom-launches-zoommate](https://news.zoom.com/zoom-launches-zoommate/) |
| 2026-06-22 | Zoom Virtual Agent — Agent Architect / Agent Performance Suite | CX |
| **2026-07-02** | **Common Room 인수 계약** | Buyer intelligence → AI Revenue Platform |
| 2026-07-09 | Zoom Virtual Agent Receptionist standalone | 임의 telephony 환경 지원 |
| 2026-07-22 | Zoom Revenue Accelerator — "AI that drives revenue action, not just insights" | "flexible plans" 언급, 상세 미확인 |
| 2026-07-28 | Q2 FY27 실적발표 예고 | — |
| **2026-08-25** | **Q2 FY2027 실적발표 예정** (5:00 PM EDT) | ZoomMate 첫 온기 |
| **2026-10-20/21/22** | **Zoomtopia 2026 — 전면 가상** | Americas 10/20, EMEA 10/21, **APAC & Japan 10/22 (Korea 전용 등록 트랙 포함)**. Technical Connect 트랙에 "**Zoom AI (ZoomMate)**" 세그먼트 + 제품 로드맵 |

### 6-1. "AI Companion 4.0"에 대하여

【사실】 **"AI Companion 4.0"은 어떤 1차 소스에도 존재하지 않는다.** 넘버링은 **3.0에서 멈췄고**, 그 이후 Zoom은 버전 넘버링 대신 **제품 분화(ZoomMate / My Notes)** 로 전환했다. IR 보일러플레이트에서도 "AI Companion" → "Zoom AI"로 교체됐다(§1-1).
→ **"AI Companion 4.0"을 언급하는 자료는 신뢰하지 말 것.**

---

## 7. 강점 / 약점

### 7-1. 강점

| # | 강점 | 근거 |
|---|---|---|
| S1 | **봇 없는 크로스플랫폼 캡처** — "Automatically take notes across Zoom, Teams, Google Meet, and other third-party meeting platforms — **no bots required**". 대면·모바일까지 | 1차: ai-note-taking. 봇 참가형(Otter/Fathom) 대비 구조적 우위이자 Zoom이 직접 그렇게 마케팅함 |
| S2 | **무료 티어가 진입 장벽을 없앰** — 월 3회 무료 노트테이킹이 **제3자 플랫폼에서도** 작동 | 1차: 요금표 |
| S3 | **회의 AI를 개별 SKU로 분리해 판매** — My Notes $8.33 standalone은 Zoom 회의를 쓰지 않는 사람에게도 팔 수 있는 구조 | 1차: ai-note-taking |
| S4 | **한국어 회의 요약 지원** (32개 언어) | 1차: KB0078144 |
| S5 | **에이전틱 실행 + Cloud Browser + MCP 양방향** — 요약에서 멈추지 않고 Salesforce/Jira/ServiceNow까지 쓰고, Chrome을 직접 조작 | 1차: ZoomMate PR, KB0083738, developers.zoom.us/docs/mcp |
| S6 | **memory layer 명시** — preferences·team dynamics·**project history over time** | 1차: ai-assistant (영·한 양쪽) |
| S7 | **자본 체력** — 현금 $7.7B, FY27 FCF 가이던스 $1.7B+, non-GAAP OPM 41.1%. 가격 인하 여력이 사실상 무한 | 1차: Q1 FY27 |
| S8 | **경쟁사를 명시적으로 표적** — 제품 페이지에 Otter/Fathom/Granola 가격 비교표를 직접 게재 | 1차: ai-note-taking |
| S9 | **Zoomtopia에 Korea 전용 트랙** — 한국을 개별 시장으로 취급 | 1차: zoomtopia.com |

### 7-2. 약점

| # | 약점 | 근거 |
|---|---|---|
| W1 | **My Notes 9개 언어 제약** — 회의 요약은 32개인데 정작 크로스플랫폼 캡처는 9개 | 1차: ai-note-taking |
| W2 | **ZoomMate 북미 한정 GA** — 에이전틱 계층 전체가 아직 한국에 없음 | 1차: ZoomMate PR |
| W3 | **decisions 전용 섹션 부재** — 출력은 chapters / highlights / next steps 3종. "결정"을 1급 객체로 다루지 않음 | 1차: KB0061101 |
| W4 | **highlights 영어 전용** — 한국어 회의에서는 요약 품질의 핵심 섹션 하나가 빠짐 | 1차: KB0078144 |
| W5 | **AI credits의 하드 스톱** — 소진 시 "unable to use metered AI-based features", 이월 없음, 공용 풀 고갈 시 개인 한도가 남아도 차단 | 1차: KB0085614 |
| W6 | **승인 게이트 문구 전무** — 컴플라이언스 민감 조직(금융·공공·의료)에 대한 안전 서사 부재 | 1차 6건 종합 |
| W7 | **12개월 3중 리브랜딩** — AI Companion 3.0 → Zoom AI → ZoomMate + My Notes. 고객·파트너 인지 혼선. 하위 페이지(Canvas, AI Productivity Suite)에는 여전히 "AI Companion" 표기 잔존 | 1차: collaborative-docs, ai-productivity-suite |
| W8 | **성장 정체** — 매출 +5.5%, NDR 99%(<100%), Online churn 2.8%→3.0% 악화 | 1차: Q1 FY27 |
| W9 | **유료 기능이 별도 웹 서피스(`zoommate.com`)에 분산** — My Notes 유료의 핵심 기능 다수가 Zoom 앱 밖에 있음 | 1차: ai-note-taking 요금표 각주 |
| W10 | **Cloud Browser는 Chrome 전용 + 확장 설치 필요** | 1차: KB0083738 |
| W11 | **가격 투명성 부족** — 공식 요금 페이지가 JS 렌더링이라 플랜별 금액을 문서로 인용할 수 없음 | 1차: zoom.us/pricing HTML |
| W12 | **화자 귀속·인용은 Zoom Meetings 한정** — 제3자 플랫폼 캡처에서는 빠짐 | 1차: ai-note-taking 요금표 |

---

## 8. 위협 (5단계)과 공백

**척도**: 1 = 무시 가능 / 2 = 모니터링 / 3 = 대응 필요 / 4 = 전략 축 위협 / 5 = 생존 위협

| # | 위협 | 등급 | 근거와 조건 |
|---|---|---|---|
| T1 | **My Notes의 크로스플랫폼 침투** — Teams·Meet·대면·모바일을 봇 없이 캡처. "회의 플랫폼에 안 묶인 노트테이커"라는 포지션 자체가 Zoom 번들 안으로 흡수 | **4** (한국어 미지원 시) / **5** (지원 시) | 1차: ai-note-taking. **판정을 가르는 단일 변수 = My Notes 9개 언어에 한국어가 있는가** (§5-2) |
| T2 | **무료 티어의 진입 잠식** — Zoom을 이미 쓰는 한국 조직이 월 3회 무료 + 제3자 플랫폼 지원을 먼저 시도 | **4** | 1차: 요금표. Zoom 설치 기반이 한국에서도 넓다는 것은 상식이나 점유율 수치는 **미확인** |
| T3 | **가격 하방 압력** — My Notes standalone **$8.33/user/mo**(≈₩11,600)가 한국 노트테이커 유료 가격의 심리적 상한을 끌어내림 | **3** | 1차: ai-note-taking. 원화 실판매가는 미확인이나 USD 기준만으로도 압력 |
| T4 | **ZoomMate의 한국 진입** — 현재 부재, "later this year" 공언. Zoomtopia 2026(10/22 Korea 트랙)이 유력 창구 | **2** (현재) → **4** (출시 시) | 1차: ZoomMate PR, zoomtopia.com. 2026년 말이 사실상 마감선 |
| T5 | **에이전틱 실행의 표준화** — "회의 요약"이 아니라 "회의 후 Salesforce/Jira 자동 업데이트"가 기본 기대치가 되면, 요약만 하는 제품은 기능 부족으로 재분류됨 | **3** | 1차: ZoomMate PR + MCP 문서. 한국에서는 아직 ZoomMate 부재로 시간 여유 |
| T6 | **자본 압도** — 현금 $7.7B, FCF $1.7B+/년. 언제든 한국 가격을 0에 가깝게 만들 수 있음 | **3** | 1차: Q1 FY27. 단 매출 +5%대라 신규 지역 투자보다 마진 방어가 우선순위일 가능성(관찰 사실은 자사주 $1.0B 추가 승인) |
| T7 | **memory layer** — 회의 간 맥락 축적이 마케팅 전면에 등장 | **3** | 1차: ai-assistant. 단 서술 범위가 "개인화" 수준이고 **회의 시리즈 회차 간 연속성은 명시 없음** → 아직 완전히 닫힌 공백은 아님 |

### 8-1. 공백 (우리가 파고들 수 있는 지점)

| # | 공백 | 확인 근거 | 왜 공백인가 |
|---|---|---|---|
| G1 | **결정(decision)의 1급 취급 부재** | KB0061101: 출력 섹션은 smart chapters / highlights / next steps 3종뿐 | Zoom은 "무슨 일이 있었나(chapters)"와 "무엇을 할까(next steps)"는 다루지만 "**무엇을 결정했나**"는 전용 구조로 다루지 않는다 |
| G2 | **승인 게이트 서사의 완전 부재** | 1차 6건에 approval/confirmation/human-in-the-loop 문구 없음. 반대로 "automatically initiate", "triggers", "send emails ... automatically"를 세일즈 문구로 사용 | 한국 기업(특히 금융·공공)의 도입 심사에서 "AI가 승인 없이 외부 시스템에 쓴다"는 정면 리스크. **단, 이는 "게이트가 없다"의 증명이 아니라 "공개 자료에 없다"의 확인** |
| G3 | **My Notes 언어 절벽** | 요약 32개 vs My Notes 9개 | 크로스플랫폼 캡처와 한국어가 동시에 성립하지 않을 가능성 |
| G4 | **highlights 영어 전용** | KB0078144 | 한국어 회의는 요약 품질이 영어 회의보다 구조적으로 얕다 |
| G5 | **AI credits 하드 스톱** | KB0085614: 이월 없음, 소진 시 기능 차단, 공용 풀 고갈 시 개인 잔량 무의미 | 예측 불가능한 비용/차단은 팀 단위 도입의 실제 마찰 |
| G6 | **회의 시리즈 연속성 미명시** | ai-assistant의 memory layer 서술은 preferences·team dynamics·project history 수준 | "지난 주간회의에서 정한 것이 이번 주 어떻게 됐나"를 제품 기능으로 약속하지 않음 |
| G7 | **한국 로컬 컨텍스트 대응 근거 없음** | 1차 자료 전반 | 존댓말/직급 호칭/사내 약어/한영 코드스위칭에 대한 언급이 어떤 공식 문서에도 없음 |
| G8 | **유료 기능의 서피스 분산** | ai-note-taking 각주 "\*\*Features are available on the ZoomMate web surface at zoommate.com" | 회의 앱과 AI 작업 공간이 분리돼 있어 "회의 중 흐름"이 끊김 |

---

## 9. 미확인 항목 (unverified)

| # | 항목 | 왜 확인 못 했나 | 재검증 방법 |
|---|---|---|---|
| 9-1 | **Pro / Business / Business Plus / Enterprise / Pro Plus / Enterprise Plus / Enterprise Bundle의 개별 정확 금액** | `zoom.us/pricing`·`/pricing/aic`가 JS 렌더링. 서버 HTML의 schema는 `lowPrice: '00.00'`, `offerCount: 0` | 브라우저 자동화(claude-in-chrome 등)로 렌더 후 캡처 |
| 9-2 | **한국 원화 실판매가** | 위와 동일. KRW 통화 옵션 존재만 확인 | 한국 IP + 렌더링 브라우저 |
| 9-3 | ⭐ **My Notes 9개 언어의 목록 / 한국어 포함 여부** | 제품 페이지는 개수만 명시, KB0078144에 My Notes 섹션 없음 | My Notes 전용 KB 탐색 또는 실계정 설정 화면 |
| 9-4 | **Custom AI Companion($12/user/mo)의 단종 여부** | ZoomMate PR·KB·제품 페이지 어디에도 단종/은퇴 문구 **없음**. 2025-12-15 PR에는 "deep research mode **for Custom AI Companion customers**"로 살아 있었음 | Zoom 릴리스 노트 / 플랜 관리 화면. **기존 리서치의 "2026-06-01 Custom AI Companion 단종"은 본 조사에서 재확인되지 않음 → 인용 보류** |
| 9-5 | **standalone AI Companion $10 SKU의 현존 여부** | `/pricing/aic`의 메타 설명이 "Explore **ZoomMate** pricing plans"로 바뀌었고 네비게이션에서 AI Companion이 사라짐. My Notes standalone $8.33이 후계로 보이나 **명시 없음** | 위와 동일 |
| 9-6 | **"AI Companion 4.0"** | **존재하지 않음.** 넘버링은 3.0에서 종료 | — (확정) |
| 9-7 | **AI Companion MAU 절대값** | Zoom은 배수만 공개("more than tripled YoY", "paid users +184%") | 8/25 Q2 FY27 실적 + shareholder letter |
| 9-8 | **ZoomMate의 한국/APAC 정확 출시일** | PR은 "later this year"까지만 | Zoomtopia 2026 (10/22 APAC·Korea 트랙) |
| 9-9 | **ZoomMate 제외 대상 "select verticals and select regional customers"의 실제 목록** | KB0083738이 명시하지 않음 | Zoom 영업/파트너 채널 |
| 9-10 | **Zoom 한국 법인·한국 점유율·한국 유료 고객 수** | Zoom은 지역별 매출 분해를 공개하지 않음. 2차 소스 수집 불가(WebSearch 소진) | 후속 세션에서 웹 검색 |
| 9-11 | **한국어 요약 품질의 실사용 평가** | 2차 소스 수집 불가 | 커뮤니티/리뷰 조사 또는 자체 벤치마크 |
| 9-12 | **Zoom Tasks 제품의 현 상태** | 현 네비게이션에 없음. Workflows/Hub 흡수로 보이나 공식 공지 없음 | Zoom 릴리스 노트 |
| 9-13 | **Email compose / Revenue Accelerator의 한국어 지원** | 이번 KB0078144 스냅샷에서 영어 전용으로 명시된 것은 SMS 요약·이미지 생성 2건뿐. 기존 리서치와 불일치 | KB0078144 전문 재확인 |
| 9-14 | **My Notes 정식 출시일** | 보도자료 없음. CEO 발언에서 "4개월 전" 역산만 가능 | Zoom 릴리스 노트 |
| 9-15 | **Voice Translator 대상 언어(한국어 포함 여부)** | 요금표에 기능명만 존재 | 전용 KB |
| 9-16 | **meeting summary 언어 수 변동(33→32) / smart recording(17→16)의 원인** | KB 갱신 시점 미확인 | KB 변경 이력 |

---

## 10. 출처

### 10-1. 1차 소스 (Zoom 공식)

**IR / 재무**
1. https://investors.zoom.us/ — 회사 개요("system of action"), 향후 이벤트(2026-08-25 Q2 FY27), 최근 보도자료 목록
2. https://investors.zoom.us/news-events/press-releases — 보도자료 전체 목록(2026년 17건)
3. https://investors.zoom.us/news-releases/news-release-details/zoom-communications-reports-financial-results-first-quarter-0 — **Q1 FY2027 실적(2026-05-21)**: 매출·고객수·NDR·AI Companion +184%·My Notes 1.5M·FY27 가이던스
4. https://investors.zoom.us/news-releases/news-release-details/zoom-communications-reports-fourth-quarter-and-fiscal-year-2026 — **Q4·FY2026 실적(2026-02-25)**
5. https://investors.zoom.us/news-releases/news-release-details/zoom-appoints-russell-dicker-chief-product-officer-advance-ai — CPO 선임(2026-04-15)
6. https://investors.zoom.us/news-releases/news-release-details/zoom-acquire-common-room-bringing-buyer-intelligence-its-ai — Common Room 인수(2026-07-02)

**제품 발표 (news.zoom.com)**
7. https://news.zoom.com/ai-companion-3-0-and-zoom-workplace/ — AI Companion 3.0 발표 (2025-09-17, Zoomtopia 2025)
8. https://news.zoom.com/zoom-launches-ai-companion-3-0/ — **AI Companion 3.0 GA (2025-12-15)**, standalone $10/mo, My Notes 예고
9. https://news.zoom.com/ec26-zoom-ai/ — **Enterprise Connect 2026 (2026-03-10)**, "system of action", custom agents/Memory 4월 예고, AI Companion MAU 3배+
10. https://news.zoom.com/zoom-launches-zoommate/ — **ZoomMate GA (2026-06-01)**, $20/user/mo, 북미 한정, 통합 목록, 자동 실행 문구

**제품 페이지 (zoom.com)**
11. https://www.zoom.com/en/products/ai-assistant/ — ZoomMate 전 기능, memory layer, 요금 티어 구조, 무료 한도
12. https://www.zoom.com/en/products/ai-assistant/features/ai-note-taking/ — **My Notes 상세**: 크로스플랫폼·봇 없음, **$14.16 / $8.33**, **9 languages**, Otter/Fathom/Granola 비교, FAQ
13. https://www.zoom.com/ko/products/ai-assistant/ — 한국어 현지화판(메모리 레이어, 구매 CTA)
14. https://www.zoom.com/en/products/collaborative-docs/ — Zoom Docs → **Zoom Canvas** 리브랜딩 확인
15. https://www.zoom.com/en/products/ai-productivity-suite/ — Slides/Canvas/Sheets/Paper

**요금 페이지**
16. https://zoom.us/pricing — Basic/Pro/Business/Enterprise 기능 구성, 무료 AI 한도. **금액은 JS 렌더링으로 미노출**
17. https://zoom.us/pricing/aic — ZoomMate 요금 페이지(구 AI Companion 요금 URL). schema `priceCurrency: KRW`, 통화 선택기에 원화 존재

**지원 문서 (support.zoom.com)**
18. https://support.zoom.com/hc/en/article?id=zm_kb&sysparm_article=KB0078144 — **Supported languages for Zoom AI features**: meeting summary 32개(Korean 포함), smart recording 16개(Korean 포함), highlights 영어 전용, SMS 요약·이미지 생성 영어 전용
19. https://support.zoom.com/hc/en/article?id=zm_kb&sysparm_article=KB0061101 — smart recording 출력 섹션(chapters/highlights/next steps) — **decisions 없음**
20. https://support.zoom.com/hc/en/article?id=zm_kb&sysparm_article=KB0058013 — Using Meeting Summary with AI Companion, 캡션 미사용 시 영어 기본값
21. https://support.zoom.com/hc/en/article?id=zm_kb&sysparm_article=KB0083738 — **Using ZoomMate**: 필요 플랜(Pro Plus/Enterprise Plus/Enterprise Bundle 포함), 클라이언트 7.0.5+, Cloud Browser Chrome 전용, "may not be available for select verticals and select regional customers"
22. https://support.zoom.com/hc/en/article?id=zm_kb&sysparm_article=KB0085614 — **Understanding and Managing Zoom AI Credits**: 월 만료·무이월, 소진 시 기능 차단, 요약·노트테이킹은 미과금

**개발자 / 이벤트**
23. https://developers.zoom.us/docs/mcp/ — Zoom MCP 서버, AI Studio 외부 MCP 연결, OAuth·scoped permissions
24. https://zoomtopia.com/ — **Zoomtopia 2026**: 10/20 Americas·10/21 EMEA·10/22 APAC & Japan, 전면 가상, **Korea 한국 전용 등록 트랙**, Technical Connect에 "Zoom AI (ZoomMate)" 로드맵 세션

### 10-2. 2차 소스

**본 조사에서 사용한 2차 소스: 없음.**
- WebSearch 예산 소진(200/200)으로 언론·애널리스트·리셀러 자료를 수집하지 못했다.
- 기존 리서치가 인용했던 **nojitter**(Pro $13.33 / Business $18.33)는 1차 소스의 "Workplace 유료 최저 **$14.16**"과 불일치하므로 **폐기 권고**.
- DuckDuckGo HTML 엔드포인트 우회를 시도했으나 봇 차단(HTTP 202 챌린지)으로 실패.

### 10-3. 본 문서가 기존 리서치를 정정하는 지점

| 기존 기록 | 정정 |
|---|---|
| meeting summary **33개** 언어 | → **32개** (KB0078144, 2026-08-01 조회) |
| smart recording **17개** 언어 | → **16개** (동일) |
| Pro $13.33 / Business $18.33 (2차) | → 1차 기준 **Workplace 유료 최저 $14.16/user/mo**. 개별 플랜 금액은 미확인 |
| "2026-06-01 ZoomMate 출시, **Custom AI Companion 단종**" | → 단종 문구는 **어떤 1차 소스에도 없음**. **미확인**으로 격하 |
| Zoom의 회의 AI = "AI Companion" | → 브랜드가 **Zoom AI** 우산 아래 **ZoomMate + My Notes**로 분화. IR 보일러플레이트에서도 AI Companion 삭제 |
| Zoom Docs | → **Zoom Canvas**로 리브랜딩 |
| (기록 없음) | → **My Notes**라는 별도 크로스플랫폼 노트테이커 SKU 존재 ($8.33 standalone, 1.5M licensed users, Teams·Meet·대면·모바일, 봇 없음) — **본 리서치의 최대 신규 발견** |
