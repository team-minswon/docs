# 글로벌 독립형 AI 노트테이커 딥다이브

조사일: 2026-08-01 · 대상: standalone AI notetaker 17종 · 관점: HeyMoa(한국 AI 회의록 스타트업)

---

## 0. 이 문서의 위치와 방법

- **관계**: [`../2026-08-01-competitive-refresh.md`](../2026-08-01-competitive-refresh.md) §4가 요약표로 다룬 글로벌 노트테이커 군을, 제품별 전면 프로파일로 확장한다. refresh 문서의 【사실】은 재조사하지 않고 인용하며, 그 위에 **가격 전체 티어 · Free tier 정확 범위 · 실행 계층 위치 · 크로스미팅 메모리의 정확한 정체**를 더한다.
- **2026-07-25 [`../global-notetakers.md`](../global-notetakers.md)와의 관계**: 대체한다. 해당 문서는 4개 제품만 다뤘고, 전제한 축("봇 유무 + 한국어 약점")이 이미 무효 판정을 받았다.
- **표기 규칙** (refresh 문서와 동일):
  - **【사실】** = 출처 URL로 확인. 출처 없는 문장에는 쓰지 않는다.
  - **【해석】** = 우리 판단. 근거는 인접 【사실】.
  - **미확인 (unverified)** = 조사했으나 1차 근거를 못 찾은 것. **추측으로 채우지 않았다.**
  - `[1차]` 제품사 공식 (요금 페이지 · 공식 문서 · 헬프센터) · `[2차]` 언론 · 리뷰
- **조사 한계**:
  - **세션 WebSearch 예산 200회가 시작 시점에 이미 전량 소진**되어 있었다. 전량 WebFetch(공식 URL 직접 지정)로 수행했다. 따라서 "검색으로만 발견되는 제품·기사"는 이 문서에 없다.
  - JS 렌더링 또는 봇 차단(403/404)으로 본문 추출에 실패한 페이지: `spinach.ai/pricing`, `supernormal.com/pricing`(유료 티어 금액), `tldv.io/pricing`(모든 경로), `grain.com/pricing`(Business), `help.otter.ai`(전 경로 403), `guide.fireflies.ai`(전 경로 404), `support.read.ai`(403), `help.fathom.video` 개별 아티클. 해당 항목은 **미확인**으로 남겼거나 refresh 문서의 기확인 【사실】을 인용했다.
  - **한국어 전사 품질의 독립 벤치마크는 어떤 제품에 대해서도 찾지 못했다.** 이 문서의 한국어 품질 서술은 전부 "지원 목록에 있는가 / 벤더 자칭"까지이며, 실사용 정확도 평가는 §12 미확인 항목에 남겼다.

---

## 1. Otter.ai

### 개요

| 항목 | 내용 |
|---|---|
| 회사 | Otter.ai (미국, 2016 창업, CEO Sam Liang) |
| 투자유치 | 총액·최근 라운드·밸류 **미확인** (공식 발표 페이지 확인 실패) |
| 사용자 수 | 【사실】 **35M+ 사용자, 10억 건 이상 회의 전사** — CEO Sam Liang 명의 포스트 `[1차: otter.ai/blog]` |
| ARR | 【사실】 $100M ARR 돌파 (2025년 말) `[1차: otter.ai/blog 인용 — refresh 문서 기확인]` |

### 포지셔닝

"회의 전사에서 시작해 **세일즈 자율 에이전트**까지 가는 AI Meeting Agent 플랫폼" — 노트 제품이 아니라 워크플로 제품으로 스스로를 재정의했다.

### 기능 상세

| 축 | 상태 |
|---|---|
| 캡처 | 봇 참가 기본 + 【사실】 **Otter for Desktop**(2026-04)으로 봇 없는 로컬 캡처 추가 `[1차 — refresh 문서 기확인]` |
| 대면 회의 | 데스크톱/모바일 앱 인앱 녹음으로 가능 (Business에서 "unlimited in-app recordings") `[1차: otter.ai/pricing]` |
| 화자분리 | 있음 (Otter의 기본 기능) |
| Action Item | 있음. AI Meeting Workflows가 전 유료 티어에 포함 `[1차: otter.ai/pricing]` |
| 외부 쓰기 | 【사실】 **AI Chat Connector** 계열로 확장 중 — Notion 워크스페이스 연결, **Jira 티켓 자동 생성**("Ship the Ticket, Not Just the Meeting Notes"), Glean 검색 연동 `[1차: otter.ai/blog 포스트 목록]` |
| **승인 게이트** | ❌ **없음.** 【사실】 refresh 문서 기확인 — "the moment a call ends" 즉시 push를 마케팅 문구로 사용 `[1차]` |
| 크로스미팅 | ✅ Otter AI Chat (Free는 20 queries/user/mo). 【사실】 **Otter MCP server**를 basic 이상에 제공 `[1차: otter.ai/pricing]` |
| 에이전트 | 【사실】 **SDR Agent**(리드 검증 · 개인화 라이브 데모 진행 · 미팅 자동 예약), **Live Assist**(통화 중 실시간 코칭) `[1차: otter.ai/pricing, otter.ai/blog]` |

### 가격 `[1차: otter.ai/pricing, 2026-08-01 확인]`

| 플랜 | 월납 | 연납(월환산) | 범위 |
|---|---|---|---|
| **Basic (Free)** | $0 | $0 | **월 300분 전사 · 평생 파일 임포트 3회 · 최근 대화 25건만 보존 · AI Chat 월 20쿼리** |
| Pro | $16.99/user | **$8.33/user** | 월 1,200분 녹음 · 월 임포트 10회 · 회의당 최대 90분 |
| Business | $30/user | **$19.99/user** | 무제한 회의·인앱 녹음·임포트 · 회의당 최대 4시간 · 동시 3회의 |
| Enterprise | 비공개 | 비공개 | 무제한 커스텀 워크플로 · SSO/SCIM |

### 한국어

【사실】 **전사 ❌ · 요약 ❌.** 공식 요금 페이지가 명시하는 전사 언어는 **English, Spanish, French, German, Japanese, Chinese 6종뿐** `[1차: otter.ai/pricing]`. refresh 문서의 help.otter.ai 6종 확인과 일치한다. **한국어는 어느 계층에서도 지원되지 않는다.**

### 강점 / 약점

- **강점**: 압도적 인지도(35M 사용자)와 유통. 무료 티어가 존재. 에이전트 서사가 가장 앞서 있고 $100M ARR로 지불 의사를 증명. Free 티어에도 MCP를 열어둔 개방성.
- **약점**: **한국어 전무** — 한국 시장에서 구조적으로 경쟁 불가. Free tier가 300분/25건 보존으로 실사용에 빠듯. Pro의 90분 회의 제한이 실무 회의에 자주 걸린다. 봇 기반 이미지가 여전히 강하다.

### 우리와의 관계

- **위협도 ⚠️ 2/5** — 한국어 미지원이 방어선. 단 한국 스타트업의 영어 회의·글로벌 팀에서는 실제로 쓰인다.
- **배울 점 (핵심)**: 【사실】 Otter 자사 블로그 `otter.ai/blog/best-decision-tracking-software`(2026-07-08)가 **결정 추적을 독립 카테고리로 다뤘고, 자사 제품으로는 못 한다고 인정**했다. 이 문서를 재확인한 결과:
  > "Otter produces narrative meeting output, so teams needing formal governance records **with enforced rationale and rejected-alternatives fields** may need to pair it with a structured template."

  그리고 이 글이 대안으로 제시한 7개 도구는 **자동 캡처군 2개(Otter · Fellow) + 수동 입력군 5개(Cloverpop · Loomio · Notion · Confluence · Coda)**다. 즉 시장 리더의 자체 조사 결과가 "결정을 구조로 다루려면 노트테이커를 떠나야 한다"였다. 【해석】 이것은 우리 D1/D2 축의 **수요 존재 + 공급 부재를 동일 문서에서 증명한 1차 자료**다. §11 CQ1의 핵심 근거.
- 【사실】 추가 확인: 같은 글은 **결정의 변경·번복(change tracking, historical revisions)을 아예 논점으로 다루지도 않는다.** 【해석】 카테고리 자체가 아직 "무엇이 결정됐나"에 머물러 있고, "그 결정이 지금도 유효한가"는 시장 담론에 진입하지 않았다.

**출처**: https://otter.ai/pricing · https://otter.ai/blog · https://otter.ai/blog/best-decision-tracking-software

---

## 2. Fireflies.ai

### 개요

| 항목 | 내용 |
|---|---|
| 회사 | Fireflies.ai (미국) |
| 투자유치 | **미확인** |
| 사용자 수 | **미확인** |

### 포지셔닝

"100+ 언어 · 200+ 연동 · 크레딧 기반 AI 앱 마켓플레이스를 갖춘 **가장 넓은 커버리지의 노트테이커**"

### 기능 상세

| 축 | 상태 |
|---|---|
| 캡처 | 봇 참가 (Zoom / Google Meet / Teams) |
| 대면 회의 | 미확인 (요금 페이지·홈에서 명시 확인 실패) |
| 화자분리 | 있음 |
| Action Item | 있음. Super Summaries Apps가 action items를 자동 추출 `[1차: fireflies.ai/blog/fireflies-ai-apps]` |
| 외부 쓰기 | Jira · Asana 태스크 자동 생성 (refresh 문서 기확인 `[1차]`) |
| **승인 게이트** | ❌ **없음.** 【사실】 AI Apps는 **회의 종료 시 자동 실행**된다 — "Every time a meeting ends, you'll find automatically generated Soundbites…". 관리자가 "전체 회의 / 특정 제목 회의"로 범위만 정할 뿐, **일반 사용자는 개입 없이 산출물을 받는다** `[1차: fireflies.ai/blog/fireflies-ai-apps]` |
| 크로스미팅 | ✅ **AskFred** — 회의 횡단 검색. refresh 문서 기확인: 타임스탬프 + jump-to-moment `[1차]` |

### AI Apps (요청 항목)

【사실】 4종 구조 `[1차: fireflies.ai/blog/fireflies-ai-apps]`:

1. **Super Summaries Apps** — action items · keywords · notes · outline · overview 자동 생성
2. **Custom Notes Apps** — 사용자가 프롬프트를 직접 써서 커스텀 요약 정의
3. **AskFred Apps** — 회의 내용에 대한 자동 질의 실행
4. **Magic Soundbites** — 핵심 발화 구간 오디오 클립 자동 추출

【사실】 **과금 구조**: 기본 모델은 유료 플랜에서 무료, **고급 모델은 AI credits 소모**. 크레딧은 티어별 20/20/30/50이다 `[1차: fireflies.ai/pricing]`.

【해석】 Fireflies는 "AI 기능 = 크레딧"이라는 **소비 기반 과금**을 노트테이커 중 가장 명확하게 도입했다. 무제한 전사를 무료로 풀고 AI 소비에 과금하는 구조 — 전사가 상품화(commoditized)됐다는 시장 인식의 가격 표현이다.

### 가격 `[1차: fireflies.ai/pricing, 2026-08-01 확인]`

| 플랜 | 연납(월환산) | 월납 | 범위 |
|---|---|---|---|
| **Free** | $0 | $0 | **전사·AI 요약 무제한 · 저장 400분/팀 · AI 크레딧 20 · 100+ 언어 · Zoom/Meet/Teams** |
| Pro | **$10/seat** | $18 | 저장 8,000분/seat · 크레딧 20 · 비디오 녹화 · 다운로드 · Personal Assistant · AI Skills · Voice Agents |
| Business | **$19/seat** | $29 | 저장 무제한 · 크레딧 30 · **Multi-language Mode** · conversation intelligence · 팀 분석 |
| Enterprise | **$39/seat** (연납 전용) | — | 크레딧 50 · rules engine · SSO+SCIM · audit log · HIPAA · private storage · 커스텀 보존 |

### 한국어

【사실】 **전사 ✅** — ko / ko-KR 공식 지원 (refresh 문서 기확인 `[1차]`). 요금 페이지도 전 티어에 "100+ languages" 명시 `[1차: fireflies.ai/pricing]`.
【사실】 **요약** — 100+ 언어 커버리지 안에 포함되나, **한국어 요약 품질에 대한 1차 근거는 없다.** 벤더 자칭 90%+ 정확도만 있고 독립 검증은 미확인.

### 강점 / 약점

- **강점**: **무료 티어가 이 카테고리에서 가장 관대한 축** — 전사·AI 요약 자체가 무제한이고 저장 용량으로만 제한. 언어·연동 커버리지 최대. 한국어를 공식 지원하는 몇 안 되는 글로벌 제품.
- **약점**: 봇 전용 캡처(대면 미확인). AI 크레딧이 20개면 실사용 며칠분이라 사실상 유료 유도 장치. 한국어 요약 품질이 검증되지 않았다. 승인 게이트 부재로 잘못된 액션아이템이 Jira에 그대로 들어간다.

### 우리와의 관계

