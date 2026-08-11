# 경쟁 분석 — Google (Meet + Gemini + Workspace)

조사일: 2026-08-01 · 조사자: 리서치 에이전트 · 분류: 플랫폼 번들 위협 (1순위)

> **조사 방법 한계**: 본 조사는 WebSearch 예산 소진으로 **1차 출처(Google 공식 도메인) WebFetch 직접 조회만으로** 수행했다. 따라서 Google이 공식 채널에 게시하지 않은 항목(시장 점유율, 애널리스트 추정, 국내 도입 사례 등)은 대부분 "미확인"으로 남는다. 반대로 여기 기재된 사실은 **거의 전부 Google 1차 출처로 직접 확인**된 것이라 신뢰도는 높다.

---

## 0. 한 줄 요약 — 우리에게 무엇인가

**Google은 "회의 노트"를 독립 제품이 아니라 Workspace 좌석에 무료로 딸려오는 기본 기능으로 만들어 시장의 바닥 가격을 0원으로 끌어내렸고(월 1억 1천만 명 사용, 전년 대비 8.5배 성장), 한국어 노트 생성까지 이미 지원한다. 그러나 결정을 구조화하는 `Decisions` 섹션은 **영어 전용**이고, Workspace Studio에는 **사람의 승인·검토 스텝이 문서상 존재하지 않으며**, 산출물은 여전히 회의 단위 Google Doc에 머문다 — 우리의 생존 공간은 "한국어 결정 구조화 + 승인 기반 외부 실행"이라는 좁고 명확한 틈이다.**