- **위협도 ⚠️⚠️ 3/5** — 한국어를 공식 지원하고 무료 범위가 넓다. 가격 민감한 한국 소규모 팀이 "일단 무료로" 쓰기 좋은 구조.
- **배울 점**: ① "전사 무제한 무료 + AI 소비 과금"은 우리가 검토할 가치가 있는 가격 구조다. 전사를 붙잡아 두는 순간 스위칭 코스트가 생기고, 가치가 생기는 지점(요약·결정 추출)에서만 과금한다. ② 반대로 **AI Apps의 자동 실행은 우리가 명시적으로 반대해야 할 설계**다 — "회의가 끝나면 알아서 티켓이 생긴다"는 편의가 아니라 신뢰 부채다.

**출처**: https://fireflies.ai/pricing · https://fireflies.ai/blog/fireflies-ai-apps

---

## 3. Granola — 가장 깊게 봐야 할 대상

### 개요

| 항목 | 내용 |
|---|---|
| 회사 | Granola (미국·영국) |
| **최근 라운드** | 【사실】 **Series C $125M, 밸류 $1.5B** (2026-03-25). Index Ventures(Danny Rimer) · Kleiner Perkins(Mamoon Hamid) 공동 리드. Lightspeed · Spark Capital · NFDG 팔로온 `[2차: TechCrunch]` |
| **총 투자유치** | 【사실】 **$192M** `[2차: TechCrunch]` |
| 밸류 성장 | 【사실】 $250M (Series B $43M, 2025-05) → **$1.5B** (2026-03) = **10개월에 6배** `[2차: TechCrunch]` |
| 사용자 수 | 【사실】 **비공개.** 대신 고객사 공개: Vanta, Gusto, Thumbtack, Asana, Cursor, Lovable, Decagon, Mistral AI `[2차: TechCrunch]` / PostHog, Figma, Brex, Linear `[1차: granola.ai]` |
| ARR | **미확인** |

### 포지셔닝

【사실】 공식 한 줄: **"The AI notepad for back-to-back meetings"** `[1차: granola.ai]`
【사실】 Series C 라운드 서사: **"put your company's context to work"** — 노트테이커에서 **엔터프라이즈 AI 컨텍스트 계층**으로 리포지셔닝 `[1차: granola.ai/blog 포스트 제목, 2차: TechCrunch]`

### 기능 상세

| 축 | 상태 |
|---|---|
| 캡처 | 【사실】 **봇 없는 로컬 캡처** — 컴퓨터 오디오 사용, "doesn't invite a bot" `[1차: granola.ai]` |
| 대면 회의 | 【사실】 ✅ **스마트폰으로 대면 회의 캡처** + Apple Watch 연동 `[1차: granola.ai]` |
| 플랫폼 | macOS · Windows · iOS · Android · Apple Watch `[1차: granola.ai]` |
| 화자분리 | 미확인 (공식 문서에서 명시 확인 실패) |
| Action Item | 있음 — "structured notes, action items, and follow-ups" `[1차: granola.ai]` |
| 원문 근거 | ✅ source-linked citations (refresh 문서 기확인 `[1차]`) |
| **외부 쓰기** | 【사실】 **2계층 구조** `[1차: docs.granola.ai/.../integrations-with-granola]` |
| **승인 게이트** | ❌ **없음** (아래 상술) |
| 크로스미팅 | ✅ **Granola Chat** — 폴더/Space 전체를 대상으로 AI 분석. Free 티어에도 "AI chat within and **across meetings**" 포함 `[1차: granola.ai/pricing]` |
| 회의 전 브리프 | 【사실】 캘린더 동기화로 **회의 전 이전 논의 컨텍스트 + 관련 이해관계자 브리프 제공** `[1차: granola.ai]` |

#### 외부 쓰기의 정확한 구조 `[1차: docs.granola.ai]`

| 유형 | 대상 | 개입 |
|---|---|---|
| **자동 쓰기** | Slack(채널에 노트 링크 자동 게시) · Notion(개인 DB 자동 동기화) · Attio / HubSpot / Affinity(연락처·딜 레코드 자동 매칭) | ❌ 없음. 폴더에 노트가 들어가면 **auto-post** |
| **사용자 개시** | Zapier(사용자가 워크플로 구성) · MCP(사용자가 질의) · Granola API(개발자 구축, Business/Enterprise 전용) | 사용자가 명시적으로 설정·호출 |

【사실】 **Granola MCP는 read-only다** — "Users can query and retrieve information but **cannot modify notes** through the MCP interface." OAuth 2.0 브라우저 인증, API key/서비스 계정 방식 없음 `[1차: docs.granola.ai/help-center/sharing/integrations/mcp]`.

【해석】 Granola는 **이슈 트래커에 네이티브로 쓰지 않는다.** Jira/Linear/Asana 쓰기가 필요하면 Zapier를 거쳐야 한다. 이것은 승인 게이트가 아니라 **실행 계층 자체를 아직 안 만든 것**이다. 즉 Granola는 "쓰기 문제"를 아직 풀지 않았고, 우리가 D4로 삼은 영역에 아직 들어오지 않았다. 단 API + MCP + Business 티어를 깐 것은 그 방향으로 가는 인프라 정비로 읽힌다.

### Spaces / Folders (요청 항목) `[1차: docs.granola.ai/help-center/sharing/folders/spaces-and-folders]`

【사실】 구조:

- **기본 Space 2종**: `My notes`(비공개 — 내 노트 + 내가 공유한 폴더만) / `[워크스페이스 이름]`(팀 전체가 폴더를 볼 수 있는 공간)
- 워크스페이스 관리자가 **커스텀 Space**를 추가로 만들어 부서·지역·프로젝트팀 단위 권한 분리 가능 (전체 공개 없이)
- **폴더**: 드래그앤드롭 또는 "Add to folder". **1단계 중첩(subfolder)까지**. **한 노트가 여러 폴더에 동시 소속 가능**
- **반복 회의 자동 편입** — recurring meeting 노트를 폴더에 auto-add 설정하면 이후 인스턴스가 자동으로 들어간다
- **권한 3경로**: Space 멤버십(기본 가시성) · 이메일 직접 추가 · 링크 공유(초대받은 사람만 / 워크스페이스 전체 / 링크 아는 누구나)
- 폴더 owner는 권한·멤버 전권. 멤버는 노트·멤버 추가는 가능하나 **타인 노트 삭제·설정 변경 불가**
- **User Groups** — 팀 단위로 Space/폴더를 한 번에 공유하고 멤버십 변동에 동기화 `[1차: docs.granola.ai/help-center/sharing/user-groups]`
- 【사실】 **Granola Chat이 폴더/Space 전체를 대상으로 동작** — "uncover insights, write memos, and spot themes"
- 【사실】 **auto-post 통합이 폴더 단위로 걸린다** — 폴더에 추가된 노트가 Slack · HubSpot · Attio · Zapier로 자동 전파

【해석】 Spaces는 "공유 폴더"가 아니라 **컨텍스트 경계 + 권한 경계 + 자동화 트리거를 하나로 묶은 단위**다. 폴더에 노트를 넣는 행위가 곧 (a) 팀 가시성 부여 (b) AI 질의 범위 확장 (c) 외부 도구 전파를 동시에 일으킨다. 이것이 Granola가 "개인 노트패드 → 팀 컨텍스트"로 넘어가는 제품적 이음매다. **우리 "프로젝트" 개념과 직접 경쟁하는 구조다.**

### 가격 `[1차: granola.ai/pricing, 2026-08-01 확인]`

| 플랜 | 가격 | 범위 |
|---|---|---|
| **Basic (Free)** | **$0/user/mo** | AI 회의 노트 · **회의 히스토리 제한(limited)** · **회의 내부 및 회의 간 AI 채팅** · 공유 폴더 · 커스텀 노트 템플릿 · 다국어 · 모델 학습 opt-out |
| Business | **$14/user/mo** | 노트·히스토리 무제한 · 고급 AI thinking 모델 · 고급 연동(Attio·Notion·Slack·HubSpot·Affinity·Zapier) · 중앙 과금/사용자 관리 · **MCP** · **API** |
| Enterprise | **$35/user/mo** | SSO · 조직 단위 자동 삭제 기간 · 공유/API 관리자 통제 · 팀 전체 학습 opt-out · 조직 전체 Granola 사용 알림 · 우선 지원 |

【사실】 **Free 티어의 제한은 "히스토리"이지 "회의 수"나 "분"이 아니다** — 회의 수 제한을 명시하지 않는다. 【해석】 이것이 결정적이다. Otter(300분/25건), Read AI(월 5회), Fellow(평생 5개), Bluedot(평생 5회)는 전부 **사용량**을 막지만, Granola는 **과거만** 막는다. 오늘 쓰는 데는 제약이 없고, **축적이 쌓일수록만 아파진다** — 정확히 자사 핵심 가치(축적된 컨텍스트)에 과금 지점을 맞췄다.

### 한국어

【사실】 `[1차: docs.granola.ai/help-center/customising-granola/multi-language]`:

| 플랫폼 | 지원 언어 | 한국어 |
|---|---|---|
| **데스크톱** (macOS/Windows) | English, French, German, Spanish, Italian, Portuguese, Dutch, Japanese, Russian, Hindi — **10종** | ❌ **미지원** |
| **모바일** (iOS/Android) | 위 10종 + Mandarin, Finnish, **Korean**, Polish, Turkish, Ukrainian, Vietnamese | ✅ 지원 |

【사실】 추가 제약:
- **요약 언어**: 데스크톱은 English 또는 Auto(다수 언어 감지) 선택. 모바일은 감지된 다수 언어로 자동 생성, **수동 선택 불가**.
- **다국어 처리 차이**: 데스크톱은 회의 도중 언어 전환 가능. 모바일은 전사본을 분석해 **단일 언어로 고정**.
- **앱 UI는 전 플랫폼 영어 전용.**

【해석】 Granola의 한국어는 **"모바일에서만, 요약 언어 선택권 없이, 영어 UI로"** 쓸 수 있다는 뜻이다. 한국 팀의 실무 주력이 데스크톱 화상회의라는 점을 감안하면 **사실상 한국 시장 미진입 상태**다. 이것이 우리에게 남은 시간 창이다.

### 강점 / 약점

- **강점**: 봇 없는 캡처 + **하이브리드 노트**(사용자가 직접 친 메모를 AI가 보강). 크로스미팅 채팅을 **무료 티어에 넣었다**. 가격이 카테고리 최저($14 Business). 개발자·AI 네이티브 팀에서의 브랜드 파워(Figma·Linear·Vercel·Cursor·Mistral). Spaces로 팀 컨텍스트 경계를 제품화.
- **약점**: **한국어 데스크톱 미지원**. 앱 UI 영어 전용. **이슈 트래커 네이티브 쓰기 없음** — 실행 계층 미구축. MCP read-only. 화자분리 명시 없음. Free 티어의 "limited history" 정확 기간이 요금 페이지에 없다(미확인).

### 우리와의 관계

- **위협도 🔴 4/5** — **비전이 가장 유사하다.** "회의는 입구, 남는 것은 컨텍스트"라는 서사가 동일하고, 자본력($192M)·브랜드·가격이 전부 우위다. 유일한 방어선이 한국어와 실행 계층.
- **배울 점**: §11 CQ4에서 별도 정리.

**출처**: https://www.granola.ai/pricing · https://www.granola.ai/ · https://docs.granola.ai/help-center/customising-granola/multi-language · https://docs.granola.ai/help-center/sharing/folders/spaces-and-folders · https://docs.granola.ai/help-center/sharing/integrations/integrations-with-granola · https://docs.granola.ai/help-center/sharing/integrations/mcp · https://techcrunch.com/2026/03/25/granola-raises-125m-hits-1-5b-valuation-as-it-expands-from-meeting-notetaker-to-enterprise-ai-app/

---

## 4. Fathom

### 개요

| 항목 | 내용 |
|---|---|
| 회사 | Fathom (미국). 도메인이 `fathom.video` → **`fathom.ai`로 301 이전** (확인일 2026-08-01) |
| 투자유치 | **미확인** |
| 사용자 수 | **미확인** |

### 포지셔닝

"**무료 티어가 사실상 완전한 제품**인 노트테이커" — 무료로 무제한 녹음·전사·요약을 주고, 유료는 액션아이템·CRM·팀 기능으로 나눈다.

### 기능 상세

| 축 | 상태 |
|---|---|
| 캡처 | 【사실】 ✅ **봇 / 봇 없음을 사용자가 선택** — "choice of bot-free or bot capture"가 **Free 티어부터** `[1차: fathom.ai/pricing]` |
| 대면 회의 | 미확인 (요금 페이지에 명시 없음) |
| 화자분리 | 미확인 |
| Action Item | 【사실】 **AI action items는 Premium($16~20) 이상 유료 기능** `[1차: fathom.ai/pricing]` |
| 외부 쓰기 | 【사실】 **CRM field sync는 Business($25~34) 이상** `[1차: fathom.ai/pricing]` |
| **승인 게이트** | **미확인** |
| 크로스미팅 | 【사실】 **global search across calls는 Team($15~19) 이상**. Free/Premium은 개별 회의 검색만 `[1차: fathom.ai/pricing]` |

### 가격 `[1차: fathom.ai/pricing, 2026-08-01 확인]`

**개인**

| 플랜 | 월납 | 연납(월환산) | 범위 |
|---|---|---|---|
| **Free** | $0 | $0 | **무제한 녹음·전사 · 봇/무봇 선택 · 즉시 AI 요약 · clips · playlists · search** |
| Premium | $20 | **$16** (20% 절감) | + 고급 요약 · **AI action items** · 대화형 회의 어시스턴트 · 커스텀 봇 |

**팀 (최소 2인)**

| 플랜 | 월납 | 연납(월환산) | 범위 |
|---|---|---|---|
| Team | $19/user | **$15/user** (21%) | Premium 전부 + **전 통화 글로벌 검색** · 팀 playlist · 코멘트/폴더/키워드 알림 |
| Business | $34/user | **$25/user** (26%) | + CRM field sync · Deal View · 코칭 지표 · AI scorecards · 커스텀 요약 |
| Enterprise | 비공개 | 비공개 | + Launch Assist 온보딩 · 조직 보안 통제 · SSO/SCIM · 커스텀 보존 · 전담 CSM |

【사실】 부가 프로그램: **비영리 Team 10석 무료**, 적격 포트폴리오 스타트업 **최대 2년 무료**, Gong 이탈 고객에게 **Business 플랜 무료 + 데이터 마이그레이션**, 전 플랜 **90일 보증** `[1차: fathom.ai/pricing]`.

### 무료 티어의 관대함 (요청 항목)

【사실】 Fathom Free는 **녹음·전사·AI 요약이 전부 무제한**이고, **봇 없는 캡처까지 무료에 포함**된다. 이 카테고리에서 사용량 제한 없는 무료 티어는 Fathom과 Fireflies(저장 400분 제한은 있음) 둘뿐이다.

【해석】 Fathom의 전략은 명확하다 — **"기록"은 무료로 완전히 내주고, "행동"(action items)과 "축적"(global search)에 과금**한다. 액션아이템을 Premium에, 크로스미팅 검색을 Team에 배치한 것은 **가치 사다리를 우리와 동일하게 인식**하고 있다는 뜻이다. Gong 이탈 고객 무료 제공 같은 공격적 전환 마케팅도 특징.

### 한국어

【사실】 **전사 ✅ / 요약 ⚠️** — 한국어 전사는 되나, **요약 번역 6개 언어 목록에서 한국어가 제외**돼 있다 (refresh 문서 기확인 `[1차]`). 즉 한국어 회의를 전사할 수는 있으나 **한국어 요약을 정식 제품 기능으로 보장하지 않는다.**

### 강점 / 약점

- **강점**: 카테고리에서 가장 관대한 무료 티어. 봇/무봇 선택을 무료에 개방. 가격 대비 기능 밀도가 높다(Team $15에 글로벌 검색). 세일즈 기능(Deal View, AI scorecards)이 Gong 대체재로 작동.
- **약점**: 한국어 요약 미보장. 액션아이템이 유료 — 무료 사용자는 "요약만" 받는다. 대면 회의·화자분리·승인 게이트 전부 공식 문서 미확인. 결정 추적 없음.

### 우리와의 관계

- **위협도 ⚠️⚠️ 3/5** — 무료 티어의 관대함이 한국 소규모 팀에도 직접 위협. 다만 한국어 요약 미보장이 실사용 벽.
- **배울 점**: **"기록은 무료, 행동과 축적은 유료"라는 가격 축 분리**가 우리 정체성("녹음은 입구, 남는 것은 프로젝트 기억")과 정확히 같은 논리다. Fathom은 이미 이 논리로 가격표를 짰다. 우리가 무료 범위를 정할 때 참조할 가장 직접적인 선례.

**출처**: https://fathom.ai/pricing

---

## 5. Read AI

### 개요

| 항목 | 내용 |
|---|---|
| 회사 | Read AI (미국, 시애틀) |
| 투자유치 | **미확인** |
| 사용자 수 | **미확인** |

### 포지셔닝

"회의만이 아니라 **이메일·메신저까지 포함한 조직 전체 커뮤니케이션 인텔리전스**" — 노트테이커 중 캡처 표면이 가장 넓다.

### 기능 상세

| 축 | 상태 |
|---|---|
| 캡처 | 봇 참가 (Zoom · Google Meet · Teams) + **Gmail · Outlook · Slack 연동** `[1차: read.ai]` |
| 플랫폼 | 【사실】 iOS · Android · Windows · macOS · Chrome Extension — **노트테이커 중 최다** `[1차: read.ai]` |
| 대면 회의 | 미확인 |
| 화자분리 | 있음 (Speaker Coach 기능이 발화자별 분석을 전제) |
| Action Item | 있음 — "auto-generated recaps, action items, and highlights" `[1차: read.ai]` |
| 외부 쓰기 | HubSpot · Salesforce · Notion · Asana · **Jira** · Confluence · Google Docs · OneNote. Pro 이상 premium integrations + webhooks `[1차: read.ai, read.ai/pricing]` |
| **승인 게이트** | **미확인** |
| 크로스미팅 | ✅ (아래 상술) |
| AI 연동 | 【사실】 **Claude MCP Server · ChatGPT · API** `[1차: read.ai]` |

### Search / Copilot (요청 항목) `[1차: read.ai]`

【사실】 3개 기능이 별도로 존재한다:

1. **Ask Read (Search)** — "find insights across meetings, **emails, and chats** in seconds", **"immediate context with citations to where information was discussed"**
2. **Digital Twin (Ada)** — AI 이그제큐티브 어시스턴트. "handling tasks, managing your workflow"
3. **Speaker Coach** — 실시간 회의 분석·코칭

【사실】 **unlimited enterprise search가 무료 티어에도 포함**된다 `[1차: read.ai/pricing]`. 회의 수는 월 5회로 막지만 검색은 안 막는다.

【해석】 Read AI의 크로스미팅은 **"회의 + 이메일 + 채팅"을 하나의 검색 인덱스로 묶는다**는 점에서 다른 노트테이커보다 범위가 넓다. 다만 이것은 **검색(retrieval)**이지 **결정 객체의 추적**이 아니다 — 인용 링크는 제공하지만 "이 결정이 이후에 바뀌었는가"를 표현하는 구조는 공개 자료에 없다.

### 가격 `[1차: read.ai/pricing, 2026-08-01 확인]`

| 플랜 | 연납(월환산) | 월납 | 범위 |
|---|---|---|---|
| **Free** | $0 | $0 | **월 5회 회의** · **무제한 엔터프라이즈 검색** · 요약 · 미팅 코치 · 기본 연동 · topic readouts · **20+ 언어** · 전 플랫폼 앱 |
| Pro | **$15** | $19.75 | 무제한 전사·리포트·저장 · 우선 처리 · 파일 업로드 100 크레딧/월 · **premium 연동**(Notion·Salesforce·HubSpot·Jira·Confluence·Zapier·webhook) · workspace |
| Enterprise | **$22.50** | $29.75 | + 오디오/비디오 재생 · 비디오 하이라이트 · 200 크레딧 · 우선 지원 |
| Enterprise+ | **$29.75** | $39.75 | **최소 5석** · HIPAA · SAML/SCIM · 도메인 캡처 · 커스텀 보존 · 300 크레딧 |

연납 시 전 티어 25% 할인 `[1차]`.

### 한국어

【사실】 **전사 ✅ · 요약 ✅ · 액션아이템 ✅** — 2025-02-17 추가 (refresh 문서 기확인 `[1차]`). 요금 페이지도 무료 티어부터 "20+ languages" 명시 `[1차: read.ai/pricing]`.

【해석】 **Read AI는 한국어를 전사·요약·액션아이템 3계층 모두에서 지원한다고 1차 확인된 유일한 봇형 글로벌 노트테이커다.** 2026-07-25 기존 문서가 Read AI를 "무단 봇 평판 이슈"로 축소한 것은 오판이었다. §11 CQ3의 핵심.

### 강점 / 약점

- **강점**: **한국어 3계층 지원.** 멀티플랫폼 최다(모바일 포함). 검색 범위가 회의 밖(이메일·채팅)까지. 무료 티어에 무제한 검색 포함. 인용 링크 제공.
- **약점**: 무료 회의 월 5회는 실사용에 부족. 【사실】 refresh 문서 및 2026-07-25 문서가 지적한 **무단 봇 참여 평판 이슈** — 캘린더 연동으로 초대 없이 봇이 들어오는 UX가 반복 비판받았다 `[2차]`. 결정 추적 없음. 승인 게이트 미확인.

### 우리와의 관계

- **위협도 🔴 4/5** — **한국어를 3계층 지원하면서 가격도 $15부터**다. 우리가 "글로벌은 한국어가 약하다"에 기대는 순간 이 제품이 반례가 된다. 다만 한국어 **품질**은 미검증(§12).
- **배울 점**: "회의를 넘어 이메일·채팅까지 인덱싱"은 프로젝트 기억의 자연스러운 확장 방향이다. 우리가 회의만 다루면 Read AI에게 "맥락이 반쪽"이라는 공격을 받는다. **다만 우리는 반대 방향을 택해야 한다 — 넓게 얕게가 아니라, 좁게(결정) 깊게(변경 이력).**

**출처**: https://www.read.ai/pricing · https://www.read.ai/

---

## 6. Circleback

### 개요

| 항목 | 내용 |
|---|---|
| 회사 | Circleback (미국, **Y Combinator** 배출) `[1차: circleback.ai]` |
| 투자유치 | **미확인** |
| 고객사 | 【사실】 TikTok · Cisco · Harvard `[1차: circleback.ai]` |

### 포지셔닝

"**노트 정확도 + automations**로 회의를 곧바로 다른 앱의 상태 변경으로 바꾸는 제품" — 이 카테고리에서 실행 계층에 가장 깊이 들어간 제품이다.

### 기능 상세

| 축 | 상태 |
|---|---|
| 캡처 | 【사실】 봇 기반 + **봇 없는 대안 제공** `[1차: circleback.ai]` |
| 대면 회의 | 【사실】 ✅ **in-person meeting recording** — Individual 플랜부터 포함 `[1차: circleback.ai/pricing]`. 헬프센터 Recording 컬렉션이 "Record online and **in-person** meetings" 13개 문서 `[1차: support.circleback.ai]` |
| 화자분리 | 【사실】 ✅ "transcription with speaker recognition" `[1차: circleback.ai/pricing]` |
| **Action Item** | 【사실】 ✅ **auto-assigned action items** — 담당자 자동 배정 `[1차: circleback.ai/pricing]` |
| 외부 쓰기 | 【사실】 Asana · **Linear** · Monday · HubSpot · Salesforce · Attio · Notion · Slack · Zapier · Make · webhook · **CLI** `[1차: circleback.ai]` |
| **승인 게이트** | ❌ **없음** (아래 상술) |
| 크로스미팅 | 【사실】 ✅ Assistant — "ask questions and get answers drawn from **every conversation you've had**". 헬프센터 Assistant 컬렉션 11개 문서: "Get answers using the context of **all conversations**" `[1차: circleback.ai, support.circleback.ai]` |
| MCP/CLI | 【사실】 전용 헬프 컬렉션 존재 — "Connect Circleback to your favorite AI tools" (2개 문서) `[1차: support.circleback.ai]` |

### Action Item 자동화 품질 (요청 항목)

【사실】 확인된 것:
- 액션아이템이 **자동 추출 + 자동 담당자 배정**된다 `[1차]`
- **automations**가 회의 후 자동으로 다른 앱을 갱신한다 — 헬프센터 컬렉션 설명이 "**Automatically** perform actions after meetings and update other apps" (18개 문서) `[1차: support.circleback.ai]`
- 커스텀 AI insights를 정의할 수 있다 `[1차]`

【사실】 **승인 게이트 부재**: refresh 문서가 automations 헬프 문서 18건 전수를 확인해 **approval / review 언급이 없음**을 기록했다 `[1차]`. 이번 조사에서 헬프센터 구조를 재확인한 결과 Automations 컬렉션이 여전히 18개 문서이고, 컬렉션 설명 자체가 "Automatically perform actions"로 자동 실행을 전제한다.

【해석】 Circleback은 **실행 계층 스펙트럼에서 가장 자율적인 쪽 끝**에 있다. 액션아이템의 "품질"에 대한 벤더 주장은 정확도 중심(기술 용어·억양 처리)이고, **틀렸을 때의 복구 경로에 대한 설계는 공개 자료에 없다.** 담당자를 자동으로 배정해 Linear 이슈를 자동 생성하는데 승인이 없다는 것은, 오배정이 곧바로 팀의 작업 큐를 오염시킨다는 뜻이다. **이것이 우리 D4(승인 기반 실행)가 겨냥하는 정확한 실패 모드다.**

### 가격 `[1차: circleback.ai/pricing, 2026-08-01 확인]`

| 플랜 | 가격 | 범위 |
|---|---|---|
| **Individual** | **$20.83/user/mo** (무료 체험 시작) | 무제한 회의 AI 노트 · 자동 배정 액션아이템 · 화자인식 전사 · **automations** · 비디오/오디오 재생 · 전체 대화 검색 · **대면 회의 녹음** · 과거 녹음 임포트 · **1,000+ 앱 연동** · 자동 노트 공유 · **100+ 언어** · 커스텀 AI insights |
| **Team** | **$25/user/mo** | + 팀 회의 공유 · 공유 회의 AI 검색 · 커스텀 보존 · **Slack huddles** · 인라인 코멘트 · 팀 설정 강제 · automation 공유 · 중앙 과금 · 사용 대시보드 · 접근 관리 |
| Enterprise | 비공개 | + 우선 지원 · 온보딩/automation 지원 · 고급 보안 |