핵심 수치 하나로 요약하면: **지난달 1억 1천만 명의 회의 참석자가 Google의 AI 노트를 썼다. 전년 대비 8.5배.** ([Cloud Next '26, 2026-04-23](https://workspace.google.com/blog/product-announcements/10-more-announcements-workspace-at-next-2026))

---

## 1. 회사·제품 개요

### 1.1 Workspace 규모 (공식 수치)

| 지표 | 수치 | 시점 | 출처 |
|---|---|---|---|
| Workspace 전체 사용자 | **30억 명 (3 billion users)** | 2026-04-23 | [Cloud Next '26 발표](https://workspace.google.com/blog/product-announcements/10-more-announcements-workspace-at-next-2026) |
| Workspace 고객사 수 | **1,300만+ (13 million+ customers)** | 2026-04-23 | [동일](https://workspace.google.com/blog/product-announcements/10-more-announcements-workspace-at-next-2026) |
| **Meet AI 노트 월간 참석자** | **1억 1천만 명 (110 million attendees)** | 2026-03 기준(발표 시점 "last month") | [동일](https://workspace.google.com/blog/product-announcements/10-more-announcements-workspace-at-next-2026) |
| **Meet AI 노트 전년 대비 성장** | **8.5배 (8.5x growth year-over-year)** | 2026-04-23 | [동일](https://workspace.google.com/blog/product-announcements/10-more-announcements-workspace-at-next-2026) |
| Google Vids 월간 활성 사용자 | 700만+ | 2026-04-23 | [동일](https://workspace.google.com/blog/product-announcements/10-more-announcements-workspace-at-next-2026) |

> "30억 사용자 / 1,300만 고객사"는 Google이 공식 블로그에서 직접 밝힌 숫자다. 다만 **"유료 좌석(paid seats)" 수는 Google이 공개하지 않는다** — 30억은 무료 Gmail 계정을 포함한 수치이며 유료 좌석과 구분해서 읽어야 한다.

### 1.2 미확인 항목 (본 절)

- **Workspace 유료 좌석(paid seats) 정확한 수** — **미확인 (unverified)**. Alphabet 실적발표(abc.xyz)는 WebFetch로 본문 데이터를 얻지 못했고(투자자 페이지가 JS 렌더링), Google은 Workspace 유료 좌석을 별도 세그먼트로 공시하지 않는다. Alphabet 손익계산서상 Workspace 매출은 "Google subscriptions, platforms, and devices" 항목에 YouTube·Google One과 합산되어 들어간다(구조상 사실이나, 2026 분기 수치는 미확인).
- **Gemini 앱 MAU 공식 수치** — **미확인 (unverified)**. [blog.google/products/gemini](https://blog.google/products/gemini/) 및 Cloud Next '26 발표문 어디에도 2026년 기준 MAU 수치가 게시되어 있지 않았다.

### 1.3 우리 관점의 해석

경쟁 분석에서 중요한 건 30억이 아니라 **1억 1천만**이다. 이건 "Workspace를 쓰는 사람 수"가 아니라 **"이미 AI 회의 노트를 실제로 써본 사람 수"**다. 즉 한국 시장의 잠재 고객 상당수가 **이미 무료로 AI 회의록을 경험했거나, 곧 경험한다**는 뜻이고, 우리의 세일즈 첫 문장은 "AI로 회의록을 만들어 드립니다"가 될 수 없다는 뜻이다.

---

## 2. 제품 라인업과 회의 AI의 위치

Google의 회의 AI는 단일 제품이 아니라 **5개 레이어에 분산**되어 있다. 각 레이어가 별도로 발표·롤아웃되기 때문에 "Gemini가 회의록을 한다"는 한 문장으로는 위협을 제대로 못 읽는다.

```mermaid
graph TB
    subgraph capture["① 캡처 레이어"]
        MEET["Google Meet<br/>온라인 회의"]
        INPERSON["대면 회의 노트<br/>(Android 기기 근처 배치)<br/>Beta"]
        THIRD["Zoom / Teams 회의<br/>(Meet 홈에서 시작)<br/>2026-04 발표"]
    end

    subgraph generate["② 생성 레이어 — Gemini"]
        NOTES["Take notes for me<br/>8개 언어 · 한국어 O"]
        SECT["노트 4섹션<br/>Summary / Decisions<br/>Next steps / Details"]
        SHOT["Visual screenshots<br/>Q3 2026 GA 예정"]
    end

    subgraph store["③ 저장·정리 레이어"]
        DOC["Google Doc<br/>회의 1건 = 문서 1건"]
        DRIVE["Google Drive<br/>회의별 하위폴더 자동생성<br/>2026-07-22"]
        HOME["Meet 홈 허브<br/>과거 회의 자료 모아보기<br/>2026-07-21"]
    end

    subgraph knowledge["④ 지식화 레이어"]
        PROJ["Drive Projects<br/>파일·폴더 큐레이션<br/>= 상시 최신 지식베이스<br/>GA 2026-04-22"]
        NB["Gemini Notebook<br/>(구 NotebookLM)<br/>리브랜드 2026-07-16"]
        ASKD["Ask Gemini in Drive<br/>+ Gmail 소스 2026-06-03"]
    end

    subgraph act["⑤ 실행 레이어"]
        STUDIO["Workspace Studio<br/>워크플로 자동화<br/>2025-12-03 출시"]
        TRIG["Meet starter step<br/>'When meeting outputs are ready'<br/>최대 100개 회의 · 2026-05-06"]
        LOOP["Repeat for each<br/>2026-06-02"]
        EXT["3rd-party 연동<br/>Asana / Jira / Salesforce"]
    end

    WI["Workspace Intelligence<br/>2026-04-23 · 전 레이어를 잇는<br/>시맨틱 이해 레이어"]

    MEET --> NOTES
    INPERSON --> NOTES
    THIRD --> NOTES
    NOTES --> SECT
    SECT --> DOC
    SHOT --> DOC
    DOC --> DRIVE
    DRIVE --> HOME
    DRIVE --> PROJ
    DOC --> NB
    PROJ --> ASKD
    DOC --> TRIG
    TRIG --> STUDIO
    STUDIO --> LOOP
    STUDIO --> EXT

    WI -.->|시맨틱 연결| generate
    WI -.->|시맨틱 연결| knowledge
    WI -.->|시맨틱 연결| act

    style SECT fill:#ffe0e0
    style STUDIO fill:#e0f0ff
    style PROJ fill:#e0ffe0
    style WI fill:#fff4d0
```

### 2.1 레이어별 성숙도 판정

| 레이어 | 성숙도 | 한국어 | 우리에게 주는 압력 |
|---|---|---|---|
| ① 캡처 | 온라인 GA / 대면·3rd-party **Beta** | 해당 없음 | **중** — 봇 없는 캡처 우위가 2026년 내 소멸 가능 |
| ② 생성 | **GA, 대규모 채택** | **한국어 O** | **최상** — 기본 요약 시장은 사실상 종료 |
| ③ 저장 | GA (2026-07 대폭 강화) | 해당 없음 | **상** — "자료가 흩어진다"는 우리의 문제 정의를 Google이 직접 해결 중 |
| ④ 지식화 | GA (Drive Projects) | 29개 언어 중 포함 추정 | **중** — 단 회의 결정의 *변경 이력*은 다루지 않음 |
| ⑤ 실행 | GA (Studio) | UI 한국어 O (2026-05-07) | **중하** — **승인 스텝 부재**가 우리의 핵심 방어선 |

---

## 3. 기능 상세

각 기능마다 [동작 / GA·beta / 한국어 지원 / 제약 / 출처URL].

### 3.1 회의 노트 생성 (핵심)

| 기능 | 동작 | 상태 | 한국어 | 제약 | 출처 |
|---|---|---|---|---|---|
| **Take notes for me** | 회의 중 Gemini가 자동으로 노트 생성 → Google Doc 산출 | **GA** | **O** (8개 언어: English, French, German, Italian, Japanese, **Korean**, Portuguese, Spanish) | 회의당 **1개 언어만**. 권장 길이 15분~최대 8시간 | [지원문서](https://support.google.com/meet/answer/14754931) · [한국어 추가 2025-03-12](https://workspaceupdates.googleblog.com/2025/03/more-languages-for-take-notes-for-me-in-google-meet.html) |
| **Summary 섹션** | 주요 주제 개요 | GA | O | — | [지원문서](https://support.google.com/meet/answer/14754931) |
| **Decisions 섹션** | 결정 사항을 4상태로 추적: **Aligned / Needs further discussion / Disagreed / Shelved** | 2026-04-30 발표 | **X — 영어 전용** | 원문: *"The Decisions section will initially be available in English only"* | [2026-04-30](https://workspaceupdates.googleblog.com/2026/04/new-ways-to-customize-ai-generated-meeting-notes.html) |
| **Next steps 섹션** | 실행 항목과 배정된 태스크 나열 ("lists the actionable items and assigned tasks") | GA | **O** (한국어 2025-08-07) | 문서 내 텍스트일 뿐, 외부 태스크 시스템 연동은 문서에 없음 | [2025-08-07](https://workspaceupdates.googleblog.com/2025/08/more-languages-suggested-next-steps-take-notes-google-meet-gemini.html) |
| **Details 섹션** | 상세 논의 내용 | GA | O | — | [지원문서](https://support.google.com/meet/answer/14754931) |
| **섹션 개별 on/off** | 회의 중에 4개 섹션을 각각 켜고 끔 | Beta (2026-04-30 발표) | 섹션별 상이 | *"Section customization and screenshots restricted to Beta users"* | [2026-04-30](https://workspaceupdates.googleblog.com/2026/04/new-ways-to-customize-ai-generated-meeting-notes.html) |
| **Visual screenshots** | 발표된 슬라이드·다이어그램·차트를 노트 문서에 자동 캡처 삽입 | **Beta → Q3 2026 GA 예정** (2026-07-27 예고) | 언어 제약 명시 없음 | 관리자가 "항상 허용(기본값)" 또는 "녹화 시에만" 선택 | [2026-07-27](https://workspaceupdates.googleblog.com/2026/07/visual-screenshots-in-google-meet-meeting-notes-will-soon-be-generally-available-pre-configure-admin-settings-in-advance.html) |

### 3.2 캡처 범위 확장

| 기능 | 동작 | 상태 | 한국어 | 제약 | 출처 |
|---|---|---|---|---|---|
| **대면 회의 노트** | Android 폰/태블릿을 회의 자리에 두면 Gemini가 대면 대화를 노트화 | **Beta 전용** — *"This feature is only available to Beta users."* | Take notes for me와 동일 언어(한국어 포함) | 주최자가 해당 기능 포함 에디션 보유 필요 · 관리자 활성화 필요 · 권장 최소 15분 · Smart feature control 활성화 필요 · **회의당 1개 언어** | [지원문서](https://support.google.com/meet/answer/17020724) |
| **Zoom/Teams 등 타 플랫폼 회의 노트** | Meet 홈 화면에서 시작 · *"Regardless of whether your meeting is in-person, or hosted on another provider like Zoom or Teams"* | 2026-04-23 발표 (Cloud Next '26) · **롤아웃 완료 여부 미확인** | 미확인 | 상세 제약 미공개 | [Cloud Next '26](https://workspace.google.com/blog/product-announcements/10-more-announcements-workspace-at-next-2026) |
| **자동 언어 감지** | 실제 발화 언어를 감지, 회의 언어 설정과 불일치 시 화면에 nudge 표시 → 클릭하면 올바른 언어로 회의 산출물 재생성 | GA (2026-03-26) | **O** (8개 언어 동일) | **다국어 혼용 회의는 여전히 미지원** — 언어를 "전환"할 뿐 동시 처리 아님 | [2026-03-26](https://workspaceupdates.googleblog.com/2026/03/ensure-accurate-meeting-records-with-automatic-language-detection-in-Google-Meet.html) |
| **음성 실시간 번역** | Meet 통화 중 양방향 음성 번역 (모바일 확대 2026-04-08) | GA (모바일) | **X — 한국어 미지원** | 영어 ↔ 스페인어/프랑스어/독일어/포르투갈어/이탈리아어만 | [Google Meet 라벨 아카이브](https://workspaceupdates.googleblog.com/search/label/Google%20Meet) |

### 3.3 산출물 저장·탐색

| 기능 | 동작 | 상태 | 한국어 | 제약 | 출처 |
|---|---|---|---|---|---|
| **Drive 회의별 자동 정리** | 주최자 My Drive에 "Google Meet" 폴더 생성 → **회의별 하위폴더**에 노트·전사·녹화 저장. 반복 회의는 하나의 폴더 공유. 파일 접근 권한 있는 참석자에게도 자신의 "Google Meet" 폴더에 바로가기 제공 | **GA** — Rapid 2026-07-22 / Scheduled 2026-07-30 | 해당 없음 | 없음 — **"all Google Workspace customers"** (에디션 제약 없음) | [2026-07-22](https://workspaceupdates.googleblog.com/2026/07/google-meet-now-organizes-your-meeting-notes-transcripts-and-recordings-in-your-Google-Drive.html) |
| **Meet 홈 허브** | 새 Meet 홈페이지에서 예정 회의 안건·첨부 + **과거 회의의 노트·녹화·전사 모아보기**. 주/월 네비게이터 제공. 원문: *"Find meeting notes, recordings, and transcripts from past meetings without digging through your inbox or Drive."* | **GA** — Rapid 2026-07-21 / Scheduled 2026-08-17 | 미확인 | Google Meet 회의만 언급 — Zoom/Teams·대면 회의 포함 여부 **미확인** · 전 Workspace 고객 + Workspace Individual | [2026-07-21](https://workspaceupdates.googleblog.com/2026/07/a-centralized-hub-for-meeting-resources-on-the-new-Google-Meet-homepage.html) |
| **Ask Gemini in Meet** | Meet 웹에서 Gemini 질의 접근성 개선 | GA (2026-05-27) | 미확인 | — | [2026-05-27](https://workspaceupdates.googleblog.com/2026/05/ask-gemini-in-google-meet-is-becoming-more-easily-accessible-on-web.html) |

### 3.4 지식화 레이어

| 기능 | 동작 | 상태 | 한국어 | 제약 | 출처 |
|---|---|---|---|---|---|
| **Drive Projects** | *"curate related files and folders into a central, always up-to-date, and shared knowledge base"* — 관련 파일·폴더를 상시 최신 공유 지식베이스로 큐레이션 | **GA** — Rapid 2026-04-22 / Scheduled 2026-05-06 | **29개 언어** (영어 우선 → 28개 언어 Rapid 2026-05-06 / Scheduled 2026-05-26). 한국어 개별 확인 **미확인** | 대상: Business Standard/Plus, Enterprise Standard/Plus, 소비자 AI Pro/Ultra, Education AI Pro. **회의 노트를 소스로 쓸 수 있는지는 발표문에 언급 없음** | [2026-04-22](https://workspaceupdates.googleblog.com/2026/04/ask-gemini-in-drive-now-generally-available.html) |
| **Gmail을 Ask Gemini in Drive 소스로** | Drive 질의에 Gmail 내용 포함 | GA (2026-06-03) | 미확인 | — | [2026-06-03](https://workspaceupdates.googleblog.com/2026/06/gmail-as-source-in-ask-gemini-in-drive-now-generally-available.html) |
| **Gemini Notebook (구 NotebookLM)** | 리브랜드. *"the new name reflects how it will evolve to do more across the Google ecosystem."* 독립 리서치 도구로 유지, 로고 변경 | 롤아웃 2026-07-16~ (15일 이상 소요) | 발표문에 한국어 언급 없음 — **미확인** | 기능 변경 사항은 발표문에 명시되지 않음. 전 Workspace 고객 + Individual + 개인 Google 계정 | [2026-07-16](https://workspaceupdates.googleblog.com/2026/07/notebooklm-now-gemini-notebook.html) |
| **NotebookLM Drive 자동 동기화** | Drive 파일 자동 동기화 | 2026-05 | 미확인 | — | [2026-05 아카이브](https://workspaceupdates.googleblog.com/2026/05/) |

### 3.5 실행 레이어 — Workspace Studio

| 기능 | 동작 | 상태 | 한국어 | 제약 | 출처 |
|---|---|---|---|---|---|
| **Workspace Studio 출시** | AI 에이전트 생성, Gemini 통합, 3rd-party 앱 연결, webhook, Apps Script 커스텀 스텝 | GA (2025-12-03) | 출시 시점 영어 | — | [Workspace Studio 라벨](https://workspaceupdates.googleblog.com/search/label/Workspace%20Studio) |
| **Meet starter step** | 트리거 *"When meeting outputs are ready"* (전사 또는 Notes by Gemini 준비 완료 시) · **플로우당 최대 100개 회의 지정** (기존 1개) | GA (2026-05-06) | — | 최대 100개 회의 | [2026-05-06](https://workspaceupdates.googleblog.com/2026/05/improvements-to-meet-starter-step-and-Calendar-time-blocking-capabilities-in-Google-Workspace-Studio.html) |
| **Repeat for each** | 리스트·Sheets 행을 순회. 발표문 예시에 **"회의 노트로부터 태스크 생성"** 언급 | GA (2026-06-02) | — | — | [Workspace Studio 라벨](https://workspaceupdates.googleblog.com/search/label/Workspace%20Studio) |
| **Studio UI 다국어** | 프랑스어·독일어·이탈리아어·일본어·**한국어**·포르투갈어·스페인어 지원 | GA (2026-05-07) | **O** | — | [Workspace Studio 라벨](https://workspaceupdates.googleblog.com/search/label/Workspace%20Studio) |
| **Ask a Gem 스텝** | 비공개 Gem에 프롬프트 전송 (Drive 기반 지식베이스 활용 요약 자동화) | GA (2026-04-22) | 미확인 | — | [Workspace Studio 라벨](https://workspaceupdates.googleblog.com/search/label/Workspace%20Studio) |
| **Ask NotebookLM 스텝** | 노트북 지식에 근거한 응답 생성 | GA (2026-05-12) | 미확인 | — | [Workspace Studio 라벨](https://workspaceupdates.googleblog.com/search/label/Workspace%20Studio) |
| **관리자 세분화 제어** | 서비스별·개별 스텝/스타터 활성화·비활성화, 도메인/OU/그룹 단위 | GA (2026-05-27) | — | — | [Workspace Studio 라벨](https://workspaceupdates.googleblog.com/search/label/Workspace%20Studio) |
| **Skills (에이전틱 자동화)** | 자동화 스킬을 만들고 팀 간 공유, Gemini in Workspace에서 호출 (예: 인보이스 검토 자동화) | 2026-04-23 발표 | 미확인 | — | [Cloud Next '26](https://workspace.google.com/blog/product-announcements/10-more-announcements-workspace-at-next-2026) |
| **사람의 승인/검토 스텝** | — | **문서상 부재** | — | **Workspace Studio 관련 7건의 공식 업데이트 전수 확인 결과, human approval / review / confirmation 스텝은 어디에도 문서화되어 있지 않음** | [Workspace Studio 라벨 전수](https://workspaceupdates.googleblog.com/search/label/Workspace%20Studio) |

### 3.6 거버넌스·관리자 제어

| 기능 | 동작 | 상태 | 제약 | 출처 |
|---|---|---|---|---|
| **참석자 3명 이상 자동노트 옵션** | 관리자 설정에 3번째 선택지 추가: ①비활성 ②전체 회의 활성 ③**3명 이상 회의만 활성**. 최종 사용자도 동일 옵션 선택 가능 | 관리자 설정 롤아웃 ~2026-08-03 · **최종 사용자 경험 2026-09-21 발효** | 기본값 차등 (아래) | [2026-07-16](https://workspaceupdates.googleblog.com/2026/07/new-google-meet-take-notes-for-me-settings-for-admins-and-end-users.html) |
| **기본값 차등** | **Business Standard/Plus → ON by default** · **Enterprise Standard/Plus, Frontline Plus, Google AI Pro for Education → OFF by default** | 2026-09-21 발효 | 대기업일수록 기본 OFF (프라이버시 민감도 반영) | [동일](https://workspaceupdates.googleblog.com/2026/07/new-google-meet-take-notes-for-me-settings-for-admins-and-end-users.html) |
| **에이전트 거버넌스 제어** | AI control center, 에이전트 관리, Studio 제어 — 에이전트 데이터 접근 모니터링·감사 | 2026-04-23 발표 | — | [Cloud Next '26](https://workspace.google.com/blog/product-announcements/10-more-announcements-workspace-at-next-2026) |
| **주권 제어·클라이언트 측 암호화** | 데이터 처리·저장을 미국·EU로 고정 (독일·인도 추후). CSE로 모든 에이전트의 접근 거부 가능 | 2026-04-23 발표 | **한국 리전 언급 없음** | [Cloud Next '26](https://workspace.google.com/blog/product-announcements/10-more-announcements-workspace-at-next-2026) |
| **AI 노트 명시적 동의 요구** | Take Notes with Gemini·녹화·전사에 명시적 동의 요구 | Meet 라벨 인덱스에 2026-05-05자로 표기되나 **개별 포스트 본문 확인 실패 — 미확인 (unverified)** | — | [Google Meet 라벨](https://workspaceupdates.googleblog.com/search/label/Google%20Meet) |

### 3.7 **Take notes for me 자격 에디션** (가장 중요한 표)

두 개의 공식 발표문에서 교차 확인된 자격 에디션 목록:

| 에디션 | AI 노트 포함 | 근거 |
|---|---|---|
| Business **Starter** ($7) | **X — 미포함** | 자격 목록에 없음 ([2026-07-16](https://workspaceupdates.googleblog.com/2026/07/new-google-meet-take-notes-for-me-settings-for-admins-and-end-users.html), [2026-03-26](https://workspaceupdates.googleblog.com/2026/03/ensure-accurate-meeting-records-with-automatic-language-detection-in-Google-Meet.html)) |
| Business **Standard** ($14) | **O** (기본 ON) | 동일 |
| Business **Plus** ($22) | **O** (기본 ON) | 동일 |
| Enterprise **Standard** | **O** (기본 OFF) | 동일 |
| Enterprise **Plus** | **O** (기본 OFF) | 동일 |
| **Frontline Plus** | **O** (기본 OFF) | 동일 |
| **Google AI Pro for Education** (애드온) | **O** (기본 OFF) | 동일 |
| 소비자 **Google AI Pro / Ultra** | **O** | [2026-03-26](https://workspaceupdates.googleblog.com/2026/03/ensure-accurate-meeting-records-with-automatic-language-detection-in-Google-Meet.html) |

> **전략적 함의**: 최저가 티어(Business Starter, $7)에는 AI 노트가 **없다**. 즉 "Google을 쓰니까 공짜"가 성립하는 최소 지출은 **사용자당 월 $14**이다. 소규모 한국 스타트업이 Starter를 쓰고 있다면 우리에게 여전히 진입 여지가 있다.

---

## 4. 가격

### 4.1 Google Workspace 티어 (미국 달러 정가, 사용자당 월)

| 티어 | 정가 | 프로모션가 (최초 12개월, 최초 20 사용자) | AI 회의 노트 |
|---|---|---|---|
| Business Starter | **$7.00** | $6.30 (10% 할인) | **X** |
| Business Standard | **$14.00** | $12.60 (10% 할인) | **O** |
| Business Plus | **$22.00** | 할인 표기 없음 | **O** |
| Enterprise | **비공개 — "Let's talk" / "문의하기"** | — | O |

출처: [workspace.google.com/pricing.html](https://workspace.google.com/pricing.html) · 기능 매트릭스 [support.google.com/docs/answer/13952129](https://support.google.com/docs/answer/13952129) · 한국어 페이지 [workspace.google.com/intl/ko_kr/pricing.html](https://workspace.google.com/intl/ko_kr/pricing.html)

**연간 약정**: 한국어 페이지에 "연간 요금제(1년 약정 시 16% 할인)" 표기 확인. 출처: [ko_kr pricing](https://workspace.google.com/intl/ko_kr/pricing.html)

### 4.2 한국 원화 가격 — **Workspace는 원화 표기 없음**

> **중요 발견**: `workspace.google.com/intl/ko_kr/pricing.html` (한국어 로케일 페이지)를 직접 조회한 결과, **UI 문구는 한국어("문의하기", "10% 할인", "사용자당(월)")인데 금액은 전부 USD로 표기**되어 있었다. `$6.30 USD`, `$12.60 USD`, `$22/사용자당(월)` 형태. **원화 정가는 게시되어 있지 않다.**
>
> 출처: [workspace.google.com/intl/ko_kr/pricing.html](https://workspace.google.com/intl/ko_kr/pricing.html)

이건 우리에게 **작지만 실질적인 세일즈 레버**다. 한국 중소기업 구매 담당자 관점에서 Workspace는 "달러 결제 + 환율 변동 + 부가세 별도 계산"이라는 마찰이 있고, 우리는 원화 정가로 견적을 낼 수 있다.

### 4.3 개인 구독 (Google One / Google AI) — **원화 표기 있으나 소스 간 불일치**

두 개의 공식 Google 도메인이 **서로 다른 원화 가격과 다른 용량**을 표시한다. 조사일 기준 어느 쪽이 정본인지 확정 불가.

| 플랜 | `one.google.com/about/plans` | `gemini.google/subscriptions` |
|---|---|---|
| 무료 | 15GB | ₩0 / 15GB / Gemini 3.6 Flash |
| Basic (100GB) | **₩2,400/월** | 표기 없음 |
| **Google AI Plus** | **₩11,900/월 · 2TB** | **₩7,500/월 · 400GB** |
| **Google AI Pro** | **₩29,000/월 · 5TB** | **₩119,000/월(표기) · 5TB** |
| **Google AI Ultra** | **목록에 없음** | ₩119,000/월(5x) 또는 ₩300,000/월(20x) · 20TB+ |

출처: [one.google.com/about/plans](https://one.google.com/about/plans) · [gemini.google/subscriptions](https://gemini.google/subscriptions/)

> **판정: 원화 정가 미확정 (unverified).** 두 소스가 AI Plus에서 용량(2TB vs 400GB)과 가격(₩11,900 vs ₩7,500) 모두 다르고, AI Pro는 4배 이상 차이(₩29,000 vs ₩119,000)가 난다. ₩119,000은 Ultra 가격대와 겹쳐 스크레이핑 오독 가능성이 높다. **비교표·제안서에 인용하지 말 것.** 확정하려면 한국 IP에서 로그인 상태로 결제 화면 직접 확인이 필요하다.
>
> 다만 **확실한 것 하나**: `one.google.com` 기준 **Google AI Pro = ₩29,000/월**이면, 여기에 **한국어 Meet AI 노트가 포함**된다([2026-03-26 발표](https://workspaceupdates.googleblog.com/2026/03/ensure-accurate-meeting-records-with-automatic-language-detection-in-Google-Meet.html)의 자격 목록에 소비자 AI Pro 포함). 즉 **개인 사용자는 월 3만 원 남짓으로 한국어 AI 회의록을 쓸 수 있다**는 것이 우리 개인/소규모 요금제의 가격 천장이다.

### 4.4 우리 가격 전략에 주는 제약

```mermaid
graph LR
    A["Business Starter $7<br/>AI 노트 없음"] -->|"우리 진입 가능 구간"| B["여기가 우리 시장"]
    C["Business Standard $14<br/>AI 노트 포함"] -->|"기본 요약은 무료로 인식"| D["차별화 없으면 지불의사 0"]
    E["개인 Google AI Pro<br/>약 ₩29,000/월"] -->|"개인 요금제 가격 천장"| F["우리 개인 플랜은<br/>이 아래이거나<br/>명확히 다른 가치"]

    style B fill:#d0ffd0
    style D fill:#ffd0d0
    style F fill:#ffe8d0
```

---

## 5. 한국어·한국 시장 대응

### 5.1 한국어 지원 현황 (기능별)

| 항목 | 한국어 | 확정 시점 | 출처 |
|---|---|---|---|
| Take notes for me (노트 본문) | **O** | 2025-03-12 | [workspaceupdates](https://workspaceupdates.googleblog.com/2025/03/more-languages-for-take-notes-for-me-in-google-meet.html) |
| Suggested next steps | **O** | 2025-08-07 | [workspaceupdates](https://workspaceupdates.googleblog.com/2025/08/more-languages-suggested-next-steps-take-notes-google-meet-gemini.html) |
| **Decisions 섹션** | **X — 영어 전용** | 2026-04-30 발표 시점 기준 | [workspaceupdates](https://workspaceupdates.googleblog.com/2026/04/new-ways-to-customize-ai-generated-meeting-notes.html) |
| 자동 언어 감지 | **O** | 2026-03-26 | [workspaceupdates](https://workspaceupdates.googleblog.com/2026/03/ensure-accurate-meeting-records-with-automatic-language-detection-in-Google-Meet.html) |
| 대면 회의 노트 | **O** (Take notes for me와 동일 언어) | Beta | [support](https://support.google.com/meet/answer/17020724) |
| **음성 실시간 번역** | **X — 미지원** | 2026-04-08 모바일 확대 시점에도 미포함 | [Meet 라벨](https://workspaceupdates.googleblog.com/search/label/Google%20Meet) |
| Workspace Studio UI | **O** | 2026-05-07 | [Studio 라벨](https://workspaceupdates.googleblog.com/search/label/Workspace%20Studio) |
| Drive Projects | 29개 언어 중 포함 추정 — **개별 미확인** | 2026-05-06~26 | [workspaceupdates](https://workspaceupdates.googleblog.com/2026/04/ask-gemini-in-drive-now-generally-available.html) |
| Gemini Notebook | **미확인** | — | [workspaceupdates](https://workspaceupdates.googleblog.com/2026/07/notebooklm-now-gemini-notebook.html) |

### 5.2 결정적 비대칭 — **Decisions 섹션의 언어 격차**

이것이 이번 조사의 **가장 중요한 단일 발견**이다.

Google은 2026-04-30에 회의 노트를 4개 섹션으로 나누고 그중 `Decisions` 섹션에서 결정을 **Aligned / Needs further discussion / Disagreed / Shelved** 4상태로 추적하기 시작했다. 이건 우리가 "D1 결정 1급 객체화"라고 부르는 방향과 정확히 같은 방향이다.

그런데 발표문은 명시한다:

> *"The Decisions section will initially be available in English only"*
> — [workspaceupdates.googleblog.com, 2026-04-30](https://workspaceupdates.googleblog.com/2026/04/new-ways-to-customize-ai-generated-meeting-notes.html)

즉 **2026-08-01 현재, 한국어 회의에서 Google이 제공하는 결정 구조화는 존재하지 않는다.** 한국어 사용자는 Summary / Next steps / Details 3개 섹션만 받는다.

이 격차의 예상 수명을 추정할 근거는 다음과 같다:
- Take notes for me 본문: 영어 → 한국어까지 약 **1년** (2024년 GA → 2025-03 한국어)
- Suggested next steps: 한국어까지 **약 5개월 추가** (2025-03 → 2025-08)
- 자동 언어 감지: 처음부터 8개 언어 동시 (2026-03-26)

Google의 한국어 확장 리드타임이 짧아지는 추세이므로, **Decisions 한국어 지원은 2026년 하반기~2027년 상반기 도래를 가정해야 한다.** (추정이며 공식 로드맵 **미확인**)

### 5.3 한국 시장 대응 — 확인된 것과 못 한 것

| 항목 | 결과 |
|---|---|
| 한국 Workspace 시장 점유율 | **미확인 (unverified)** — Google이 국가별 점유율을 공시하지 않음. WebSearch 예산 소진으로 2차 출처(가트너·시장조사기관) 확인 불가 |
| 한국 도입 사례 | **부분 확인** — [workspace.google.com/intl/ko_kr/customers](https://workspace.google.com/intl/ko_kr/customers/) 고객 로고 섹션에 **대한항공(Korean Air)** 확인. 도입 규모·상세 케이스스터디는 미확인 |
| 원화 결제 | **Workspace는 원화 정가 미게시** (4.2 참조) |
| 데이터 주권 | 2026-04-23 발표 주권 제어는 **미국·EU만**, 독일·인도 추후. **한국 리전 언급 없음** ([Cloud Next '26](https://workspace.google.com/blog/product-announcements/10-more-announcements-workspace-at-next-2026)) |
| 한국 특화 워크플로 (카카오워크·잔디·Jira/GitHub 한국 팀 관행) | Google 공식 자료에 언급 없음 — **공백** |

> **한국 시장 관점 요약**: Google의 한국 대응은 "**언어는 되는데 시장은 안 하는**" 형태다. 한국어 노트 생성은 되지만, 원화 가격표도 없고, 한국 데이터 리전도 없고, 한국 도입 사례도 거의 노출하지 않는다. 이건 Google이 한국을 **로컬라이제이션 대상**으로는 보되 **로컬 세일즈·컴플라이언스 대상**으로는 우선순위를 낮게 둔다는 신호로 읽힌다 — 우리가 파고들 틈이다.

---

## 6. 최근 12개월 변화 타임라인 (2025-08 ~ 2026-08)

| 날짜 | 변화 | 레이어 | 우리에게 주는 의미 | 출처 |
|---|---|---|---|---|
| 2025-08-07 | Suggested next steps **한국어** 지원 | 생성 | 한국어 액션아이템 추출 무료화 | [링크](https://workspaceupdates.googleblog.com/2025/08/more-languages-suggested-next-steps-take-notes-google-meet-gemini.html) |
| 2025-12-03 | **Workspace Studio 출시** — AI 에이전트, 3rd-party 연결, webhook, Apps Script | 실행 | Google의 실행 레이어 진입 | [Studio 라벨](https://workspaceupdates.googleblog.com/search/label/Workspace%20Studio) |
| 2026-03-26 | **자동 언어 감지** (8개 언어, 한국어 포함) | 캡처 | 언어 설정 실수로 인한 노트 실패 해소 | [링크](https://workspaceupdates.googleblog.com/2026/03/ensure-accurate-meeting-records-with-automatic-language-detection-in-Google-Meet.html) |
| 2026-04-08 | 음성 실시간 번역 모바일 확대 (**한국어 제외**) | 캡처 | 한국어는 여전히 후순위 | [Meet 라벨](https://workspaceupdates.googleblog.com/search/label/Google%20Meet) |
| 2026-04-22 | **Drive Projects GA** — 상시 최신 공유 지식베이스 | 지식화 | "프로젝트 기억" 방향으로 Google 진입 | [링크](https://workspaceupdates.googleblog.com/2026/04/ask-gemini-in-drive-now-generally-available.html) |
| 2026-04-22 | Studio **Ask a Gem** 스텝 | 실행 | — | [Studio 라벨](https://workspaceupdates.googleblog.com/search/label/Workspace%20Studio) |
| 2026-04-23 | **Workspace Intelligence 발표** — 전 레이어 시맨틱 이해 | 전 레이어 | 개별 기능 → 통합 플랫폼 전환 선언 | [링크](https://workspace.google.com/blog/product-announcements/introducing-workspace-intelligence) |
| 2026-04-23 | **Cloud Next '26** — 대면·Zoom·Teams 회의 노트 확대 발표 · **1.1억 참석자 / 8.5배 성장** 공개 · Skills · 에이전트 거버넌스 · 주권 제어 · Workspace MCP Server (preview) | 캡처·실행 | **봇 없는 캡처 우위 소멸 예고 + 채택 규모 공개** | [링크](https://workspace.google.com/blog/product-announcements/10-more-announcements-workspace-at-next-2026) |
| **2026-04-30** | **노트 4섹션화 + Decisions 섹션 도입** (Aligned/Needs further discussion/Disagreed/Shelved) — **영어 전용** | 생성 | **우리 D1과 정면 수렴. 단 한국어 공백 유지** | [링크](https://workspaceupdates.googleblog.com/2026/04/new-ways-to-customize-ai-generated-meeting-notes.html) |
| 2026-05-05 | Take Notes/녹화/전사 **명시적 동의 요구** (라벨 인덱스 표기, 본문 미확인) | 거버넌스 | 프라이버시 마찰 증가 = 우리 기회 | [Meet 라벨](https://workspaceupdates.googleblog.com/search/label/Google%20Meet) |
| 2026-05-06 | Studio **Meet starter step** — "When meeting outputs are ready", **최대 100개 회의** | 실행 | 회의→자동화 파이프라인 개통 | [링크](https://workspaceupdates.googleblog.com/2026/05/improvements-to-meet-starter-step-and-Calendar-time-blocking-capabilities-in-Google-Workspace-Studio.html) |
| 2026-05-07 | Studio UI **한국어** 지원 | 실행 | 한국 팀도 Studio 사용 가능 | [Studio 라벨](https://workspaceupdates.googleblog.com/search/label/Workspace%20Studio) |
| 2026-05-12 | Studio **Ask NotebookLM** 스텝 | 실행·지식화 | 지식↔실행 연결 | [Studio 라벨](https://workspaceupdates.googleblog.com/search/label/Workspace%20Studio) |
| 2026-05-27 | Studio 관리자 세분화 제어 (도메인/OU/그룹) | 거버넌스 | 엔터프라이즈 도입 준비 | [Studio 라벨](https://workspaceupdates.googleblog.com/search/label/Workspace%20Studio) |
| 2026-05-27 | Ask Gemini in Meet 웹 접근성 개선 | 저장·탐색 | — | [링크](https://workspaceupdates.googleblog.com/2026/05/ask-gemini-in-google-meet-is-becoming-more-easily-accessible-on-web.html) |
| 2026-06-02 | Studio **Repeat for each** — 예시에 "회의 노트로부터 태스크 생성" | 실행 | 태스크 생성 자동화 가능해짐 (단 승인 없음) | [Studio 라벨](https://workspaceupdates.googleblog.com/search/label/Workspace%20Studio) |
| 2026-06-03 | Ask Gemini in Drive에 **Gmail 소스** 추가 | 지식화 | 컨텍스트 범위 확대 | [링크](https://workspaceupdates.googleblog.com/2026/06/gmail-as-source-in-ask-gemini-in-drive-now-generally-available.html) |
| **2026-07-16** | **NotebookLM → Gemini Notebook 리브랜드** | 지식화 | Gemini 브랜드로 지식 레이어 통합 | [링크](https://workspaceupdates.googleblog.com/2026/07/notebooklm-now-gemini-notebook.html) |
| **2026-07-16** | **관리자 설정: 참석자 3명 이상만 자동노트** · 기본값 차등 (Business Standard/Plus **ON**, Enterprise Standard/Plus·Frontline Plus·AI Pro for Education **OFF**) · **2026-09-21 발효** | 거버넌스 | **엔터프라이즈 기본 OFF = 우리 진입 창** | [링크](https://workspaceupdates.googleblog.com/2026/07/new-google-meet-take-notes-for-me-settings-for-admins-and-end-users.html) |
| **2026-07-21** | **Meet 홈 허브** — 과거 회의 노트·녹화·전사 모아보기 (전 Workspace 고객) | 저장·탐색 | **"자료가 흩어진다" 문제를 Google이 직접 해결** | [링크](https://workspaceupdates.googleblog.com/2026/07/a-centralized-hub-for-meeting-resources-on-the-new-Google-Meet-homepage.html) |
| **2026-07-22** | **Drive 회의별 하위폴더 자동 정리** (전 Workspace 고객, 에디션 제약 없음) | 저장 | 동일 | [링크](https://workspaceupdates.googleblog.com/2026/07/google-meet-now-organizes-your-meeting-notes-transcripts-and-recordings-in-your-Google-Drive.html) |
| **2026-07-27** | **Visual screenshots** GA 예고 (Q3 2026) — 슬라이드·차트 자동 캡처 | 생성 | 노트 품질 상향 | [링크](https://workspaceupdates.googleblog.com/2026/07/visual-screenshots-in-google-meet-meeting-notes-will-soon-be-generally-available-pre-configure-admin-settings-in-advance.html) |

### 6.1 타임라인이 말하는 것 — 3개의 물결

```mermaid
timeline
    title Google 회의 AI 3개 물결 (2025-08 ~ 2026-08)
    section 1물결 · 생성 (~2026-04)
        2025-08 : Suggested next steps 한국어
        2026-03 : 자동 언어 감지 8개 언어
        2026-04-30 : Decisions 섹션 (영어 전용)
    section 2물결 · 실행 (2025-12 ~ 2026-06)
        2025-12 : Workspace Studio 출시
        2026-05-06 : Meet starter step 100개 회의
        2026-05-07 : Studio UI 한국어
        2026-06-02 : Repeat for each
    section 3물결 · 축적·정리 (2026-04 ~ 2026-08)
        2026-04-22 : Drive Projects GA
        2026-07-16 : Gemini Notebook 리브랜드
        2026-07-21 : Meet 홈 허브
        2026-07-22 : Drive 회의별 자동 정리
```

**읽는 법**: Google은 지금 **3물결(축적·정리)** 한복판에 있다. 2026년 7월 한 달에만 저장·탐색 관련 발표가 3건 나왔다. 이건 Google이 "회의록을 만든다"에서 **"회의록이 쌓여서 찾을 수 있게 한다"**로 전선을 옮기고 있다는 뜻이고, 이는 **우리가 MVP 3~4에서 하려던 "프로젝트 기억"과 정면으로 겹친다.**

---

## 7. 강점 / 약점

### 7.1 강점

| # | 강점 | 근거 |
|---|---|---|
| S1 | **압도적 배포력** — Workspace 30억 사용자, 1,300만 고객사. AI 노트만 월 1.1억 참석자, 전년比 8.5배 | [Cloud Next '26](https://workspace.google.com/blog/product-announcements/10-more-announcements-workspace-at-next-2026) |
| S2 | **한계비용 0의 번들** — Business Standard($14) 이상이면 추가 결제 없이 포함. 별도 구매 결정·품의·벤더 심사 불필요 | [pricing](https://workspace.google.com/pricing.html) |
| S3 | **한국어 노트 생성 이미 지원** — 2025-03부터. 8개 언어 중 한국어 포함 | [support](https://support.google.com/meet/answer/14754931) |
| S4 | **캡처 범위 확장 중** — 온라인뿐 아니라 대면(Beta)·Zoom·Teams까지. 우리의 "봇 없는 캡처" 차별점 무력화 시도 | [support](https://support.google.com/meet/answer/17020724) · [Cloud Next '26](https://workspace.google.com/blog/product-announcements/10-more-announcements-workspace-at-next-2026) |
| S5 | **결정 구조화에 이미 진입** — Decisions 섹션 4상태 추적. 개념적으로 우리 D1과 같은 방향 | [2026-04-30](https://workspaceupdates.googleblog.com/2026/04/new-ways-to-customize-ai-generated-meeting-notes.html) |
| S6 | **엔터프라이즈 거버넌스 완비** — OU/그룹 단위 제어, 에이전트 감사, CSE, 주권 제어. 대기업 보안 심사를 이미 통과한 상태 | [Cloud Next '26](https://workspace.google.com/blog/product-announcements/10-more-announcements-workspace-at-next-2026) |
| S7 | **회의→자동화 파이프라인 개통** — Studio의 "When meeting outputs are ready" 트리거 + 최대 100개 회의 + Repeat for each | [2026-05-06](https://workspaceupdates.googleblog.com/2026/05/improvements-to-meet-starter-step-and-Calendar-time-blocking-capabilities-in-Google-Workspace-Studio.html) |
| S8 | **저장·탐색 급속 강화** — 2026-07 한 달에 Drive 자동정리 + Meet 홈 허브. 둘 다 **에디션 제약 없이 전 고객** | [2026-07-22](https://workspaceupdates.googleblog.com/2026/07/google-meet-now-organizes-your-meeting-notes-transcripts-and-recordings-in-your-Google-Drive.html) · [2026-07-21](https://workspaceupdates.googleblog.com/2026/07/a-centralized-hub-for-meeting-resources-on-the-new-Google-Meet-homepage.html) |

### 7.2 약점

| # | 약점 | 근거 | 우리가 쓸 수 있는가 |
|---|---|---|---|
| W1 | **Decisions 섹션 영어 전용** — 한국어 회의는 결정 구조화 산출물이 없음 | *"initially be available in English only"* [2026-04-30](https://workspaceupdates.googleblog.com/2026/04/new-ways-to-customize-ai-generated-meeting-notes.html) | **예 — 최대 레버** |
| W2 | **사람의 승인/검토 스텝 부재** — Studio 공식 업데이트 7건 전수 확인, human approval 스텝 문서화 없음 | [Studio 라벨 전수](https://workspaceupdates.googleblog.com/search/label/Workspace%20Studio) | **예 — 핵심 방어선** |
| W3 | **회의당 1개 언어** — 자동 감지는 "전환"일 뿐 동시 처리 아님. 한영 혼용 회의(한국 IT 팀의 실제 모습)에 취약 | [support](https://support.google.com/meet/answer/14754931) · [2026-03-26](https://workspaceupdates.googleblog.com/2026/03/ensure-accurate-meeting-records-with-automatic-language-detection-in-Google-Meet.html) | **예 — 실전 품질 격차** |
| W4 | **한국어 음성 번역 미지원** — 영어↔ES/FR/DE/PT/IT만 | [Meet 라벨](https://workspaceupdates.googleblog.com/search/label/Google%20Meet) | 예 (부차) |
| W5 | **결정의 *변경 이력*·근거 추적 없음** — Decisions는 회의 시점 스냅샷. 회의 간 번복·재결정 추적은 어떤 발표문에도 없음 | 전 출처 조사 결과 부재 | **예 — D1/D2 공백 유지** |
| W6 | **Business Starter($7) 제외** — 최저가 티어 사용 조직은 AI 노트 자체가 없음 | [2026-07-16 자격 목록](https://workspaceupdates.googleblog.com/2026/07/new-google-meet-take-notes-for-me-settings-for-admins-and-end-users.html) | 예 |
| W7 | **엔터프라이즈 기본 OFF** — Enterprise Standard/Plus, Frontline Plus는 2026-09-21부터 기본 비활성 | [2026-07-16](https://workspaceupdates.googleblog.com/2026/07/new-google-meet-take-notes-for-me-settings-for-admins-and-end-users.html) | **예 — 대기업 진입 창** |
| W8 | **원화 정가 없음 / 한국 데이터 리전 없음** | [ko_kr pricing](https://workspace.google.com/intl/ko_kr/pricing.html) · [Cloud Next '26](https://workspace.google.com/blog/product-announcements/10-more-announcements-workspace-at-next-2026) | 예 — 조달·컴플라이언스 레버 |
| W9 | **GitHub/Linear 연동 부재** — 공식 3rd-party 언급은 Asana/Jira/Salesforce/HubSpot. **GitHub·Linear는 어떤 공식 자료에도 없음** | [Workspace Intelligence](https://workspace.google.com/blog/product-announcements/introducing-workspace-intelligence) · [Cloud Next '26](https://workspace.google.com/blog/product-announcements/10-more-announcements-workspace-at-next-2026) | **예 — 개발팀 타깃 방어선** |
| W10 | **생태계 종속** — Workspace 밖(Slack·Notion·Jira 중심 팀)에서는 가치 급감 | 구조적 | 예 |
| W11 | **대면 회의 노트 여전히 Beta** — *"only available to Beta users"*, Android 기기 근처 배치 필요, 최소 15분 권장 | [support](https://support.google.com/meet/answer/17020724) | 예 (단 시한부) |

---

## 8. 우리에게 주는 위협(Threat)과 공백(Gap)

### 8.1 위협 5단계 평가

**척도**: L1 무시 가능 / L2 모니터링 / L3 대응 필요 / L4 전략 수정 필요 / L5 존립 위협

| # | 위협 | 등급 | 근거 | 발현 시점 |
|---|---|---|---|---|
| T1 | **"AI 회의록" 자체의 무료 상품화** — 월 1.1억 참석자가 이미 무료 사용, 8.5배 성장 | **L5** | [Cloud Next '26](https://workspace.google.com/blog/product-announcements/10-more-announcements-workspace-at-next-2026) | **이미 발생** |
| T2 | **저장·탐색 공백 소멸** — Drive 회의별 자동정리(2026-07-22) + Meet 홈 허브(2026-07-21), 둘 다 **전 Workspace 고객** | **L4** | [1](https://workspaceupdates.googleblog.com/2026/07/google-meet-now-organizes-your-meeting-notes-transcripts-and-recordings-in-your-Google-Drive.html) · [2](https://workspaceupdates.googleblog.com/2026/07/a-centralized-hub-for-meeting-resources-on-the-new-Google-Meet-homepage.html) | **이미 발생 (2026-07)** |
| T3 | **Decisions 섹션의 한국어 확장** — 발현 시 우리 D1의 표면적 차별점 소멸 | **L4** | [2026-04-30](https://workspaceupdates.googleblog.com/2026/04/new-ways-to-customize-ai-generated-meeting-notes.html) | 시점 **미확인**. 과거 리드타임(5~12개월) 기준 2026 하반기~2027 상반기 추정 |
| T4 | **봇 없는·플랫폼 무관 캡처 우위 소멸** — 대면(Beta) + Zoom/Teams 캡처 | **L3** | [support](https://support.google.com/meet/answer/17020724) · [Cloud Next '26](https://workspace.google.com/blog/product-announcements/10-more-announcements-workspace-at-next-2026) | Beta 진행 중, GA 시점 미확인 |
| T5 | **Drive Projects의 "프로젝트 기억" 잠식** — *"always up-to-date, shared knowledge base"* | **L3** | [2026-04-22](https://workspaceupdates.googleblog.com/2026/04/ask-gemini-in-drive-now-generally-available.html) | GA 완료. 단 회의 노트 소스 지원 여부 미확인 |
| T6 | **Workspace Studio의 실행 레이어 확장** — Meet 트리거 + 100개 회의 + Repeat for each + Skills | **L3** | [2026-05-06](https://workspaceupdates.googleblog.com/2026/05/improvements-to-meet-starter-step-and-Calendar-time-blocking-capabilities-in-Google-Workspace-Studio.html) | 진행 중. **승인 스텝 없음이 완충** |
| T7 | **Workspace MCP Server (preview)** — 개발자가 Workspace 기능을 외부 AI 앱에 통합 | **L2** | [Cloud Next '26](https://workspace.google.com/blog/product-announcements/10-more-announcements-workspace-at-next-2026) | preview. 양날 — 우리도 소비 가능 |
| T8 | **한국어 음성 번역 진입** | **L2** | 현재 미지원 | 미확인 |
| T9 | **한국 데이터 리전·원화 결제 도입** — 우리의 조달 레버 소멸 | **L2** | 현재 미도입 | 미확인 |

**종합 위협 등급: L4 (전략 수정 필요).** L5는 T1 하나뿐이며, 이는 "기본 요약으로 돈을 받겠다"는 전략에 한해 존립 위협이다. 우리 전략이 이미 결정 구조화·승인 실행에 있다면 종합 L4로 관리 가능하다.

### 8.2 공백 (Gap) — 우리가 살 자리

| # | 공백 | 검증 근거 | 지속 가능성 |
|---|---|---|---|
| **G1** | **한국어 결정 구조화** — Decisions 영어 전용 | *"initially be available in English only"* [출처](https://workspaceupdates.googleblog.com/2026/04/new-ways-to-customize-ai-generated-meeting-notes.html) | **6~18개월** (추정, 미확인) |
| **G2** | **결정의 변경 이력·번복·근거 추적** — Google은 회의 시점 스냅샷만. 회의 **간** 결정 변화 추적 부재 | 전 출처 조사에서 관련 기능 부재 확인 | **중장기** — Google의 문서 단위 아키텍처와 구조적으로 충돌 |
| **G3** | **사람의 승인 게이트(HITL)** — Workspace Studio 업데이트 7건 전수 조사에서 approval/review/confirmation 스텝 **부재** | [Studio 라벨 전수](https://workspaceupdates.googleblog.com/search/label/Workspace%20Studio) | **중기** — Google이 에이전트 거버넌스(감사)에는 투자하나 인간 승인 UX에는 아직 미투자 |
| **G4** | **GitHub / Linear 실행** — 공식 3rd-party는 Asana/Jira/Salesforce/HubSpot뿐 | [Workspace Intelligence](https://workspace.google.com/blog/product-announcements/introducing-workspace-intelligence) | **중기** — 개발자 도구는 Google Workspace의 전략 우선순위가 아님 |
| **G5** | **한영 혼용 회의** — 회의당 1개 언어 제약 | [support](https://support.google.com/meet/answer/14754931) | **중기** — 한국 IT 조직의 실제 회의 패턴과 직결 |
| **G6** | **Business Starter($7) 조직 / Enterprise 기본 OFF 조직** | [2026-07-16](https://workspaceupdates.googleblog.com/2026/07/new-google-meet-take-notes-for-me-settings-for-admins-and-end-users.html) | 단기~중기 |
| **G7** | **원화 결제 · 한국 데이터 주권** | [ko_kr pricing](https://workspace.google.com/intl/ko_kr/pricing.html) · [Cloud Next '26](https://workspace.google.com/blog/product-announcements/10-more-announcements-workspace-at-next-2026) | **장기** — Google의 한국 투자 우선순위상 단기 변화 가능성 낮음 |
| **G8** | **Workspace 밖 조직** — Slack/Notion/Jira 중심 팀 | 구조적 | **영구** |

### 8.3 위협-공백 포지셔닝

```mermaid
quadrantChart
    title Google 대비 우리 포지션 (X: Google 커버리지, Y: 한국 팀 지불의사)
    x-axis "Google 미커버" --> "Google 완전 커버"
    y-axis "지불의사 낮음" --> "지불의사 높음"
    quadrant-1 "위험: 정면충돌"
    quadrant-2 "핵심 전장"
    quadrant-3 "무시"
    quadrant-4 "레드오션"
    "한국어 회의록 생성": [0.85, 0.75]
    "회의 자료 정리·탐색": [0.80, 0.55]
    "한국어 결정 구조화": [0.18, 0.72]
    "결정 변경 이력·근거": [0.10, 0.62]
    "승인 기반 GitHub·Linear 실행": [0.12, 0.80]
    "한영 혼용 회의 품질": [0.30, 0.58]
    "원화 결제·국내 주권": [0.08, 0.45]
    "음성 실시간 번역": [0.55, 0.30]
    "대면 회의 캡처": [0.60, 0.50]
```

### 8.4 실행 권고

| 우선순위 | 권고 | 근거 |
|---|---|---|
| **P0** | **"AI 회의록" 소구를 세일즈 첫 문장에서 제거.** 월 1.1억 명이 이미 무료로 쓴다 | T1 (L5) |
| **P0** | **G1(한국어 결정 구조화)에 자원 집중, 6~18개월 창을 가정한 일정으로 압축** | G1 · T3 |
| **P1** | **G3(승인 게이트)를 제품 정체성으로 승격** — Google Studio에 문서상 없는 유일한 구조적 차별점 | G3 |
| **P1** | **"회의 자료 정리·탐색"을 차별점 목록에서 강등.** 2026-07 Google 업데이트 2건으로 무료화됨 | T2 (L4) |
| **P1** | **G4(GitHub/Linear) 연동 깊이를 개발팀 타깃의 해자로** | G4 |
| **P2** | **G5(한영 혼용) 품질을 데모 시나리오의 기본값으로** — Google이 구조적으로 못 하는 실전 상황 | G5 |
| **P2** | **G6 타깃 세그먼트 정의** — Business Starter 조직 + 2026-09-21 이후 기본 OFF가 되는 Enterprise 조직 | G6 · W7 |
| **P2** | **Workspace MCP Server(preview) 소비 검토** — 위협이자 우리의 Google 연동 경로 | T7 |
| **모니터링** | Decisions 한국어 확장 / 대면 노트 GA / Studio 승인 스텝 등장 / GitHub·Linear 연동 등장 — **매 MVP 단계(3주)** | — |

---

## 9. 미확인 항목

| # | 항목 | 상태 | 확인 방법 |
|---|---|---|---|
| U1 | Workspace **유료 좌석(paid seats)** 수 | **미확인** — Google은 유료 좌석을 별도 공시하지 않음. "30억 사용자/1,300만 고객사"는 무료 포함 수치 | Alphabet 10-Q/10-K 원문, 애널리스트 리포트 |
| U2 | **Gemini 앱 MAU** 2026년 공식 수치 | **미확인** — blog.google/products/gemini 및 Cloud Next '26 발표문에 게시 없음 | Alphabet 실적 컨퍼런스콜 녹취 |
| U3 | Alphabet 2026 분기 실적 세부 (Cloud 매출, subscriptions 매출) | **미확인** — abc.xyz 투자자 페이지가 JS 렌더링이라 WebFetch로 본문 취득 실패 | abc.xyz 실적 PDF 직접 다운로드 |
| U4 | **한국 Workspace 시장 점유율** | **미확인** — Google 미공시, 2차 출처 조사는 WebSearch 예산 소진으로 불가 | 가트너/IDC 리포트, 국내 리셀러(메가존 등) 자료 |
| U5 | 한국 Workspace 도입 사례 상세 | **부분 확인** — [ko_kr customers](https://workspace.google.com/intl/ko_kr/customers/)에서 **대한항공** 로고만 확인. 규모·상세 미확인 | 국내 리셀러 케이스스터디 |
| U6 | **Google One / AI 구독 원화 정가** | **미확정** — `one.google.com`(AI Pro ₩29,000)과 `gemini.google/subscriptions`(AI Pro ₩119,000)가 4배 이상 불일치. 용량도 불일치(2TB vs 400GB) | 한국 IP·로그인 상태에서 결제 화면 직접 확인 |
| U7 | **Meet 노트 → Google Tasks 자동 등록 여부** | **미확인** — [support 문서](https://support.google.com/meet/answer/14754931)는 "Next steps 섹션이 actionable items와 assigned tasks를 나열한다"고만 서술하며 **외부 태스크 시스템 연동을 언급하지 않음**. 단 Workspace Studio "Repeat for each"(2026-06-02) 발표문이 "회의 노트로부터 태스크 생성"을 예시로 들어 **수동 워크플로 구성으로는 가능**함이 시사됨 | 실제 계정에서 회의 후 Tasks 확인 |
| U8 | **Workspace Studio 승인/검토 스텝 존재 여부** | **부재로 판정(문서상)** — Studio 관련 공식 업데이트 7건(2025-12-03 ~ 2026-06-02) 전수 확인 결과 approval/review/confirmation 스텝 문서화 없음. **단 "문서에 없음"이 "제품에 없음"을 100% 보장하지는 않음** | Studio 실제 콘솔에서 스텝 목록 확인 |
| U9 | **Gemini 3 / 최신 모델의 Meet 적용 여부** | **미확인** — 2026년 Google Meet 관련 workspaceupdates 포스트 전체(19건)에서 Gemini 모델 버전 언급 **전무**. 참고로 [gemini.google/subscriptions](https://gemini.google/subscriptions/)는 소비자용으로 Gemini 3.6 Flash / 3.1 Pro를 표기 | Google Meet 릴리스 노트, Workspace 모델 카드 |
| U10 | **대면 회의 노트 Beta 롤아웃 완료 여부** | **미완료 확인** — [support 문서](https://support.google.com/meet/answer/17020724)에 *"This feature is only available to Beta users."* 명시. GA 시점 발표 없음 | workspaceupdates 지속 모니터링 |
| U11 | Zoom/Teams 회의 노트의 실제 롤아웃 상태 | **미확인** — 2026-04-23 Cloud Next에서 발표되었으나 이후 workspaceupdates에 개별 롤아웃 공지 없음 | workspaceupdates 모니터링 |
| U12 | Drive Projects가 **회의 노트를 소스로** 지원하는지 | **미확인** — [GA 발표문](https://workspaceupdates.googleblog.com/2026/04/ask-gemini-in-drive-now-generally-available.html)에 언급 없음 | 실제 계정 확인 |
| U13 | Gemini Notebook 한국어 지원 | **미확인** — [리브랜드 발표문](https://workspaceupdates.googleblog.com/2026/07/notebooklm-now-gemini-notebook.html)에 언급 없음 | 제품 직접 확인 |
| U14 | Drive Projects 29개 언어에 한국어 포함 여부 | **미확인** — "영어 우선 + 28개 언어"로만 표기, 개별 언어 목록 미공개 | 제품 직접 확인 |
| U15 | 2026-05-05 "명시적 동의 요구" 포스트 본문 | **미확인** — [Google Meet 라벨 인덱스](https://workspaceupdates.googleblog.com/search/label/Google%20Meet)에는 제목이 나타나나 개별 URL 조회 실패(404) | 정확한 슬러그 재확인 |

### 9.1 브리핑 대비 날짜 정정

조사 의뢰서에 제시된 두 건의 날짜가 실제 포스트 게시일과 달랐다. 본 문서는 **포스트 본문에서 확인된 날짜**를 사용했다.

| 항목 | 의뢰서 기재 | 포스트 확인 결과 |
|---|---|---|
| Drive 회의별 자동정리 | 2026-07-24 | **2026-07-22** (Rapid 롤아웃 2026-07-22 / Scheduled 2026-07-30) |
| Visual screenshots 예고 | 2026-07-31 | **2026-07-27** |

(두 건 모두 의뢰서가 제공한 URL 자체는 유효하며 정상 조회됨. 주간 recap 포스트 날짜와 혼동된 것으로 보인다 — 2026-07-24와 2026-07-31은 각각 Weekly Recap 게시일이다. 출처: [2026-07 아카이브](https://workspaceupdates.googleblog.com/2026/07/))

---

## 10. 출처

### 10.1 1차 출처 (Google 공식) — 전부 직접 조회 확인

**제품 발표 / Workspace Updates 블로그**

| 날짜 | 제목 | URL |
|---|---|---|
| 2025-03-12 | More languages for "Take notes for me" in Google Meet | https://workspaceupdates.googleblog.com/2025/03/more-languages-for-take-notes-for-me-in-google-meet.html |
| 2025-08-07 | More languages for suggested next steps | https://workspaceupdates.googleblog.com/2025/08/more-languages-suggested-next-steps-take-notes-google-meet-gemini.html |
| 2026-03-26 | Ensure accurate meeting records with automatic language detection in Google Meet | https://workspaceupdates.googleblog.com/2026/03/ensure-accurate-meeting-records-with-automatic-language-detection-in-Google-Meet.html |
| 2026-04-22 | Ask Gemini in Drive now generally available (Drive Projects) | https://workspaceupdates.googleblog.com/2026/04/ask-gemini-in-drive-now-generally-available.html |
| 2026-04-30 | New ways to customize AI-generated meeting notes (Decisions 섹션) | https://workspaceupdates.googleblog.com/2026/04/new-ways-to-customize-ai-generated-meeting-notes.html |
| 2026-05-06 | Improvements to Meet starter step and Calendar time blocking in Workspace Studio | https://workspaceupdates.googleblog.com/2026/05/improvements-to-meet-starter-step-and-Calendar-time-blocking-capabilities-in-Google-Workspace-Studio.html |
| 2026-05-27 | Ask Gemini in Google Meet is becoming more easily accessible on web | https://workspaceupdates.googleblog.com/2026/05/ask-gemini-in-google-meet-is-becoming-more-easily-accessible-on-web.html |
| 2026-06-03 | Gmail as source in Ask Gemini in Drive now generally available | https://workspaceupdates.googleblog.com/2026/06/gmail-as-source-in-ask-gemini-in-drive-now-generally-available.html |
| 2026-07-16 | NotebookLM is now Gemini Notebook | https://workspaceupdates.googleblog.com/2026/07/notebooklm-now-gemini-notebook.html |
| 2026-07-16 | New Google Meet 'Take notes for me' settings for admins and end users | https://workspaceupdates.googleblog.com/2026/07/new-google-meet-take-notes-for-me-settings-for-admins-and-end-users.html |
| 2026-07-21 | A centralized hub for meeting resources on the new Google Meet homepage | https://workspaceupdates.googleblog.com/2026/07/a-centralized-hub-for-meeting-resources-on-the-new-Google-Meet-homepage.html |
| 2026-07-22 | Google Meet now organizes your meeting notes, transcripts, and recordings in your Google Drive | https://workspaceupdates.googleblog.com/2026/07/google-meet-now-organizes-your-meeting-notes-transcripts-and-recordings-in-your-Google-Drive.html |
| 2026-07-27 | Visual screenshots in Google Meet meeting notes will soon be generally available | https://workspaceupdates.googleblog.com/2026/07/visual-screenshots-in-google-meet-meeting-notes-will-soon-be-generally-available-pre-configure-admin-settings-in-advance.html |

**Workspace 블로그 (제품 발표)**

| 날짜 | 제목 | URL |
|---|---|---|
| 2026-04-23 | Introducing Workspace Intelligence | https://workspace.google.com/blog/product-announcements/introducing-workspace-intelligence |
| 2026-04-23 | 10 more announcements for Workspace at Next '26 (**1.1억 참석자 / 8.5배 / 30억 사용자 / 1,300만 고객사**) | https://workspace.google.com/blog/product-announcements/10-more-announcements-workspace-at-next-2026 |

**지원 문서 (Help Center)**

| 항목 | URL |
|---|---|
| Take notes for me (언어·섹션·제약) | https://support.google.com/meet/answer/14754931 |
| 대면 회의 노트 (Beta) | https://support.google.com/meet/answer/17020724 |
| Workspace 기능 비교 매트릭스 | https://support.google.com/docs/answer/13952129 |

**가격 페이지**

| 항목 | URL |
|---|---|
| Workspace 가격 (US) | https://workspace.google.com/pricing.html |
| Workspace 가격 (한국어 로케일, **금액은 USD**) | https://workspace.google.com/intl/ko_kr/pricing.html |
| Google One 플랜 (원화) | https://one.google.com/about/plans |
| Gemini 구독 (원화, 위와 불일치) | https://gemini.google/subscriptions/ |

**아카이브 / 라벨 인덱스 (전수 조사용)**

| 항목 | URL |
|---|---|
| Google Meet 라벨 (2026년 19건 전수) | https://workspaceupdates.googleblog.com/search/label/Google%20Meet |
| Workspace Studio 라벨 (7건 전수) | https://workspaceupdates.googleblog.com/search/label/Workspace%20Studio |
| 2026-07 아카이브 (날짜 검증) | https://workspaceupdates.googleblog.com/2026/07/ |
| 2026-05 아카이브 | https://workspaceupdates.googleblog.com/2026/05/ |
| 한국 고객 사례 | https://workspace.google.com/intl/ko_kr/customers/ |
| Gemini 제품 블로그 (MAU 미게시 확인) | https://blog.google/products/gemini/ |

### 10.2 2차 출처

**본 조사에서는 2차 출처를 사용하지 않았다.** WebSearch 예산 소진으로 언론·애널리스트 자료에 접근하지 못했고, 그 결과 모든 인용이 Google 공식 도메인 1차 출처다. 반대급부로 시장 점유율·경쟁 논평·제3자 검증 관점은 결여되어 있으며, U1~U5·U9의 미확인 항목이 이에 해당한다.

### 10.3 조회 실패 URL (참고)

| URL | 결과 |
|---|---|
| https://abc.xyz/investor/ · /Earnings/ · /news/ | JS 렌더링으로 본문 미취득 |
| https://abc.xyz/investor/static/pdf/2026Q2_alphabet_earnings_release.pdf | 404 (URL 패턴 추정 실패) |
| https://blog.google/inside-google/message-ceo/alphabet-earnings-q2-2026/ | 404 |
| https://workspaceupdates.googleblog.com/2026/05/require-explicit-consent-...html | 404 (슬러그 추정 실패) |
| https://support.google.com/a/answer/16549384 (Studio 관리자 문서) | knowledge.workspace.google.com으로 크로스호스트 리다이렉트 |

---

## 부록 A. HeyMoa 기존 분석과의 차이

2026-07-25자 [platform-bundles.md](../platform-bundles.md)의 Gemini 항목 대비 갱신된 사항:

| 기존 기재 | 2026-08-01 갱신 |
|---|---|
| "2026-04: 섹션 토글에 Decisions 추가 — 결정 구조화 방향 신호" | 맞음. **추가 확인: Decisions는 영어 전용이며 4상태(Aligned/Needs further discussion/Disagreed/Shelved) 추적** |
| "한계: 회의당 단일 언어, 문서 단위 산출물 — 프로젝트 축적 없음" | **부분 무효화.** 회의당 단일 언어는 여전히 유효하나, **"프로젝트 축적 없음"은 2026-07 업데이트로 상당 부분 해소됨** (Drive 회의별 자동정리 + Meet 홈 허브 + Drive Projects) |
| "봇 없는 캡처 (오프라인): Adequate(2026)" | 대면 노트는 **여전히 Beta 전용**이며 Android 기기 근처 배치 필요. Zoom/Teams 캡처는 발표만 되고 롤아웃 공지 없음 |
| 채택 규모 미기재 | **월 1.1억 참석자 / 전년比 8.5배 성장** 확인 — 위협 등급 상향 근거 |
| "회의 횡단 검색/질의: Absent" | **Adequate로 상향 필요** — Meet 홈 허브(2026-07-21) + Ask Gemini in Drive + Drive Projects |
| 승인 게이트 관련 언급 없음 | **Workspace Studio 공식 업데이트 7건 전수 조사 결과 human approval 스텝 부재 확인** — 우리 D4의 방어선 근거 확보 |

부록 A의 결론: **summary.md의 기능 매트릭스에서 "Gemini Meet" 열의 "회의 횡단 검색/질의"를 Absent → Adequate로, "결정 변경 이력·근거 추적"은 Weak(섹션만) 유지하되 "영어 전용" 단서를 명기할 것을 권고한다.**