【사실】 **무료 영구 티어(free forever)가 없다** — "Free to start"(체험)만 제공 `[1차]`. refresh 문서 기록의 월납 $25/$30과 대조하면, 위 금액은 연납 기준으로 보인다.

### 한국어

【사실】 **100+ 언어 지원**, 산출물은 **133개 언어** (refresh 문서 기확인 `[1차]`). 요금 페이지도 "100+ language support"를 Individual 티어부터 명시 `[1차]`. **한국어 품질에 대한 1차 근거는 없다 — 미확인.**

### 강점 / 약점

- **강점**: 실행 계층이 가장 깊다(Linear·Asana·Monday 네이티브). 대면 회의 + 화자인식 + 크로스미팅 검색을 최저 티어에 다 넣었다. YC + 대형 고객 레퍼런스. MCP/CLI로 개발자 친화.
- **약점**: **무료 티어 없음** — 개인 사용자 유입 경로가 막혀 있다. **최고가 대역**($20.83~25). 승인 게이트 부재. 결정 추적 없음.

### 우리와의 관계

- **위협도 🔴 4/5** — **기능 스펙이 우리 목표와 가장 많이 겹친다.** 대면 + 화자분리 + 액션아이템 자동 배정 + Linear 쓰기 + 크로스미팅 검색을 이미 다 갖췄다. 우리가 남길 수 있는 차이는 **승인 게이트 + 결정 변경 추적 + 한국어**뿐이다.
- **배울 점**: ① Circleback은 **"자동 실행"을 셀링 포인트로 판다.** 우리가 "승인"을 팔려면 **자동 실행이 왜 나쁜지를 고객 언어로 증명**해야 한다 — "편하다"의 반대편에 서는 포지션이므로, 오배정·오티켓의 비용을 데이터로 보여줄 수 있어야 한다. ② 무료 티어를 아예 없앤 고가 포지션도 하나의 선택지다(단 한국 시장에서는 위험).

**출처**: https://circleback.ai/pricing · https://circleback.ai/ · https://support.circleback.ai/

---

## 7. Notion AI (Notion 회의노트)

### 개요

| 항목 | 내용 |
|---|---|
| 회사 | Notion Labs (미국) |
| 포지셔닝 | "워크스페이스 안에서 회의록이 **프로젝트 문서와 같은 곳에** 생긴다" — 별도 노트테이커가 아니라 **번들** |

### 기능 상세 `[1차: notion.com/help/ai-meeting-notes]`

| 축 | 상태 |
|---|---|
| **캡처** | 【사실】 플랫폼별로 다르다 — **데스크톱 앱: 시스템 오디오 + 마이크 동시 캡처(양방향 대화 녹음, 봇 없음)** / **브라우저: 마이크만** / **모바일: 폰 마이크만, 폰에서 재생되는 오디오 캡처 불가** |
| 대면 회의 | 사실상 가능 (데스크톱·모바일 마이크 캡처) |
| **화자분리** | 【사실】 ⚠️ **영어 전용** — "speaker labeling works **in English only**" |
| Action Item | 요약에 포함 (구조화 수준 미확인) |
| 외부 쓰기 | Notion 내부 DB에 기록. 외부 도구 쓰기는 Custom Agents 영역 |
| **승인 게이트** | **미확인** |
| **프로젝트 문맥** | 【사실】 ✅ **Notion Calendar 이벤트에 자동 링크**, 지정 기본 DB에 저장. **"Meetings" 사이드바 탭**이 다가올 일정 + 워크스페이스 전체 회의록을 물리적 저장 위치와 무관하게 통합 표시·필터·검색 |
| 처리 | 【사실】 서브프로세서로 **OpenAI · Anthropic · Fireworks** 등 사용. 로컬 임시 저장 후 삭제 |
| 제한 | 【사실】 **사용자당 1일 10시간**. 요약 생성에 최소 약 1분 분량 필요 |

### 가격 `[1차: notion.com/pricing, 2026-08-01 확인]`

| 플랜 | 가격 | AI 회의노트 |
|---|---|---|
| Free | **₩0** | ❌ **미지원** (Notion AI "제한적 체험"만) |
| Plus | **₩14,000/user/mo** | ❌ **미지원** (제한적 체험만) |
| **Business** | **₩30,000/user/mo** (추천) | ✅ **AI Meeting Notes 정식 포함** + Enterprise Search(Slack·GitHub 등 연결) + Research Mode |
| Enterprise | 비공개 | ✅ |

연납 시 최대 20% 절감. 【사실】 Custom Agents는 **Notion credits** 별도 — 무료 체험 후 **1,000 크레딧당 $10** `[1차]`.

【사실】 ⚠️ **중요 — Notion 요금 페이지는 원화(₩)로 가격을 표시한다.** 이는 refresh 문서 §0-2의 "글로벌 미팅노트 도구 중 KRW를 표시하는 곳이 한 곳도 없다"는 판정에 대한 **반례**다. 단 이 표시가 지역 기반 자동 현지화인지 정식 KRW 결제인지는 **미확인**. 【해석】 어느 쪽이든 **Notion은 한국 사용자에게 원화 가격표를 보여준다** — 가격 심리 측면에서 다른 글로벌 제품과 다른 위치에 있다.

### 한국어

【사실】 **✅ 지원.** AI Meeting Notes 지원 언어 15종에 **Korean 명시**: English, Chinese, Spanish, French, German, Japanese, **Korean**, Portuguese, Russian, Thai, Vietnamese, Danish, Finnish, Norwegian, Dutch, Swedish `[1차: notion.com/help/ai-meeting-notes]`.
【사실】 ⚠️ **단 화자 레이블링은 영어 전용** — 한국어 회의에서는 **누가 말했는지가 표시되지 않는다.**

【해석】 이것은 결정적인 실무 결함이다. 화자 구분 없는 회의록은 "누가 무엇을 약속했는가"를 복원할 수 없고, 액션아이템 담당자 배정의 근거가 사라진다. **한국어 지원 목록에 이름만 올린 상태**에 가깝다.

### 가격 변화 (요청 항목)

【사실】 확인된 현재 구조: **Notion AI가 별도 애드온이 아니라 각 유료 티어에 번들**돼 있고, AI Meeting Notes는 **Business($=₩30,000) 이상**으로 게이팅된다. Free/Plus는 "제한적 체험"뿐 `[1차: notion.com/pricing, notion.com/help/ai-meeting-notes]`.
【사실】 Custom Agents만 크레딧 종량제($10/1,000 credits)로 분리 `[1차]`.
**과거 대비 변화 추이(애드온 → 번들 전환 시점, 이전 가격)는 이번 조사에서 1차 확인 실패 — 미확인.**

### 강점 / 약점

- **강점**: **프로젝트 문맥이 구조적으로 가장 강하다.** 회의록이 태생부터 프로젝트 DB·문서·태스크와 같은 워크스페이스에 있다. 봇 없는 데스크톱 캡처. 한국어 전사 지원. **원화 가격 표시.** Meetings 탭으로 회의를 횡단 표면화.
- **약점**: **한국어 화자분리 불가**(치명). Business 티어 이상 게이팅 = **₩30,000/user/mo**로 진입 장벽이 높다. 1일 10시간 제한. Notion을 이미 쓰지 않는 팀에는 무의미.

### 우리와의 관계

- **위협도 🔴🔴 5/5 (조건부)** — **Notion을 이미 쓰는 한국 팀에게는 최대 위협.** 새 도구 도입 없이 회의록이 프로젝트 문맥에 들어가는 것은 우리 핵심 가치 제안과 정면 충돌한다. 단 (a) 한국어 화자분리 부재 (b) ₩30,000 진입가 (c) Notion 미사용 팀 배제 — 세 조건이 방어선.
- **배울 점**: ① **"회의록이 프로젝트 안에 있다"는 것만으로는 부족하다** — Notion은 저장 위치를 통합했을 뿐, **회의 간 결정의 연속성**은 다루지 않는다. 우리의 차별화는 "같은 곳에 있다"가 아니라 "**이전 결정과 연결돼 있다**"여야 한다. ② 한국어 화자분리는 **우리가 반드시 이겨야 하는 최소 기준선**이다 — 여기서 지면 나머지가 무의미하다.

**출처**: https://www.notion.com/pricing · https://www.notion.com/help/ai-meeting-notes

---

## 8. 2군 — Krisp · Bluedot · Sembly · Avoma · Grain · tl;dv · Supernormal

### 8-1. Krisp — 【발견】 한국어를 명시 지원하는 오디오 계층 제품

| 항목 | 내용 |
|---|---|
| 포지셔닝 | **노이즈 캔슬링 + 액센트 변환 + AI 노트**를 하나로 묶은 **디바이스 오디오 계층** 제품. 앱 종속 없이 어떤 회의 도구에서도 동작 |
| 캡처 | 디바이스 레벨 오디오 (봇 없음). Enterprise는 **on-device transcription** |
| **한국어** | 【사실】 **✅ 전사·요약 지원** — 공식 요금 페이지가 지원 언어를 명시 나열하며 **Korean 포함** (English, French, German, Italian, Dutch, Polish, Portuguese, Russian, Spanish, Hindi, Danish, Swedish, Norwegian, Czech, Ukrainian, **Korean**) `[1차: krisp.ai/pricing]` |
| 크로스미팅 | 미확인 |
| 승인 게이트 | 미확인 |

**가격** `[1차: krisp.ai/pricing]`

| 플랜 | 월납 | 연납(월환산) | 범위 |
|---|---|---|---|
| Free Trial | $0 | — | **7일** 전 기능 (영구 무료 티어 아님) · 신용카드 불요 |
| Core | $16/user | **$8/user** | 무제한 AI 노트·노이즈 캔슬링·연동 · 액센트 변환 1시간/일 · **10GB** · 모바일 |
| Advanced | $30/user | **$15/user** | + 액센트 변환 4시간/일 · Salesforce·ConnectWise · 매니저 뷰 · 딜 그룹핑 · **60GB** |
| Enterprise | 비공개 | 비공개 | + SSO/SCIM · **on-device transcription** · SOC2 · HIPAA/BAA · 무제한 저장 |
| Call Center Core | — | **$10/agent** (최소 40석) | 양방향 노이즈 캔슬링 · 음성 격리 · 통화 후 요약 |

- **강점**: 한국어 공식 지원. **온디바이스 전사(Enterprise)** — 보안 민감 조직에 강력한 카드. 회의 도구 무관 동작.
- **약점**: **영구 무료 티어 없음**(7일 체험만). 노트는 부가 기능이고 축적·결정 추적 서사가 없다. 크로스미팅 미확인.
- **위협도 ⚠️ 2/5**. **배울 점**: 온디바이스 처리는 한국 대기업·공공 대상에서 **우리도 대응해야 할 요구**가 될 수 있다.

**출처**: https://krisp.ai/pricing/

### 8-2. Bluedot — 봇 없는 저가 포지션

| 항목 | 내용 |
|---|---|
| 캡처 | Chrome 확장 + 데스크톱 + 모바일 (봇 없음) |
| 한국어 | **미확인** |
| 승인 게이트 | 미확인 |

**가격** `[1차: bluedothq.com/pricing]`

| 플랜 | 연납(월환산) | 월납 | 범위 |
|---|---|---|---|
| **Free** | $0 | $0 | **평생 5회 회의** · 녹화당 최대 1시간 · Chrome/데스크톱/모바일 · Slack·Notion·Zapier·Make |
| Basic | **$14/user** | $18 | 오디오 전용 무제한 · 저장 무제한 · 1시간 제한 · **webhook + MCP** |
| Pro | **$20/user** | $25 | + 비디오 · 녹화 시간 무제한 · 커스텀 템플릿 · Zoom·Google Drive 임포트 |
| Business | **$32/user** | $39 | + CRM·ATS 연동 · 고급 관리자 통제 · SSO/SCIM · 커스텀 보존 |
| Enterprise | 비공개(flat-rate) | — | — |

【사실】 과금 정책이 특이하다 — **"녹음하는 사용자만 과금"**, 열람만 하는 워크스페이스 멤버는 무료. 해지 시 30일 후 녹화본 영구 삭제 `[1차]`.

- **위협도 ⚠️ 2/5** (평생 5회 무료는 매우 좁다). **배울 점**: **"녹음자만 과금, 열람자 무료"** 는 Grain·Avoma도 쓰는 구조로, 팀 확산 시 가격 저항을 낮추는 효과적 장치다. 우리가 팀 플랜을 설계할 때 강하게 검토할 만하다.

**출처**: https://www.bluedothq.com/pricing

### 8-3. Sembly AI — 한국어 지원, 단 무료 없음

| 항목 | 내용 |
|---|---|
| **한국어** | 【사실】 **✅ 지원** — 40+ 언어 지원 집합에 Korean 포함 `[1차: sembly.ai/pricing]` |
| 크로스미팅 | 【사실】 ⚠️ Basic은 **단일 회의 AI 어시스턴트만** — 횡단 질의는 상위 티어 `[1차]` |
| 승인 게이트 | 미확인 |

**가격** `[1차: sembly.ai/pricing]`

| 플랜 | 월납 | 연납(월환산) | 워크스페이스 상한 |
|---|---|---|---|
| Basic | $17/user | **$10/user** | 최대 **1인** |
| Pro | $29/user | **$20/user** | 최대 40인 |
| MAX | $39/user | **$30/user** | 최대 500인 |
| Enterprise | 비공개 | 비공개 | — |

【사실】 **영구 무료 티어 없음** — 전 플랜 무료 체험만. Basic 제한: 미디어 업로드 5시간 · 단일 회의 AI 어시스턴트 · 네이티브 automation 3개 · 히스토리 1년 · AI 문서 5개 · AI insight 5개 `[1차]`.

- **위협도 ⚠️ 2/5**. **배울 점**: **"AI 산출물 개수"로 무료/저가 티어를 제한하는 방식**(문서 5개·인사이트 5개)은 분(minutes)이나 회의 수보다 가치에 밀착한 미터링이다.

**출처**: https://www.sembly.ai/pricing/

### 8-4. Avoma — 세일즈 인텔리전스 애드온 모델

**가격** `[1차: avoma.com/pricing]`

| 플랜 | 연납(월환산) | 월납 | 상한 |
|---|---|---|---|
| Startup | **$19**/recorder seat | $29 | 유료 25석까지 · **viewer 무제한 무료** |
| Organization | **$24**/recorder seat | $39 | 유료 100석까지 · viewer 무료 |
| Enterprise | **$39**/recorder seat (연납 전용) | — | 최소 10석 |

【사실】 **애드온 별도 과금** — Conversation Intelligence / Revenue Intelligence 각 **$29/mo(연납), $35(월납)**, Lead Router $19/$25. 2개 묶음 10%, 3개 15% 할인 `[1차]`.
【사실】 **영구 무료 없음** — Organization 플랜 + 전 애드온 **14일 무제한 체험**만. 신용카드 불요 `[1차]`.

- **위협도 ⚠️ 1/5** (세일즈 특화, 한국어 미확인). **배울 점**: **recorder seat vs viewer seat 분리 + 기능 애드온 분리**로 기본 가격을 낮게 유지하는 구조.

**출처**: https://www.avoma.com/pricing

### 8-5. Grain — 봇 없는 노트를 무료 20회

**가격** `[1차: grain.com/pricing → webflow.grain.co/pricing]`

| 플랜 | 가격 | 범위 |
|---|---|---|
| **Free** | $0/seat | **20회 회의** · 팀 회의 열람 · AI 노트 체험 |
| Starter | **$19/seat** (연납) | + 팀 퍼포먼스 인사이트 · 커스텀 AI 프롬프트/템플릿 |
| Business | **미확인** (페이지에 금액 미표기) | AI 코칭 · 커스텀 AI 후속 이메일 · 팀 상호작용 인사이트 |
| Enterprise | 비공개 | 전 석 Enterprise 필요 |

【사실】 **"AI meeting notes, next steps, and recaps (no bot required)"** — 봇 없는 캡처를 전 티어에 명시. Zoom · Google Meet · Teams · Webex · **Slack huddles** 지원 `[1차]`.
【사실】 recorder seat만 과금, viewer seat 무료. 30일 환불 보증 `[1차]`.

- **한국어**: **미확인**. **위협도 ⚠️ 1/5**.

**출처**: https://webflow.grain.co/pricing

### 8-6. tl;dv — 한국어 지원 + 무제한 무료

| 항목 | 내용 |
|---|---|
| **무료 티어** | 【사실】 **"Free Forever, 시간 제한 없음"** — 무제한 녹화·전사·AI 노트 · **multi-meeting summaries** 포함. 신용카드 불요 `[1차: tldv.io]` |
| **한국어** | 【사실】 **✅ 지원** — 30+ 언어·방언 목록에 **Korean 명시**. UI 자체는 7개 언어 현지화 `[1차: tldv.io]` |
| 크로스미팅 | 【사실】 ✅ **AI Reports** — 여러 회의를 가로질러 인사이트 집계 `[1차: tldv.io]` |
| 연동 | 【사실】 **5,000+ 앱** (Slack · HubSpot · Notion 등) `[1차: tldv.io]` |
| 사용자 수 | 【사실】 **2M+** 자칭 `[1차: tldv.io]` |
| 유료 가격 | **미확인** — `tldv.io/pricing`, `/pricing/`, `/pricing-plans/`, `www.tldv.io/pricing` 전 경로 404. 봇 차단으로 추정 |
| 승인 게이트 | 미확인 |

- **위협도 ⚠️⚠️ 3/5** — **무제한 무료 + 한국어 + 크로스미팅 요약**이라는 조합은 가격 민감 한국 팀에게 실질 위협이다. 다만 봇 기반이고 한국어 품질 미검증.
- **배울 점**: 【사실】 tl;dv는 **multi-meeting summary를 무료 티어에 넣는다.** 크로스미팅 요약이 이미 무료 상품이 되고 있다는 신호 — **우리 차별화는 "여러 회의를 요약한다"에 있을 수 없다.**

**출처**: https://tldv.io/

### 8-7. Supernormal — 노트에서 이탈 중

| 항목 | 내용 |
|---|---|
| 포지셔닝 변화 | 【사실】 무료 티어 설명이 "meeting notetaker (**no bots**)" + **"generate presentations / images / spreadsheets"** + "unlimited projects" + **MCP** — 회의록에서 **AI 산출물 생성 도구로 확장** `[1차: supernormal.com/pricing]` |
| 미터링 | 【사실】 **크레딧제** — Free는 **일 5 / 월 15 크레딧**, Team/Business는 **월 50 크레딧**, 월 크레딧 **최대 2년 이월** `[1차]` |
| 유료 가격 | 【사실】 페이지가 전 티어를 **$0/month로 표시** — 렌더링 이슈 또는 연납 전용 표기로 보이며, **실제 유료 금액 미확인** |
| 한국어 | 【사실】 English만 명시. **미확인** |

- **위협도 ⚠️ 1/5**. **주목점**: 【해석】 다글로가 회의록 전용에서 이탈하는 것과 같은 패턴이 글로벌에서도 나타난다 — **"회의록만으로는 사업이 안 된다"는 시장 신호.** 우리 정체성("녹음은 입구")과 같은 문제 인식에서 출발했으나, Supernormal은 **산출물 다양화**로, 우리는 **축적 심화**로 답을 달리 냈다.

**출처**: https://supernormal.com/pricing

---

## 9. 회의 진행/아젠다 계열 — Fellow · Spinach · Attention

> 상세는 [`../meeting-agents.md`](../meeting-agents.md) 및 refresh 문서 §4-3 참조. 여기서는 **가격 전체 티어 + 이번 조사에서 새로 확인한 것**만 기록한다.

### 9-1. Fellow.app (→ `fellow.ai`)

【사실】 도메인이 `fellow.app` → **`fellow.ai`로 301 이전** (확인일 2026-08-01).

**가격 (전 티어, 좌석 상한 포함)** `[1차: fellow.ai/pricing, 2026-08-01 확인]`

| 플랜 | 연납(월환산) | 월납 | AI 노트/녹화 | **좌석 상한** |
|---|---|---|---|---|
| **Free** | $0 | $0 | **평생 5개 / 평생 5회** (사용자당) | **최대 5석** |
| Team | **$7/user** | $11 | **월 10개 / 월 10회** (사용자당) | **최대 20석** |
| Business | **$15/user** | $23 | **무제한** | **최대 50석** |
| Enterprise | **$25/user** | — | 무제한 | **최소 10인** |

【사실】 **새로 확인된 것 — 좌석 상한이 티어 게이팅의 핵심 축이다.** Free 5석 / Team 20석 / Business 50석. 팀이 커지면 기능이 아니라 **인원 때문에** 업그레이드해야 한다 `[1차]`.
【사실】 티어별 기능: Free는 Ask Fellow 챗봇 + Google Meet/Zoom/Teams/Slack. Team부터 **meeting automations + 프로젝트 관리 연동 + Confluence·Notion**. Business부터 Salesforce/HubSpot·키워드 추적. Enterprise는 **transcript redaction** `[1차]`.

- **한국어**: **미확인** (요금 페이지에 언어 정보 없음. 2026-07-25 문서의 "92개 언어"는 2차 출처 기반)
- **크로스미팅**: Ask Fellow "Meeting Memory Search" — **결정 검색은 되나 변경 이력 없음** (refresh 문서 기확인)
- **실행 계층**: Jira 양방향 동기화 — 사용자가 액션에서 이슈를 만드는 **반자동형**
- **위협도 ⚠️⚠️ 3/5** — 아젠다를 1급 기능으로 다루는 유일한 제품이고, **$7이라는 최저가**로 소규모 팀에 접근한다.
- **배울 점**: **$7/user/mo**는 한국 협업툴 실거래가(인당 월 3,000~11,000원)와 겹치는 유일한 글로벌 노트 제품이다. 가격 설계 시 하한 참조점.

**출처**: https://fellow.ai/pricing/

### 9-2. Spinach.ai — 승인 게이트 보유 확인 (재검증)

【사실】 refresh 문서 §4-3의 1차 인용을 재확인했다 `[1차: spinach.ai/blog/automatically-create-jira-tickets-from-zoom-meeting-notes, help.spinach.ai]`:

> "Spinach **holds tickets for your approval**, giving you time to verify summaries, add missing details, and correct any misassigned owners **before they reach your team**."

【사실】 워크플로: 대시보드에서 draft 티켓 검토 → 필드 조정 → 원클릭 push. Slack에서도 "Click Create to add a ticket to your board".
【사실】 **이번 조사에서 `spinach.ai/pricing`·`www.spinach.ai/pricing` 두 경로 모두 본문 추출 실패**(JS 렌더링, FAQ 콘텐츠만 반환). 따라서 가격은 **2차 출처 기준으로만 유지**: Free / Pro $2.90 per meeting hour(종량제) / Business $19 `[2차]`. **1차 재확인 실패 — 미확인 처리.**

【해석】 refresh 문서의 판정("기존 리서치가 Spinach를 과소평가했다")은 **유효하다.** 인용문의 세 요소 — (a) 검증할 시간을 준다 (b) 누락 정보를 추가한다 (c) **오배정된 담당자를 고친다** — 는 우리 FR-6 승인 카드와 거의 동일한 설계다. **"우리가 유일하다"는 주장은 할 수 없다.**
다만 범위 차이가 있다: Spinach의 승인은 **티켓 생성 한 종류**에 걸리고, 스크럼/스탠드업 맥락에 특화돼 있다. **"모든 외부 쓰기에 승인"이 아니다.**

- **위협도 ⚠️⚠️ 3/5** (설계 유사성은 높으나 규모·한국어에서 열세. 한국어 **미확인**)

**출처**: https://www.spinach.ai/pricing (본문 추출 실패) · refresh 문서 §4-3 인용

### 9-3. Attention — 세일즈 전용, 가격 비공개

| 항목 | 내용 |
|---|---|
| 포지셔닝 | 【사실】 **AI-native sales platform.** Gong 대체재를 명시적으로 표방 `[1차: attention.com]` |
| 기능 | 【사실】 **100+ 언어** 녹음·전사·요약 · **MEDDIC/BANT 자동 채점 스코어카드** · **CRM 자동 갱신** · 후속 이메일 자동화 · **"Ask Attention Anything"** 자연어 질의 · **Claude Connector + MCP Server**로 AI 세일즈 에이전트 · **200+ 연동** `[1차]` |
| **가격** | 【사실】 **공개 가격 없음** — 페이지에 "Get started" CTA만, 요금 티어 미표기 `[1차: attention.com]` |
| 투자유치 | **미확인** (공식 사이트에 언급 없음) |
| 승인 게이트 | **미확인** — 마케팅 문구가 "eliminating manual data entry"로 자동화를 강조 |
| 한국어 | 100+ 언어 집합에 포함 추정이나 **명시 확인 실패 — 미확인** |

- **위협도 ⚠️ 1/5** (세일즈 전용, 우리 타깃과 다름)
- **주목점**: 【사실】 **Claude Connector + MCP를 1급 기능으로 내세운다.** Otter · Granola · Read AI · Circleback · Bluedot · Supernormal도 MCP를 제공한다 — 【해석】 **MCP 지원은 2026년 8월 기준 이미 차별화가 아니라 기준선이다.**

**출처**: https://www.attention.com/

---

## 10. 종합 비교 매트릭스

범례: ✅ 있음 · ⚠️ 부분/조건부 · ❌ 없음 · **?** 미확인

| 제품 | 가격 (USD/user/mo, 연납 기준) | 무료 범위 | 한국어 (전사/요약) | 봇 없이 대면 | Action Item 구조화 | **크로스미팅 결정 추적** | 외부쓰기 **승인 게이트** | 프로젝트 문맥 |
|---|---|---|---|---|---|---|---|---|
| **Otter** | Free / **$8.33** / $19.99 / 문의 | 월 300분, 대화 25건, AI챗 20쿼리 | ❌ / ❌ | ⚠️ Desktop(2026-04) | ✅ Workflows | ❌ (자사 인정) | ❌ 즉시 push | ⚠️ 폴더 |
| **Fireflies** | Free / **$10** / $19 / $39 | 전사·요약 **무제한**, 저장 400분, 크레딧 20 | ✅ / ⚠️(품질 ?) | ? | ✅ Super Summaries | ❌ (AskFred=검색) | ❌ **회의 종료 시 자동 실행** | ⚠️ |
| **Granola** | Free / **$14** / $35 | 히스토리만 제한, **크로스미팅 챗 포함** | ❌ 데스크톱 / ⚠️ 모바일만 | ✅ (폰·워치) | ✅ | ❌ (Chat=검색) | ❌ 폴더 auto-post | ✅ **Spaces/Folders** |
| **Fathom** | Free / **$16** / $15 / $25 | **녹음·전사·요약 무제한, 봇/무봇 선택** | ✅ / ❌ 요약 제외 | ✅ 무료부터 | ⚠️ Premium+ | ❌ | ? | ⚠️ 폴더(Team+) |
| **Read AI** | Free / **$15** / $22.50 / $29.75 | **월 5회** + **무제한 검색** | ✅ / ✅ (액션아이템도) | ? | ✅ | ❌ (Ask Read=검색) | ? | ⚠️ workspace(Pro+) |
| **Circleback** | **$20.83** / $25 / 문의 | ❌ **체험만** | ⚠️ 100+언어(품질 ?) | ✅ 최저 티어부터 | ✅ **자동 담당자 배정** | ❌ (Assistant=검색) | ❌ **automations 자동** | ⚠️ 팀 공유 |
| **Notion AI** | ₩0 / ₩14,000 / **₩30,000** | AI 회의노트 **Free·Plus 미지원** | ✅ / ✅ · ⚠️**화자분리 영어전용** | ✅ 데스크톱 | ⚠️ | ❌ | ? | ✅✅ **최강** |
| **Krisp** | 체험 / **$8** / $15 / 문의 | ❌ **7일 체험만** | ✅ / ✅ | ✅ 디바이스 오디오 | ⚠️ | ❌ | ? | ❌ |
| **Bluedot** | Free / **$14** / $20 / $32 | **평생 5회**, 1시간 제한 | ? | ✅ | ⚠️ | ❌ | ? | ⚠️ |
| **Sembly** | **$10** / $20 / $30 / 문의 | ❌ 체험만 | ✅ (40+언어) | ? | ⚠️ | ❌ · Basic은 **단일 회의만** | ? | ⚠️ |
| **Avoma** | **$19** / $24 / $39 (+애드온 $29) | ❌ **14일 체험만** | ? | ? | ✅ | ❌ | ? | ⚠️ |
| **Grain** | Free / **$19** / ? / 문의 | **20회 회의** | ? | ✅ "no bot required" | ✅ next steps | ❌ | ? | ⚠️ |
| **tl;dv** | Free / **미확인** | **무제한** + **multi-meeting summary** | ✅ (30+언어) | ? | ⚠️ | ❌ (AI Reports=집계) | ? | ⚠️ |
| **Supernormal** | Free / 미확인 | 일 5 / 월 15 크레딧 | ? | ✅ "no bots" | ⚠️ | ❌ | ? | ⚠️ projects |
| **Fellow** | Free / **$7** / $15 / $25 | **평생 5개**, 최대 5석 | ? | ⚠️ 봇/무봇 선택 | ✅ | ⚠️ **결정 "검색"만** | ⚠️ **반자동(Jira 양방향)** | ✅ 아젠다·1:1 |
| **Spinach** | Free / 미확인(2차 $2.90 종량·$19) | 무제한 녹음·전사 `[2차]` | ? | ? | ✅ 스크럼 특화 | ❌ | ✅ **명시적 승인 — 유일** | ⚠️ 스프린트 |
| **Attention** | **비공개** | — | ? | ? | ✅ 스코어카드 | ❌ | ? | ⚠️ 딜 단위 |

### 매트릭스가 말하는 것

1. **"크로스미팅 결정 추적" 열이 전부 ❌ 또는 ⚠️다.** 17개 제품 중 결정을 **객체로 다루며 변경을 추적**하는 곳은 0개. Fellow만 "결정 검색"으로 ⚠️.
2. **"승인 게이트" 열은 Spinach 하나만 ✅다.** ❌가 5개(Otter·Fireflies·Granola·Circleback + Zoom 등 플랫폼), 나머지는 대부분 미확인 — 즉 **공식 문서에서 언급조차 하지 않는다.** 승인이 제품 서사에 없다는 것 자체가 신호다.
3. **"봇 없이 대면" 열은 이미 절반 이상 ✅다.** 2026-07-25 문서가 우위로 봤던 축이 완전히 상품화됐다.
4. **"한국어" 열이 예상보다 채워져 있다.** ✅가 6개(Fireflies · Read AI · Notion · Krisp · Sembly · tl;dv). **"글로벌은 한국어를 안 한다"는 전제는 2026-08 기준 무너졌다.** 남은 것은 **품질**과 **화자분리** 차이다.

---

## 11. 가격 포지셔닝

### 11-1. 유료 진입가(연납, 가장 싼 유료 티어) 오름차순

| 순위 | 제품 | 진입가 | 무료 영구 티어 |
|---|---|---|---|
| 1 | **Fellow** | **$7** | ✅ (평생 5개, 5석) |
| 2 | **Krisp** | $8 | ❌ (7일) |
| 3 | **Otter Pro** | $8.33 | ✅ (300분) |
| 4 | **Fireflies Pro** | $10 | ✅ (전사 무제한) |
| 4 | **Sembly Basic** | $10 | ❌ |
| 6 | **Granola Business** | $14 | ✅ (히스토리만 제한) |
| 6 | **Bluedot Basic** | $14 | ✅ (평생 5회) |
| 8 | **Read AI Pro** | $15 | ✅ (월 5회) |
| 8 | **Fathom Team** | $15 | ✅ (**무제한**) |
| 10 | **Fathom Premium** | $16 | ✅ |
| 11 | **Avoma Startup** | $19 | ❌ (14일) |
| 11 | **Grain Starter** | $19 | ✅ (20회) |
| 13 | **Circleback Individual** | **$20.83** | ❌ |
| 14 | **Notion Business** | **₩30,000 (≈$21)** | ❌ (AI 노트 한정) |

### 11-2. 4사분면 배치

```mermaid
quadrantChart
    title 가격 x 무료 티어 관대함 (2026-08-01, 연납 진입가 기준)
    x-axis "저가 진입" --> "고가 진입"
    y-axis "무료 티어 좁음/없음" --> "무료 티어 관대"
    quadrant-1 "고가 + 관대 무료 (희소)"
    quadrant-2 "저가 + 관대 무료 — 볼륨 전략"
    quadrant-3 "저가 + 좁은 무료 — 체험 유도"
    quadrant-4 "고가 + 무료 없음 — 프리미엄"
    "Fathom": [0.42, 0.95]
    "Fireflies": [0.26, 0.88]
    "tl;dv": [0.20, 0.92]
    "Granola": [0.38, 0.72]
    "Otter": [0.20, 0.45]
    "Read AI": [0.40, 0.40]
    "Grain": [0.52, 0.48]
    "Fellow": [0.14, 0.30]
    "Bluedot": [0.38, 0.22]
    "Supernormal": [0.30, 0.35]
    "Krisp": [0.16, 0.08]
    "Sembly": [0.24, 0.06]
    "Avoma": [0.52, 0.05]
    "Circleback": [0.62, 0.04]
    "Notion AI": [0.64, 0.10]
```

【해석】 **HeyMoa가 들어갈 자리**: 좌표상 **좌상단(저가 + 관대 무료)은 Fathom · Fireflies · tl;dv가 이미 점유**했고, 이들은 전부 **전사·요약을 무료로 무제한 제공**한다. **기록 계층에서는 가격 경쟁이 불가능하다.** 우리가 유료를 정당화할 수 있는 지점은 오직 **축적 계층(결정 추적·변경 이력·승인 실행)**이며, 이는 Fathom이 "글로벌 검색을 Team 티어에", Granola가 "히스토리를 유료에" 배치한 것과 같은 논리다.

【사실】 **원화 표시**: 이번 조사에서 요금 페이지가 KRW를 표시한 곳은 **Notion 하나뿐**이다(₩14,000 / ₩30,000). 나머지 16개 제품은 전부 USD 표기 `[1차: 각 요금 페이지]`. 【해석】 refresh 문서 §0-2의 "KRW 표시 0곳" 판정은 **Notion이라는 반례로 수정이 필요**하나, **독립형 노트테이커 16종에 대해서는 여전히 유효**하다.

---

## 12. CRITICAL QUESTIONS — 명시적 답변

### CQ1. 크로스미팅 **결정 추적**(이전 회의 결정을 기억하고 충돌을 감지)을 하는 제품이 하나라도 있는가?

## ❌ **없다. 17개 제품 중 0개.** (2026-08-01 기준, refresh 문서의 기존 판정 **유효 재확인**)

**단, 반드시 구분해야 할 것이 있다.** 시장은 다음 4단계 중 **2단계까지만** 왔다:

| 단계 | 정의 | 도달한 제품 |
|---|---|---|
| **① 회의 횡단 검색** | 과거 회의에서 답을 찾아준다 | 【사실】 **거의 전부** — Otter AI Chat, Fireflies AskFred, Granola Chat, Fathom Global Search(Team+), Read AI Ask Read, Circleback Assistant, Fellow Ask Fellow, tl;dv AI Reports `[1차: 각 공식]`. **이미 기준선이며, tl;dv는 무료 티어에 제공** |
| **② 결정을 객체로 추출** | "결정"을 별도 필드/엔티티로 뽑는다 | 【사실】 **글로벌 노트테이커 중 0개.** 플랫폼에서는 Google Meet의 Decisions 섹션(4상태, **영어 전용**), 한국에서는 tiro Wiki (refresh 문서 §3-1, §5-2) |
| **③ 결정의 변경·번복 추적** | 결정 A가 결정 B로 대체됐음을 표현한다 | 【사실】 **0개.** 어떤 제품의 공식 문서·요금 페이지·블로그에서도 확인되지 않음 |
| **④ 충돌 감지** | 새 결정이 기존 결정과 모순됨을 알린다 | 【사실】 **0개** |

**결정적 근거 3가지:**

1. 【사실】 **시장 리더의 자기 인정** — Otter 자사 블로그(`otter.ai/blog/best-decision-tracking-software`, 2026-07-08)가 결정 추적 카테고리를 다루면서, 자동 캡처 가능 도구로 자사와 Fellow **2개만** 꼽고, 나머지 5개(Cloverpop·Loomio·Notion·Confluence·Coda)는 **전부 수동 입력 도구**로 분류했다. 그리고 자사 한계를 명시했다: "enforced rationale and rejected-alternatives fields"가 필요하면 별도 템플릿과 병행하라 `[1차]`.
2. 【사실】 **같은 글이 "결정의 변경·번복"을 논점으로 다루지도 않는다.** 카테고리 담론 자체가 "무엇이 결정됐나"에 머물러 있고 "그 결정이 지금도 유효한가"는 등장하지 않는다 `[1차]`.
3. 【사실】 **"크로스미팅"이라 불리는 것들의 실체는 전부 retrieval이다.** Granola Chat = "uncover insights, spot themes"(폴더 단위 분석), Circleback Assistant = "answers using the context of all conversations", Read AI = "insights across meetings, emails, chats **with citations**", Fellow = "Meeting Memory **Search**". **전부 검색이고, 상태를 가진 결정 객체가 아니다** `[1차: 각 공식]`.

【해석】 **우리 차별화 축 D1/D2는 살아 있다 — 단 범위가 좁아졌다.**
- ❌ **죽은 것**: "회의 간 검색", "여러 회의 요약", "원문 근거 링크" — 전부 기준선이 됐고 무료 티어에도 들어갔다.
- ⚠️ **위협받는 것**: "결정을 구조로 추출"(②) — Google이 영어로, tiro가 한국어로 이미 한다.
- ✅ **여전히 공백**: **③ 결정의 변경·번복 추적과 ④ 충돌 감지.** 이 두 칸이 **17개 글로벌 노트테이커 + 플랫폼 3사 + 한국 제품 전부에서 비어 있다.**

**따라서 우리의 한 줄은 "회의를 기억한다"가 아니라 "결정이 바뀌었을 때 알려준다"여야 한다.** 전자는 이미 무료다.

---

### CQ2. 외부 도구 쓰기 전에 **사람 승인**을 받는 제품이 있는가?

## ✅ **독립형 노트테이커 중 Spinach.ai 하나뿐이다.**

**실행 계층 스펙트럼 (자율 → 승인)**

| 위치 | 제품 | 근거 |
|---|---|---|
| **① 완전 자동 (승인 없음, 자동 실행을 셀링포인트로 홍보)** | **Circleback** | 【사실】 헬프센터 Automations 컬렉션 설명 "**Automatically** perform actions after meetings and update other apps"(18개 문서, approval 언급 0) + 액션아이템 **자동 담당자 배정** → Linear/Asana/Monday 자동 생성 `[1차]` |
| | **Fireflies** | 【사실】 AI Apps가 **회의 종료 시 자동 실행** — "Every time a meeting ends, you'll find automatically generated…". 관리자는 실행 범위만 설정 `[1차]` |
| | **Otter** | 【사실】 "the moment a call ends" 즉시 push (refresh 기확인) + Jira 티켓 자동 생성 커넥터 `[1차]` |
| | **Zoom ZoomMate** | 【사실】 "automatically initiate follow-up actions", "send emails automatically" (refresh §5-3) `[1차]` |
| **② 자동 전파 (단, 대상이 문서/채널 한정)** | **Granola** | 【사실】 폴더 auto-post → Slack·Notion·HubSpot·Attio 자동. **단 이슈 트래커 네이티브 쓰기 없음**(Zapier 경유), **MCP는 read-only** `[1차]` |
| **③ 사용자 개시 (approval이 아니라 initiation)** | **Fellow** | Jira 양방향 동기화 — 사용자가 액션에서 이슈를 만든다. **draft를 검토하는 게 아니라 사용자가 시작한다** (refresh 기확인) |
| | **Granola** (Zapier/API/MCP 경로) | 사용자가 워크플로를 구성해야 동작 `[1차]` |
| **④ 조건부 승인 (범위 한정)** | **MS Facilitator** | 【사실】 AI가 **자동 추출**한 task만 "Accept to sync" 승인 필요, **사용자가 지시한 task는 게이트 없이 자동 sync**. sync 대상은 **Planner 하나** (refresh §5-1) `[1차]` |
| **⑤ 명시적 승인 워크플로** | **Spinach.ai** ← **유일** | 【사실】 "Spinach **holds tickets for your approval**… verify summaries, add missing details, and **correct any misassigned owners** before they reach your team." draft → 검토·수정 → 원클릭 push `[1차]` |

**미확인(공식 문서에 승인 관련 서술 자체가 없는 제품)**: Fathom · Read AI · Notion · Krisp · Bluedot · Sembly · Avoma · Grain · tl;dv · Supernormal · Attention.

【해석】 두 가지 결론:

1. **"우리가 유일하다"는 주장은 불가능하다.** Spinach가 우리 FR-6과 거의 동일한 설계를 이미 갖고 있다. 다만 **범위가 좁다** — 티켓 생성 1종, 스크럼/스탠드업 맥락 특화, 직원 13~14명 규모, 한국어 미확인. **"모든 외부 쓰기에 승인"과 "전사 워크플로에 승인"은 아직 아무도 안 했다.**
2. **시장은 반대 방향으로 가고 있다.** Circleback·Zoom·Otter가 **자동 실행을 마케팅 우위로 판다.** 【해석】 이것은 위험이자 기회다 — 승인을 팔려면 "느리다"는 반론을 이겨야 하고, 그러려면 **자동 실행의 실패 비용(오배정된 담당자, 존재하지 않는 액션아이템이 만든 티켓)을 우리가 데이터로 증명**해야 한다. Spinach의 마케팅 문구가 이미 그 논리를 쓰고 있다: "correct any **misassigned owners** before they reach your team."

---

### CQ3. 한국어를 제대로 지원하는 글로벌 제품이 있는가?

## ⚠️ **있다 — 그러나 "제대로"의 기준을 어디에 두느냐에 따라 답이 갈린다.**

**계층별 실태 (1차 출처 기준)**

| 제품 | 전사 | 요약 | 액션아이템 | 화자분리 | 결함 |
|---|---|---|---|---|---|
| **Read AI** | ✅ | ✅ | ✅ | ✅(추정) | 3계층 지원 확인. **가장 완전** |
| **Krisp** | ✅ | ✅ | ? | ? | 공식 요금 페이지가 Korean 명시 나열 |
| **Sembly** | ✅ | ✅ | ? | ? | 40+ 언어에 Korean 포함 |
| **tl;dv** | ✅ | ✅ | ? | ? | 30+ 언어에 Korean 명시. **무료 티어에 포함** |
| **Fireflies** | ✅ (ko/ko-KR) | ⚠️ | ? | ? | 벤더 자칭 90%+, **독립 검증 없음** |
| **Circleback** | ⚠️ (100+ 언어 집합) | ⚠️ (산출물 133개 언어) | ? | ✅ | 한국어 개별 언급 없음 |
| **Notion AI** | ✅ | ✅ | ⚠️ | ❌ **영어 전용** | **한국어 회의에서 누가 말했는지 모른다** |
| **Fathom** | ✅ | ❌ | — | ? | **요약 번역 6개 언어에서 한국어 제외** |
| **Granola** | ⚠️ 모바일만 | ⚠️ 모바일만·언어 선택 불가 | — | ? | **데스크톱 미지원**, UI 영어 전용 |
| **Otter** | ❌ | ❌ | — | — | **6개 언어뿐** |

**세 가지 판정:**

1. 【사실】 **"글로벌은 한국어를 안 한다"는 전제는 무너졌다.** 최소 6개 제품이 전사·요약 양쪽을 한국어로 지원한다고 1차 문서로 확인된다. 2026-07-25 문서의 "한국어는 공통 약점"은 **더 이상 사실이 아니다.**
2. 【사실】 **그러나 "지원 목록에 있다"와 "쓸 수 있다"는 다르다.** 확인된 구체적 결함:
   - **Notion**: 한국어 전사는 되지만 **화자 레이블링이 영어 전용** → 한국어 회의록에서 발화자를 구분할 수 없다. 액션아이템 담당자 배정의 근거가 소멸한다.
   - **Granola**: 데스크톱 미지원. 모바일은 요약 언어 선택 불가.
   - **Fathom**: 전사만 되고 한국어 요약을 정식 지원 목록에서 뺐다.
3. **미확인 (unverified) — 이 문서가 답하지 못한 것**: 【사실】 **한국어 전사 정확도의 독립 벤치마크를 어떤 제품에 대해서도 찾지 못했다.** 이번 조사에서 확인 가능했던 것은 "공식 지원 언어 목록에 Korean이 있는가"까지다. Fireflies의 "90%+" 같은 수치는 **전부 벤더 자칭**이며 제3자 검증이 없다. **WebSearch 예산 소진으로 리뷰·커뮤니티 실사용 평가에 접근하지 못했다.**

【해석】 **우리의 한국어 우위는 "지원 여부"가 아니라 "품질과 완결성"에서만 성립한다.** 구체적으로:
- **화자분리**는 Notion이 명시적으로 못 한다 → **한국어 화자분리 정확도가 즉시 검증 가능한 우위 지점**이다.
- 한국어 고유 문제(존댓말·직급 호칭·직함 기반 화자 추론, 한영 코드스위칭, 도메인 용어)는 **글로벌 제품 어디도 공식 문서에서 언급하지 않는다.**
- ⚠️ **행동 항목**: 우리 한국어 우위 주장은 현재 **근거가 없다.** Read AI · Fireflies · tl;dv · Sembly · Krisp 5개 제품 대상 **동일 한국어 회의 오디오 벤치마크**를 직접 돌려야 한다. 안 하면 이 축은 마케팅 문구일 뿐이다. (§13-1)

---

### CQ4. Granola가 왜 빠르게 크고 있는가?

【사실】 성장 사실관계: **$250M(2025-05) → $1.5B(2026-03), 10개월 6배. 총 조달 $192M.** 고객사가 Figma·Linear·Asana·Vercel·Cursor·Lovable·Mistral·Vanta·Gusto·Brex `[1차: granola.ai, 2차: TechCrunch]`.

**동인 6가지 — 1차 근거와 함께**

**① 캡처 마찰이 0이다 (그러나 이제 축이 아니다)**
【사실】 봇을 초대하지 않는다 `[1차]`. 【해석】 봇 초대는 기술 문제가 아니라 **사회적 협상**이다("녹음해도 될까요?"). 그 협상을 없앤 것이 초기 확산의 열쇠였다. **단 2026-08 현재 Otter Desktop·Fathom·Notion·Grain·Supernormal·Bluedot·Circleback이 전부 봇 없는 캡처를 한다 — 더 이상 Granola의 우위가 아니다.**

**② 하이브리드 노트 — "AI가 대신 쓴다"가 아니라 "내 메모를 살린다"**
【사실】 제품 정의가 "AI **notepad**"이지 "AI notetaker"가 아니다 `[1차: granola.ai]`. 사용자가 회의 중 직접 친 메모를 AI가 전사 컨텍스트로 보강한다.
【해석】 **이것이 가장 저평가된 동인이다.** 다른 제품은 "회의에 집중하세요, 우리가 다 적을게요"라고 말하고, 사용자를 수동적으로 만든다. Granola는 "당신이 중요하다고 생각한 것"을 입력으로 받아 **AI 산출물의 우선순위를 사용자가 정하게** 한다. 결과적으로 산출물이 "내 것"으로 느껴지고, 사용자가 제품에 계속 입력을 준다. **AI 노트 제품의 가장 흔한 실패(요약이 내가 원하는 걸 안 담음)를 제품 구조로 회피했다.**

**③ 무료 티어의 제한을 "사용량"이 아니라 "과거"에 걸었다**
【사실】 Free = 히스토리만 제한. 회의 수·분 제한 없음. **크로스미팅 AI 채팅이 무료에 포함** `[1차: granola.ai/pricing]`.
【해석】 결정적 설계다. 오늘 쓰는 데는 아프지 않고, **축적이 쌓일수록만 아파진다.** 사용자는 무료로 락인을 만든 다음, 그 락인 자체(히스토리)를 사기 위해 결제한다. Otter(300분)·Read AI(월 5회)·Fellow(평생 5개)는 **쓰기도 전에** 막아서 락인이 생기기 전에 이탈시킨다.

**④ 가격이 카테고리 최저 대역이다**
【사실】 Business **$14** — Otter Business $19.99, Circleback $20.83, Fathom Business $25, Notion Business ≈$21보다 싸다 `[1차: 각 요금 페이지]`.
【해석】 "AI 노트에 이 정도는 낸다"는 심리적 상한 아래에 정확히 앉혔다.

**⑤ 유통을 창업자 네트워크에 걸었다**
【사실】 공개 레퍼런스가 **Linear CEO(Karri Saarinen), Vercel CEO(Guillermo Rauch)** 등 개인 추천 형태이고, 고객사가 Figma·Cursor·Lovable·Mistral 등 **개발자·AI 네이티브 조직**에 집중 `[1차: granola.ai]`.
【해석】 이 집단은 (a) 트위터 유통력이 크고 (b) 도구 교체 저항이 낮고 (c) MCP·API를 실제로 쓴다. **광고가 아니라 동료 추천이 채널이었다.** 우리의 대응 질문: **한국에서 이 역할을 할 집단은 누구인가?**

**⑥ 서사를 "노트"에서 "컨텍스트"로 갈아탔다 — 이것이 $1.5B의 이유**
【사실】 Series C 포스트 제목이 **"Granola raises $125M to put your company's context to work"** `[1차: granola.ai/blog]`. TechCrunch 요약: "상품화된 노트테이킹을 넘어 회의 데이터에서 실행 가능한 인텔리전스로" `[2차]`. 동시 출시: **Spaces**(팀 워크스페이스 + 세분화된 접근 통제) · **Personal/Enterprise API** · **MCP 서버 개편** `[2차: TechCrunch, 1차: docs.granola.ai]`.
【해석】 밸류 6배는 **노트 제품의 성장률이 아니라 "AI 시대의 회사 컨텍스트 계층"이라는 카테고리 재정의**에 붙은 값이다. Granola는 노트테이킹이 상품화됐다는 것을 **자기 입으로 인정하고**, 그 위 계층으로 올라갔다. 그 계층은 (a) 팀 단위 권한 경계(Spaces) (b) 다른 AI 도구가 회의 컨텍스트를 읽어가는 파이프(API·MCP)다.

**⑦ 회의 전 브리프 — 축적을 소비 시점에 되돌려준다**
【사실】 캘린더 동기화로 **회의 전에 이전 논의 컨텍스트와 관련 이해관계자를 브리핑** `[1차: granola.ai]`.
【해석】 대부분의 제품은 축적을 **검색해야** 꺼낼 수 있게 둔다. Granola는 **필요한 순간에 밀어준다.** 축적된 컨텍스트의 가치를 사용자가 체감하는 유일한 UX 지점이다. 우리 "프로젝트 기억"도 **검색창 뒤에 숨기면 아무도 안 쓴다.**

### 우리가 벤치마크할 것 / 하지 말 것

**벤치마크할 것**

1. **무료 티어의 제한을 "사용량"이 아니라 "축적"에 걸어라.** 회의 수·분을 막지 말고 **히스토리 기간·결정 추적 범위**를 막아라. 오늘의 사용은 자유롭게, 축적의 가치에 과금.
2. **하이브리드 입력을 설계에 넣어라.** 사용자가 회의 중 남긴 메모/표시를 **결정 추출의 우선순위 신호**로 써라. "이게 결정이었다"는 사용자의 판단은 우리 모델보다 정확하고, 승인 게이트의 학습 데이터가 된다. **Granola의 하이브리드 노트를 우리 문맥으로 번역하면 정확히 이것이다.**
3. **축적을 회의 **전**에 되돌려줘라.** 회의 시작 전 "이 프로젝트의 현재 유효한 결정 3건 + 지난 회의 미해결 3건" 브리프. Granola의 브리프는 "지난 논의"지만, 우리는 **"현재 유효한 결정"**을 줄 수 있다 — 우리만 할 수 있는 형태다.
4. **초기 유통을 특정 집단에 집중하라.** Granola는 전체 시장이 아니라 개발자·AI 네이티브 조직 하나를 잡고 확산했다.
5. **가격 상한 인식을 존중하라.** 카테고리 심리 상한이 $14~20/user/mo이고, 한국은 더 낮다(refresh §0-2: 인당 월 3,000~11,000원). **원화 가격표는 Notion 하나만 갖고 있다** — 우리가 가져갈 수 있는 즉각적 차별점.

**하지 말 것**

1. **"봇이 없다"를 차별화로 팔지 마라.** 【사실】 이미 8개 이상 제품이 한다.
2. **"여러 회의를 가로질러 검색된다"를 차별화로 팔지 마라.** 【사실】 tl;dv는 무료 티어에서 준다.
3. **Granola의 서사를 그대로 따라가지 마라.** "회사 컨텍스트 계층"은 $192M을 조달한 회사의 게임이다. 우리 서사는 더 좁고 검증 가능해야 한다 — **"결정이 바뀌면 알려준다"**는 Granola가 $1.5B로도 아직 안 한 것이고, 좁아서 우리가 할 수 있다.

---

## 13. 핵심 발견 3가지

### 발견 1 — 기록 계층은 완전히 상품화됐다. 가격 경쟁 여지가 없다.

【사실】 **전사·요약을 무제한 무료로 주는 제품이 최소 3개**다: Fathom(녹음·전사·요약 무제한 + 봇/무봇 선택까지 무료), Fireflies(전사·AI 요약 무제한, 저장만 400분 제한), tl;dv(무제한 + **multi-meeting summary까지 무료**) `[1차: 각 요금 페이지]`.
【사실】 봇 없는 캡처는 8개 이상 제품이 제공한다. MCP는 최소 6개 제품이 제공한다.

【해석】 **"잘 받아적고 잘 요약한다"로는 단 1원도 못 받는다.** 유료화 지점이 어디로 이동했는지 보면 전 제품이 같은 답을 내고 있다:
- Fathom: **액션아이템**을 Premium에, **크로스미팅 검색**을 Team에
- Granola: **히스토리**를 Business에
- Read AI: **회의 수**를 Pro에 (단 검색은 무료)
- Notion: **AI 회의노트 자체**를 Business에

즉 **행동(action)과 축적(accumulation)이 유일한 과금 근거**다. HeyMoa의 무료/유료 경계도 여기 맞춰야 하며, "전사 분수"로 무료를 제한하는 설계는 **이미 시장에서 진 방식**이다.

### 발견 2 — "크로스미팅"이라 불리는 것의 실체는 전부 검색(retrieval)이다. 상태를 가진 결정 객체는 0개.

【사실】 8개 제품이 회의 횡단 질의를 제공하지만(Otter AI Chat, Fireflies AskFred, Granola Chat, Fathom Global Search, Read AI Ask Read, Circleback Assistant, Fellow Meeting Memory Search, tl;dv AI Reports), 전부 **"물어보면 찾아준다"**이고 **결정을 상태 있는 객체로 유지하지 않는다** `[1차: 각 공식]`.
【사실】 시장 리더 Otter가 자사 블로그에서 이 공백을 인정했고, 대안으로 제시한 5개 도구가 전부 **수동 입력 도구**였다 `[1차]`.

【해석】 **retrieval과 state의 차이가 우리의 전부다.**
- retrieval: "지난달 가격 정책 어떻게 정했지?" → 답 + 인용 링크 (**모두가 한다**)
- state: "그 결정은 3주 뒤 회의에서 뒤집혔고, 근거는 X이며, 아직 반영 안 된 문서가 2개 있다" (**아무도 안 한다**)

이 차이는 **검색 품질의 문제가 아니라 데이터 모델의 문제**다. 결정을 문서 조각이 아니라 **버전·상태·대체 관계를 가진 엔티티**로 저장해야만 가능하고, 그건 나중에 검색을 잘 만들어서 따라잡을 수 있는 게 아니다. **경쟁사가 지금 이 결정을 안 내리고 있다는 것이 우리의 진짜 시간 창이다.**

⚠️ **단 이 창은 좁다.** Google Meet의 Decisions 섹션(Aligned/Needs discussion/Disagreed/Shelved 4상태)과 tiro Wiki(결정 엔티티 + 관계 그래프)는 이미 ②단계에 도달했다(refresh §5-2, §3-1). ③(변경 추적)까지 가는 것은 그들에게 **제품 결정 하나**의 거리다.

### 발견 3 — 한국어 방어선이 예상보다 얇다. 그리고 우리는 그 얇음을 아직 측정하지 못했다.

【사실】 전사+요약 양쪽을 한국어로 지원한다고 **1차 문서로 확인되는 제품이 6개**다: Read AI(액션아이템까지), Krisp, Sembly, tl;dv, Fireflies, Notion `[1차: 각 공식]`.
【사실】 그중 **tl;dv는 무료 티어에서 한국어 + 크로스미팅 요약을 제공**하고, **Read AI는 $15에 3계층 전부**를 제공한다.
【사실】 동시에 구체적 결함도 확인된다: **Notion은 한국어 화자분리 불가**(영어 전용), **Granola는 데스크톱 한국어 미지원**, **Fathom은 한국어 요약 제외**, **Otter는 전면 미지원**.
【사실】 **어떤 제품에 대해서도 한국어 정확도의 독립 벤치마크를 찾지 못했다.**

【해석】 세 가지가 동시에 참이다:
1. **"글로벌은 한국어를 안 한다"는 우리 전제는 죽었다.** 이 문장을 근거로 한 전략은 전부 재검토 대상이다.
2. **그러나 "한국어를 목록에 넣었다"와 "한국어 회의를 실제로 처리한다"는 다르다.** Notion의 화자분리 결함이 그 증거다 — 지원 목록에는 있지만 **회의록으로서 못 쓴다.**
3. **우리는 2번을 주장할 근거를 아직 갖고 있지 않다.** 이것이 이 조사의 가장 불편한 결론이다.

⚠️ **가장 시급한 액션**: Read AI · Fireflies · tl;dv · Sembly · Krisp · Notion 6개 제품에 **동일한 한국어 회의 오디오**를 넣고 (a) 전사 WER (b) 화자분리 정확도 (c) 한영 코드스위칭 (d) 존댓말/직급 호칭 처리 (e) 액션아이템 담당자 정확도를 측정해야 한다. **이 벤치마크 없이는 한국어를 차별화로 말할 수 없다.** 우리가 이길 수도, 질 수도 있고, 어느 쪽인지 모르는 상태가 가장 위험하다.

---

## 14. 미확인 항목 (unverified)

### 14-1. 가격
- **tl;dv 유료 티어 전액** — `tldv.io/pricing`, `/pricing/`, `/pricing-plans/`, `www.tldv.io/pricing` 전 경로 404
- **Spinach 전 티어** — `spinach.ai/pricing`, `www.spinach.ai/pricing` JS 렌더링으로 본문 추출 실패. 2차 출처(Free / $2.90 per meeting hour / $19)만 존재
- **Supernormal Team·Business 실제 금액** — 페이지가 전 티어 $0 표시
- **Grain Business 플랜 금액** — 페이지에 미표기
- **Attention 전 티어** — 공개 가격 없음 (sales-led)
- **Notion 원화 표시가 정식 KRW 결제인지 지역 자동 현지화인지**
- **Granola Free의 "limited history" 정확 기간**
- **Notion AI 가격 변화 추이** (애드온 → 번들 전환 시점, 이전 금액)

### 14-2. 한국어
- **모든 제품의 한국어 전사 정확도 (독립 벤치마크 0건)** — 이 문서가 확인한 것은 "공식 지원 목록에 있는가"까지
- Fireflies 한국어 **요약** 품질 (자칭 90%+, 제3자 검증 없음)
- Circleback · Fellow · Spinach · Bluedot · Grain · Avoma · Supernormal · Attention의 한국어 지원 여부
- Read AI · Krisp · Sembly · tl;dv의 한국어 **화자분리** 지원 여부

### 14-3. 기능
- **승인 게이트 유무**: Fathom · Read AI · Notion · Krisp · Bluedot · Sembly · Avoma · Grain · tl;dv · Supernormal · Attention (공식 문서에 관련 서술 자체가 없음)
- **대면 회의 지원**: Fireflies · Fathom · Read AI · Sembly · tl;dv · Avoma
- **화자분리**: Granola · Fathom · Krisp · Bluedot · Sembly · tl;dv
- Fathom 개별 헬프 아티클 (help.fathom.video 컬렉션 목록까지만 접근)
- Read AI 승인/자동화 동작 상세 (support.read.ai 403)

### 14-4. 회사
- **투자유치·밸류·사용자 수**: Otter(투자), Fireflies, Fathom, Read AI, Circleback, Krisp, Sembly, Bluedot, tl;dv(사용자 수 자칭만), Attention — 전부 미확인
- Granola ARR
- Otter의 최근 라운드·밸류

### 14-5. 방법론 한계
- **WebSearch 예산 200회가 세션 시작 시점에 전량 소진**돼 있었다. 이 문서는 100% WebFetch(공식 URL 직접 지정)로 작성됐다. 따라서 **검색으로만 발견되는 신규 제품·최근 기사·커뮤니티 실사용 평가는 이 문서에 반영되지 않았다.**
- 봇 차단(403)으로 접근 실패한 헬프센터: help.otter.ai(전 경로), guide.fireflies.ai(전 경로), support.read.ai, krisp.ai/pricing 일부. 해당 항목은 refresh 문서의 기확인 【사실】로 대체했다.

---

## 15. 출처

### 15-1. 1차 출처 (제품사 공식)

**요금 페이지 (2026-08-01 전량 직접 확인)**
- Otter — https://otter.ai/pricing
- Fireflies — https://fireflies.ai/pricing
- Granola — https://www.granola.ai/pricing
- Fathom — https://fathom.ai/pricing (fathom.video에서 301)
- Read AI — https://www.read.ai/pricing
- Circleback — https://circleback.ai/pricing
- Notion — https://www.notion.com/pricing
- Krisp — https://krisp.ai/pricing/
- Avoma — https://www.avoma.com/pricing
- Grain — https://webflow.grain.co/pricing (grain.com/pricing에서 301)
- Sembly — https://www.sembly.ai/pricing/
- Bluedot — https://www.bluedothq.com/pricing
- Fellow — https://fellow.ai/pricing/ (fellow.app에서 301)
- Supernormal — https://www.supernormal.com/pricing

**공식 문서 · 헬프센터**
- Granola 다국어 — https://docs.granola.ai/help-center/customising-granola/multi-language.md
- Granola Spaces & Folders — https://docs.granola.ai/help-center/sharing/folders/spaces-and-folders.md
- Granola 연동 — https://docs.granola.ai/help-center/sharing/integrations/integrations-with-granola.md
- Granola MCP — https://docs.granola.ai/help-center/sharing/integrations/mcp.md
- Granola User Groups — https://docs.granola.ai/help-center/sharing/user-groups.md
- Notion AI 회의노트 — https://www.notion.com/help/ai-meeting-notes
- Circleback 헬프센터 — https://support.circleback.ai/
- Fathom 헬프센터 — https://help.fathom.video/

**제품 홈 · 블로그**
- Granola — https://www.granola.ai/ · https://www.granola.ai/blog
- Otter 블로그 — https://otter.ai/blog
- **Otter 결정 추적 (CQ1 핵심 근거)** — https://otter.ai/blog/best-decision-tracking-software
- Fireflies AI Apps — https://fireflies.ai/blog/fireflies-ai-apps
- Read AI — https://www.read.ai/
- Circleback — https://circleback.ai/
- tl;dv — https://tldv.io/
- Attention — https://www.attention.com/

### 15-2. 2차 출처

- TechCrunch (Granola Series C, 2026-03-25) — https://techcrunch.com/2026/03/25/granola-raises-125m-hits-1-5b-valuation-as-it-expands-from-meeting-notetaker-to-enterprise-ai-app/
- Spinach 가격 (공식 fetch 실패로 2차만) — 2026-07-25 [`../meeting-agents.md`](../meeting-agents.md) 기록

### 15-3. 내부 문서 (기확인 【사실】 인용)

- [`../2026-08-01-competitive-refresh.md`](../2026-08-01-competitive-refresh.md) §1-2, §4-1, §4-2, §4-3, §5-1, §5-2, §5-3 — Otter 언어 6종 · Fireflies ko/ko-KR · Fathom 요약 한국어 제외 · Granola 데스크톱 미지원 · Read AI 한국어 3계층(2025-02-17) · Circleback automations 18문서 approval 부재 · Spinach 승인 게이트 원문 · Otter for Desktop(2026-04) · MS Facilitator "Accept to sync" · Zoom ZoomMate 자율 실행
- [`../meeting-agents.md`](../meeting-agents.md) — 실행 계층 스펙트럼 원안
- [`../global-notetakers.md`](../global-notetakers.md) (2026-07-25) — 이 문서가 대체함
