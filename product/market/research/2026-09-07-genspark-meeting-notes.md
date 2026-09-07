# Genspark(젠스파크) AI Meeting Notes · Meeting Bot · SecondBrain Note 경쟁사 도시에

- 작성일: 2026-09-07
- 조사 방식: WebSearch + WebFetch 약 100회 (한국어·영어·일본어). genspark.ai 마케팅·블로그 페이지는 직접 fetch 시 HTTP 403이 반복되어 리더 프록시(r.jina.ai) 경유로 본문을 확보했다. 열리지 않은 페이지는 § 9에 기록했다.
- 표기 규칙: 각 항목 끝에 `[출처 URL, 확인일 2026-09-07]`. 공식 근거(Genspark 자체 문서·보도자료)와 추정·2차 자료를 분리했다. 확인 못 한 것은 **미확인**.

---

## 1. 한 줄 요약

Genspark의 회의록은 독립 제품이 아니라 "AI Workspace"의 입력 채널이다 — Apple Watch·폰·웹 녹음과 Recall.ai 기반 Meeting Bot으로 회의를 받아 Gemini 2.5 Flash로 전사·화자분리하고, 제목/안건/핵심 결정/논의 하이라이트/액션아이템(담당·기한)으로 구조화한 뒤, 2026-07 출시한 SecondBrain(지속 메모리 계층)과 첫 하드웨어 SecondBrain Note($199, 런칭가 $179)로 오프라인 대화까지 흡수해 에이전트가 이메일·캘린더·CRM 문맥과 함께 후속 업무를 수행하게 하는 방향으로 간다. 한국은 2026-07-24 공식 진출(3년 1억 달러 투자, LG U+·미래에셋 파트너)했으나, 한국어 회의록 정확도에 대한 공개 실측은 아직 없다.

---

## 2. 제품 사실 (출처별로 확인된 기능·대상·플랫폼·가격·제한)

### 2.1 AI Meeting Notes — 녹음형 (Apple Watch / iOS / Android / Web)

- 출시: 2025-08-12 공식 블로그 "Introducing Genspark AI Meeting Notes — The World First AI Meeting Notes Tool for Apple Watch Also Available on iOS and Android Apps". [https://www.genspark.ai/blog/genspark-ai-meeting-notes, 확인일 2026-09-07 — r.jina.ai 경유]
- 한국어 블로그도 같은 날짜로 게시. 제목 "Genspark AI Meeting Notes 소개 - 세계 최초의 Apple Watch용 AI 회의록 도구, iOS 및 Android 앱에서도 사용 가능". [https://www.genspark.ai/ko/blog/genspark-ai-meeting-notes, 확인일 2026-09-07]
- Apple Watch: 더블탭으로 녹음 시작, 백그라운드 지속("Double-tap to start recording, continues in background automatically"). Google/Outlook 캘린더 연결 후 회의를 탭해 녹음. watchOS 10.0 이상, iPhone 앱 설치 시 워치에 자동 설치. [https://www.genspark.ai/blog/genspark-ai-meeting-notes; https://www.genspark.ai/helpcenter/ai-meeting-notes, 확인일 2026-09-07]
- 녹음 제한: "All major languages are supported", "No time limit". 기기 마이크만 사용(시스템 오디오 미지원). 중단 시 앱 재실행으로 재개. 업로드 50%까지 앱을 열어 둘 것을 권고. 녹음 중 "Live notes" 입력 가능. 오디오 파일 가져오기(모바일/웹) 가능. [https://www.genspark.ai/helpcenter/ai-meeting-notes, 확인일 2026-09-07]
- 노트 관리: 노트 직접 편집 가능(되돌리기·버전 이력 없음). 전사문은 복사만 가능, 편집 불가. 회의 내용에 대해 AI 채팅 질의. 제목·요약 검색과 전사문 내 키워드 검색. [https://www.genspark.ai/helpcenter/ai-meeting-notes, 확인일 2026-09-07]
- 언어 설정 2종 분리: 전사 언어는 자동 감지, 노트 생성 언어는 "Auto detect" 또는 수동 지정. [https://www.genspark.ai/helpcenter/ai-meeting-notes, 확인일 2026-09-07]
- 공유·내보내기: 참석자 자동 이메일("Share with X participants"), Google Docs 내보내기, PDF 저장, Notion 저장, 접근 권한 설정 가능한 공유 링크, 채팅 명령으로 이메일 발송. [https://www.genspark.ai/helpcenter/ai-meeting-notes, 확인일 2026-09-07]
- Speakly 도움말이 설명하는 Meeting Notes: 실시간 전사 + "speaker labels and timestamps" 포함 AI 요약, Markdown/Word/plain text 내보내기. Meeting Notes는 무료 할당에 포함되지 않고 크레딧을 소모. [https://www.genspark.ai/helpcenter/speakly, 확인일 2026-09-07]
- iOS 앱: 개발사 GENSPARK INC, 버전 2.9.7(확인 시점 기준 6일 전 릴리스), 미국 스토어 4.7점(4.1K), 지원 언어 19개(한국어 포함), watchOS 10.0+. 개인정보 라벨 "Data Linked to You"에는 식별자만 표기. [https://apps.apple.com/us/app/genspark-ai-workspace/id6739554054, 확인일 2026-09-07]
- 한국 앱스토어: 4.7점(5,400개 리뷰). 표시된 리뷰 중 회의록·녹음·화자 관련 언급은 발견 못 함. [https://apps.apple.com/kr/app/젠스파크-ai-워크스페이스/id6739554054?see-all=reviews, 확인일 2026-09-07]

### 2.2 Meeting Bot — 온라인 회의 참가형

- 발표: AI Workspace 4.0 (2026-04-08) — "Meeting Bots will automatically join your scheduled calls, take notes throughout, and send summaries to all attendees when the meeting ends." "No setup per meeting. No one has to remember to hit record." [https://www.genspark.ai/blog/genspark-ai-workspace-4, 확인일 2026-09-07 — r.jina.ai 경유]
- 한국어 공식 Threads(2026-03-13): "젠스파크 미팅 봇: 자동으로 회의에 참석하는 봇 … 예정된 회의에 자동으로 참석해 대화를 기록하고, 노트를 정리한 뒤 참석자 모두에게 요약을 전달합니다." [https://www.threads.com/@genspark_korea/post/DV0N1tek2-5, 확인일 2026-09-07]
- 지원 플랫폼: Zoom, Google Meet, Microsoft Teams, Webex, GoToMeeting. 회의 링크가 캘린더 일정에 있어야 참가 가능. Settings의 "Auto-join" 토글. "Auto-share"로 종료 즉시 참석자 전원에게 노트 이메일. [https://www.genspark.ai/helpcenter/ai-meeting-notes, 확인일 2026-09-07]
- 과금: "Recording with Meeting Bot uses Credits, billed by actual recording time". 분당 크레딧 수치는 공식 문서에 없음(**미확인**). [https://www.genspark.ai/helpcenter/ai-meeting-notes; https://www.genspark.ai/helpcenter/credits-guide, 확인일 2026-09-07]
- 제품 페이지(/tools/ai-note-taker) 명시: 캘린더를 2분마다 폴링해 회의 자동 감지, 브라우저 확장·수동 초대 불필요, 19개 언어, 봇 참가 중 분당 크레딧 소모, 신규 계정 무료 크레딧 제공. 대면 회의는 "upload the file for transcription after the meeting". [https://www.genspark.ai/tools/ai-note-taker, 확인일 2026-09-07 — r.jina.ai 경유]
- 노트 구조(공식): "title, agenda topics, key decisions, and discussion highlights" + 전체 전사문 + 별도 액션아이템 섹션("lists each one with the person responsible and the due date, when those details are spoken"). 모든 발화에 화자 이름 태그. [https://www.genspark.ai/tools/ai-note-taker, 확인일 2026-09-07]

### 2.3 SecondBrain (메모리 계층) — 회의록의 목적지

- 발표: AI Workspace 6.0 (블로그 2026-07-20, 보도자료 2026-07-21, 도쿄 발표 2026-07-21, 서울 미디어데이 2026-07-24). "compiles your emails, meetings, chats, docs, apps, and Genspark projects into one persistent context". [https://www.genspark.ai/blog/genspark-ai-workspace-6 (r.jina.ai 경유); https://www.businesswire.com/news/home/20260721503339/en/..., 확인일 2026-09-07]
- 수집 경로(공식 도움말): 연결 도구 자동 연동(Gmail, Outlook, Google Calendar, Slack, Notion, HubSpot, Salesforce, Google Workspace, Microsoft 365), 수동 파일 업로드(최대 500MB), Genspark 프로젝트 활동과 **AI Meeting Notes 자동 수집**. 데이터는 "only accessible to you", 홈에서 연동 해제 가능. 접근점 /second-brain/home. [https://www.genspark.ai/helpcenter/secondbrain, 확인일 2026-09-07]
- 기억 대상(국내 보도 인용): "과거 프로젝트, 의사결정 기록, 커뮤니케이션 기록"을 지속형 메모리로 통합하고 사용자가 확인·수정·삭제 가능. [https://www.insight.co.kr/news/564602; https://byline.network/2026/07/24-622/, 확인일 2026-09-07]
- 4계층 구조(보도 요약): SecondBrain(기억) → Super Agent(지능) → Build/Office/Content 스위트 → GenTeam(사람+에이전트 협업 채널). [https://www.businesswire.com/news/home/20260721503339/en/... 검색 스니펫, 확인일 2026-09-07]

### 2.4 SecondBrain Note — 하드웨어

- 출시 2026-07-21, 정가 $199, 런칭가 $179, shop.genspark.ai 단독 판매. 배송 지역 미국·일본·한국(무료 배송). 구성품: 기기, 마그네틱 카드홀더, Type-C 마그네틱 충전 케이블. [https://shop.genspark.ai/; https://www.genspark.ai/helpcenter/secondbrain-note; https://www.bloter.net/news/articleView.html?idxno=668967, 확인일 2026-09-07]
- 규격(공식 샵): 85.6×54.1×2.95mm, 26g, 64GB, 500mAh·연속 35시간, 마이크 4개(SNR ≥71dB) + 골전도 마이크 1개, Bluetooth 6.0, 항공기급 알루미늄. 2초 길게 눌러 녹음. "Speaker distinction capability" 표기. [https://shop.genspark.ai/, 확인일 2026-09-07]
- 동작(공식 도움말): MEMS 마이크 4개 + 진동 전도 센서(V.C.S.). 2분 초과 녹음만 요약 생성, 그 이하는 전사만. 블루투스로 앱과 페어링, 재연결 시 자동 동기화, 초기 연결 후 Wi-Fi "Fast Transfer". 클라우드 전송 후 로컬 파일 즉시 삭제. 한 번에 폰 1대만 페어링. 통화 녹음 시 헤드폰 미지원, 케이스 두께가 통화 녹음 품질에 영향. [https://www.genspark.ai/helpcenter/secondbrain-note, 확인일 2026-09-07]
- 전사 요금(공식): 무료 사용자 월 300분 포함(월 초기화), 초과 시 약 5크레딧/분. Plus/Pro는 무제한(일 24시간 상한). 녹음 자체는 무료, 처리 시점에 과금. [https://www.genspark.ai/helpcenter/secondbrain-note; https://shop.genspark.ai/, 확인일 2026-09-07]
- 보안(공식): 전송 중 암호화, SOC 2 Type II, ISO 27001. 녹음 표시등 내장. [https://www.genspark.ai/helpcenter/secondbrain-note; 보도자료, 확인일 2026-09-07]
- 5m 거리 수음·AI 빔포밍 주장: 공식 X 게시글과 2차 매체 인용. X 원문은 403으로 직접 확인 불가. [https://x.com/genspark_ai/status/2079397486918263235 (검색 스니펫); https://www.mindstudio.ai/blog/genspark-second-brain-note-hardware, 확인일 2026-09-07]
- Product Hunt: 2026-08-10 런칭, 142 업보트·댓글 2개 — 2차 요약(검색 스니펫)에서만 확인, PH 페이지 직접 접근은 404. **수치 미확인**. [검색 스니펫, 확인일 2026-09-07]

### 2.5 요금제 (회의록 관련 제한 포함)

- 공식 도움말: Free 일 100크레딧, Plus "10,000 credits per month"부터·50GB AI Drive·Speakly 무제한, Pro "125,000 credits per month"부터·1TB. 달러 가격은 도움말에 없음(로그인 앱 내 표시). [https://www.genspark.ai/helpcenter/membership-plans, 확인일 2026-09-07]
- Team: "$30 USD / month" per seat(2~150명), 12,000 크레딧/시트/월, SSO/SAML·관리자 콘솔. [https://www.genspark.ai/business, 확인일 2026-09-07 — r.jina.ai 경유]
- 2차 자료 가격: Plus $24.99/월($19.99 연간), Pro $249.99/월($199.99 연간), Enterprise 25,000+ 크레딧/시트. [https://www.lindy.ai/blog/genspark-pricing (2025-10-17), 확인일 2026-09-07] — 공식 페이지에서 직접 확인 못 함.
- 회의록 관련 명시 제한: 녹음형은 시간 제한 없음(도움말), Meeting Bot·Speakly Meeting Notes·SecondBrain Note 초과분은 크레딧 과금. 요금제별 "회의봇 분 한도"는 공개 문서에 없음(**미확인**).

---

## 3. 기술 사용 방향

### 3.1 공식 근거가 있는 것

| 항목 | 내용 | 출처 |
|---|---|---|
| 회의봇 인프라 | "a Recall AI bot joins the call automatically" — Recall.ai 미팅봇 API 사용 | https://www.genspark.ai/tools/ai-note-taker (확인일 2026-09-07) |
| 전사 모델 | FAQ: 전사는 "powered by Gemini 2.5 Flash", 정확도는 오디오 품질에 따라 변동 | 같은 페이지 |
| 화자분리 | "real-time speaker diarization across all supported languages", 발화마다 화자 이름 태그 | 같은 페이지 |
| 언어 | AI Note Taker 19개 언어; 녹음형 도움말은 "All major languages"; Speakly는 100+ 언어·문장 내 혼용 감지 | /tools/ai-note-taker, /helpcenter/ai-meeting-notes, /helpcenter/speakly |
| 처리 위치 | 클라우드. Speakly: "cloud AI for speech recognition", 오프라인 미지원. SecondBrain Note: 로컬 녹음 → 클라우드 전사·요약 | /helpcenter/speakly, /helpcenter/secondbrain-note |
| 저장 위치 | "Your data will be stored on Microsoft Azure" | https://www.genspark.ai/privacy (최종 개정 2026-07-24) |
| 음성 데이터 처리 | "Your voice recordings or text inputs are transmitted to audio processing providers"; 주요 AI 제공사 "OpenAI, Anthropic, Google, xAI, and ElevenLabs"; 계정 폐쇄 시 30일 내 삭제 | https://www.genspark.ai/privacy |
| 학습 사용 | 비즈니스 페이지: "Zero Training Policy means we never use your data to train our models", "Zero Data Retention" | https://www.genspark.ai/business |
| 인증 | SOC 2 Type II, ISO 27001 보유; ISO 42001·GDPR "in progress" | https://www.genspark.ai/business |
| 모델 오케스트레이션 | Mixture-of-Agents(2024-12-18 발표), 보도자료 "orchestrates 70+ AI models", OpenAI·Anthropic·AWS·Microsoft 파트너 | https://www.genspark.ai/blog/genspark-mixture-of-agents (목록 확인); businesswire 2026-07-21 |
| 음성 STT 파트너 | Soniox: "Genspark uses Soniox to power fast, accurate voice experiences across its all-in-one AI workspace" (어느 기능인지 미명시) | https://soniox.com/platform/korean |
| API | 회의록·전사 공개 API 문서 없음. 도움말·검색 결과 모두 미발견 | 검색 결과 (확인일 2026-09-07) |

### 3.2 추정 (근거 부족, 검증 필요)

- 녹음형(Apple Watch/폰) 전사 엔진이 Gemini 2.5 Flash인지, Soniox인지, 혹은 혼합인지는 공식 문서에 없다. /tools/ai-note-taker의 Gemini 언급은 봇 기반 노트테이커 맥락이다. → **미확인**
- Speakly의 "100+ languages"와 Note Taker의 "19 languages"가 다른 엔진을 시사한다는 해석은 추정이다.
- 한국어 화자분리 품질에 대한 공식 수치·실측은 없다. Soniox 페이지는 한국어 스트리밍 STT를 광고하지만 화자분리를 명시하지 않는다.
- 온디바이스 처리는 어디에도 없다. 모든 자료가 클라우드 처리를 말한다(LayerX 글의 "169 models incl. on-device"는 워크스페이스 전반 서술로 회의록과 무관).
- 자체 파운데이션 모델 보유 근거는 없다. 공개 자료는 일관되게 외부 프론티어 모델 라우팅을 말한다.
- 기존 법인명 MainFunc Inc.(앱 패키지 ai.mainfunc.genspark, 별도 privacy 도메인)와의 관계는 LayerX 글이 "fragmented privacy framework"로 지적. 공식 설명 미확인.

---

## 4. 기술 블로그·공식 블로그 글 목록

| 제목 | 날짜 | URL | 3줄 요약 |
|---|---|---|---|
| Introducing Genspark AI Meeting Notes | 2025-08-12 | https://www.genspark.ai/blog/genspark-ai-meeting-notes | Apple Watch 더블탭 녹음, iOS/Android 앱. Google/Outlook 캘린더 연동. "Professional notes delivered to all participants within minutes". 화자분리·언어·가격은 언급 없음. |
| Introducing Genspark AI Workspace 6.0 | 2026-07-20 | https://www.genspark.ai/blog/genspark-ai-workspace-6 | "AI today ... still has goldfish memory". SecondBrain이 이메일·회의·채팅·문서·앱·프로젝트를 하나의 지속 컨텍스트로 묶음. SecondBrain Note는 "card-thin AI voice recorder ... so every meeting can turn into notes". |
| Introducing Genspark AI Workspace 4.0: Your AI Employee, Now Everywhere | 2026-04-08 | https://www.genspark.ai/blog/genspark-ai-workspace-4 | Meeting Bot 첫 공식 발표(자동 참가·노트·종료 시 참석자 요약 발송). Speakly에 실시간 번역과 AI Meeting Notes 통합. 모델·가격 미언급. |
| Genspark AI Workspace 3.0: Introducing Your First AI Employee | 2026-03-12 | https://www.genspark.ai/blog/genspark-ai-workspace-3 | 목록에서만 확인(본문 미열람). |
| Genspark AI Workspace 2.0: Don't Type, Just Speak, Work Gets Done | 2026-01-28 | https://www.genspark.ai/blog/genspark-ai-workspace-2 | 목록에서만 확인. 같은 날 보도자료: $100M ARR, Series B $300M, Speakly 출시. |
| Genspark AI Workspace + Series B (한국어) | 2025-11-20 | https://www.genspark.ai/ko/blog/genspark-ai-workspace-and-series-b-funding | 한국어 블로그 목록에서 확인. |
| Announcing Genspark MoA v2: Top Performance with Gemini 2.0 | 2025-02-06 | https://www.genspark.ai/blog/genspark-moa-v2 | 목록에서만 확인. |
| Major Upgrade on Genspark Search: Mixture-of-Agents Powered | 2025-02-10 | https://www.genspark.ai/blog/genspark-moa-powered-search | 목록에서만 확인. |
| Introducing World's First Mixture-of-Agents (MoA) System | 2024-12-18 | https://www.genspark.ai/blog/genspark-mixture-of-agents | 여러 LLM·이미지·번역 모델의 응답을 집계·정제하는 MoA 개념 발표(2차 요약). |
| 도움말: AI Meeting Notes | 날짜 없음 | https://www.genspark.ai/helpcenter/ai-meeting-notes | 녹음·봇·언어·공유·과금의 가장 구체적인 공식 문서. |
| 도움말: SecondBrain | 날짜 없음 | https://www.genspark.ai/helpcenter/secondbrain | 수집 경로·연동 목록·프라이버시. AI Meeting Notes 자동 수집 명시. |
| 도움말: SecondBrain Note | 날짜 없음 | https://www.genspark.ai/helpcenter/secondbrain-note | 스펙·동기화·300분 무료·5크레딧/분·제한사항. |
| 도움말: Speakly | 날짜 없음 | https://www.genspark.ai/helpcenter/speakly | 100+ 언어, Floating Subtitle 실시간 번역, Meeting Notes 크레딧 소모. |
| 제품 페이지: AI Note Taker for Meetings | 날짜 없음 | https://www.genspark.ai/tools/ai-note-taker | Recall.ai, Gemini 2.5 Flash, 19언어, 노트 섹션 구조, 2분 폴링. |

참고: 블로그 목록에 "AI Workspace 5.0" 글은 없다. 4.0 → 6.0으로 건너뛴 것으로 보인다(검색 결과 기준). 한국어 블로그에는 세컨드브레인 전용 글이나 한국 진출 글이 없었다(2026-09-07 기준).

---

## 5. 보도 자료·언론 기사 목록

### 5.1 공식 보도자료

| 매체 | 날짜 | URL | 핵심 문장 |
|---|---|---|---|
| Business Wire (Palo Alto) | 2026-07-21 | https://www.businesswire.com/news/home/20260721503339/en/Genspark-Unveils-AI-Workspace-6.0-Betting-AIs-Next-Breakthrough-Isnt-Models-Its-Context | Eric Jing: "Today, using AI is like collaborating with a genius who has a goldfish memory." SecondBrain Note $199(런칭 $179), SOC 2 Type II·ISO 27001, 70+ 모델, $645M 누적·$2.6B 밸류·$250M ARR·7,000+ 고객. |
| Business Wire | 2026-06-17 | https://www.businesswire.com/news/home/20260617758937/en/... | Series B $100M 연장, 총 $485M, $2.6B 포스트머니, CRO Jamison Powell 선임. (직접 fetch 403 — Yahoo/Las Vegas Sun 미러와 검색 스니펫으로 확인) |
| Business Wire (Yahoo 미러) | 2026-01-28 | https://finance.yahoo.com/news/genspark-launches-ai-workspace-2-150000379.html | 9개월 만에 $100M ARR, Series B $300M, 누적 $460M, 투자자 Emergence·LG·SBI·UpHonest·Pavilion Capital. 일본 진출. |

### 5.2 국내 보도

| 매체 | 날짜 | URL | 핵심 문장 |
|---|---|---|---|
| 블로터 (김수진) | 2026-07-28 | https://www.bloter.net/news/articleView.html?idxno=668967 | "'스마트폰 뒷면에 착' 젠스파크 AI 녹음 카드…텍스트 변환·요약까지". 7/21 출시, $199(약 29만1천원)·런칭 $179, 2분 이상 녹음 자동 전사·요약, COO "버튼 하나를 누르는 직관적인 방식이 대화의 흐름을 깨지 않는 환경". |
| ZDNet Korea (한정호) | 2026-07-24 | https://zdnet.co.kr/view/?no=20260724171937 | 서울 광진구 본다빈치뮤지엄 미디어데이. 3년 1억 달러, 글로벌 100명 추가 채용, LG U+·미래에셋·Microsoft·OpenAI·Anthropic 협력, 국내 모델사와 소버린 AI. COO 웬 상 "한국은 전 세계에서 가장 중요한 시장 가운데 하나". |
| 전자신문 (정현정) | 2026-07-24 | https://www.etnews.com/20260724000283 | Eric Jing: "현재 AI의 기억 기능은 주로 사용자의 말투나 선호도를 기억해 답변을 개인화하는 데 집중돼 있으며, 대부분의 가치는 개별 대화가 끝나는 시점에서 함께 멈춘다". SecondBrain Note $179(약 26만원). |
| 머니투데이 (최태범) | 2026-07-25 | https://www.mt.co.kr/amp/future/2026/07/25/2026072417361541362 | 2023-12 팔로알토 창업(MS·Google·Meta·YouTube 출신). "기억을 잃어버리는 기계와 함께 일하는 셈". CTO Kay Zhu "고급 에이전트 사용자는 0.04%". |
| 바이라인네트워크 (김우용) | 2026-07-24 | https://byline.network/2026/07/24-622/ | "단순히 답변을 개인화하는 기억이 아니라 AI 시스템이 실제 업무를 수행하는 데 활용할 수 있는 기억 체계를 구축했다". |
| 중기이코노미 (김동영) | 2026-07-27 | https://www.junggi.co.kr/news/articleView.html?idxno=37247 | Eric Jing "나도 전화기를 활용해서 녹음을 했었지만 … 배터리가 굉장히 빨리 닳았다", "카드 버튼 하나만 누르면 된다". 저장은 마이크로소프트 클라우드. COO "미팅이 끝나고 아티클 하나 써줘 하면 바로 만들어 줄 수 있다". |
| 인더뉴스 [인더필드] (이종현) | 2026-07-26 | https://www.inthenews.co.kr/news/article.html?no=89739 | "화면 밖에서 이루어지는 회의와 대화까지 연결해 모든 AI 에이전트가 동일한 맥락을 바탕으로 일할 수 있도록 했다". 타깃 직군: 영업·기자·변호사 등 오프라인 데이터 의존 직종. |
| 인사이트 (함철민) | 2026-07-24 | https://www.insight.co.kr/news/564602 | 기억 대상 "과거 프로젝트·의사결정 기록·커뮤니케이션 기록", 사용자가 확인·수정·삭제 가능. |
| 파이낸셜신문 (황병우) | 2026-07-25 | https://www.efnews.co.kr/news/articleView.html?idxno=131207 | "궁극적인 목표는 더 똑똑한 챗봇이 아니라 이전 업무를 기억하고 다음 업무까지 이어 수행하는 AI 시스템". |
| 스타트업레시피 | 2026-07-24 | https://startuprecipe.co.kr/archives/5827126 | 35시간 = "하루 6시간 기준 약 1주일", SOC 2 Type 2·ISO/IEC 27001:2022, 한국은 톱5 시장. |
| 더데일리포스트 (곽민구) | 2026-07-24 | https://www.thedailypost.kr/news/articleView.html?idxno=114784 | "이전 작업 이력을 지속적으로 연계해 실질적 업무를 완료하는 에이전틱 시스템". |
| 데이터넷 (강석오) | 2026-07-24 | https://www.datanet.co.kr/news/articleView.html?idxno=213301 | 기능 요약 위주. 가격·한국 사무소 정보 없음. |
| 씨넷코리아 (윤현종) | 2026-07-24 | https://www.cnet.co.kr/view/?no=20260724153726 | GenMail·AI Design·GenTeam 포함 6.0 전반. |
| AI포스트 (마주영) | 2026-07-25 | https://www.aipostkorea.com/news/articleView.html?idxno=12177 | 엔진 "40+ AI 모델, 150+ 도구, 20+ 프리미엄 데이터셋". 12개월 내 컨설팅·기술지원·CS 인력 채용. |
| AVING (영문, Min Choi) | 2026-07-28 | https://us.aving.net/news/articleView.html?idxno=54103 | "Korean office already operational", 현지 채용, Microsoft Agent 365 런치 파트너, Azure 저장. |
| 파이낸셜리뷰 [현장리뷰] | 2026-07 | http://www.financialreview.co.kr/news/articleView.html?idxno=43775 | 페이지 인증서 만료로 열리지 않음. |

### 5.3 해외 보도

| 매체 | 날짜 | URL | 핵심 문장 |
|---|---|---|---|
| Computer Weekly (Inspect-a-Gadget) | 2026-07-24 | https://www.computerweekly.com/blog/Inspect-a-Gadget/Genspark-AI-Workspace-60-SecondBrain-Note | 4-MEMS + 골전도 센서, 5m 빔포밍, 64GB(약 7,000시간), 영국 런칭가 £150, 일부 폴더블 폰과 자석 비호환. |
| Axios Pro | 2026-06-11 | https://www.axios.com/pro/enterprise-software-deals/2026/06/11/genspark-extension-agentic-workplace | $100M 연장, $2.6B 밸류 (검색 스니펫). |
| TechCrunch (유니콘 목록) | 2026-07-05 | https://techcrunch.com/2026/07/05/... | Series B 총 $485M(LG Technology Ventures·SBI·Emergence 리드), 누적 $645M. SecondBrain Note 단독 기사는 TechCrunch·The Verge·VentureBeat에서 발견 못 함. |
| TechTimes | 2026-06-29 | https://www.techtimes.com/articles/319240/... | OpenAI·Anthropic·Microsoft 파트너십 확대 (본문 403, 검색 제목만). |
| Geeky Gadgets (Julian Horsey) | 2026-07-27 | https://www.geeky-gadgets.com/genspark-secondbrain-ai-recorder/ | GDPR "in progress", 독립 리뷰·정확도 데이터 없음. |
| MindStudio 블로그 | 2026-07-25 | https://www.mindstudio.ai/blog/genspark-second-brain-note-hardware | "input port" 프레이밍 — 진짜 제품은 축적된 컨텍스트. 무료 300분/월 한계 지적. |
| BigGo Finance | 2026-07-21 | https://finance.biggo.com/news/8ca7ed98-794e-4029-a574-c4cff9bb0cb4 | 마그네틱 지갑 케이스 겸 스탠드 포함. Plus/Pro $24.99+/월 무제한 전사. |
| AIToolsReview (영국) | 2026-08-05 | https://aitoolsreview.co.uk/insights/genspark-secondbrain-note | Plaud Note $159·112개 언어·화자 라벨링과 비교. 클라우드 의존·구독 게이팅·생태계 락인을 단점으로. |

---

## 6. 사용자 리뷰·커뮤니티 관찰

### 6.1 한국어

- Threads @tars_agent (2025-08): 애플워치 더블탭 → 젠스파크 실행 → 녹음 종료 후 앱에서 자동 회의록, 구글 캘린더 연동. 기존 워크플로(워치 기본 녹음 → 클로바노트 업로드 → 수동 작성)보다 "번거로움을 덜겠"다. 원한 자동화("구글캘린더에 회의 생성 > 회의 시간이 되면 자동으로 앱이 활성화")는 미구현. 정확도·화자 언급 없음. [https://www.threads.com/@tars_agent/post/DNRy19ViUqH, 확인일 2026-09-07]
- TILNOTE (2025-08-14): "회의 전체 요약, 주요 의논 내용, 각종 논의 주제, 참석자별 행동 항목이 체계적으로 정리". 음성 인식 정확도·화자 분리·다국어 실측 없음(소개 글 성격). [https://tilnote.io/pages/689e05f6eeeef77327dae303, 확인일 2026-09-07]
- Threads @genspark_korea: 2026-03-13 미팅봇 홍보 외, 최근 게시물(2026-08~09)은 모델 업데이트 홍보 위주. 회의록·세컨드브레인 노트 관련 최근 게시물은 확인 시점 피드에서 발견 못 함. [https://www.threads.com/@genspark_korea, 확인일 2026-09-07]
- 한국 앱스토어 리뷰: 회의록 기능 언급 리뷰 미발견. 앱 안정성·크레딧·구독 불만과 "디자인에서 한글 글자가 정확하게 안나오는 오류" 지적. [https://apps.apple.com/kr/app/젠스파크-ai-워크스페이스/id6739554054?see-all=reviews, 확인일 2026-09-07]
- 이랜서 블로그(검색 스니펫)는 "결정 사항과 액션 아이템만 요약해서 슬랙, 이메일로 바로 공유"를 서술하나 실제 본문에는 미팅봇 섹션이 없었다. 해당 문장의 출처는 **미확인**. [https://www.elancer.co.kr/blog/detail/1003, 확인일 2026-09-07]
- 네이버 블로그·Reddit의 한국어 회의록 실측 후기: 검색으로 발견 못 함.

### 6.2 일본어 (실측 자료가 가장 풍부)

- Mac Fan (佐藤彰紀, 2026-08-19) — SecondBrain Note 2인 모의 회의 실측: 숫자 데이터 17건 전부 정확 전사("92万円", "3650万円"), "約·程度" 같은 수식어 뉘앙스 보존. 화자는 "Speaker 1/2"로 타임스탬프와 함께 분리. 생성 문서에 "안건 요약 / 핵심 결정과 근거 / 기한 있는 액션아이템 / 수치 지표 목록 / 전체 전사" 포함. SecondBrain에서 "マンション会議のタスクってなんだっけ"로 질의하면 기한 붙은 액션 3건 반환. 오류 사례: 부정형 "必要がありますね"를 "ありませんね"로 전사(요약 단계에서 문맥으로 보정). 최적 수음 거리 1~5m. [https://macfan.book.mynavi.jp/article/113067/, 확인일 2026-09-07]
- note.com たてばやし淳 (2026-08-26) — 2주 사용: 50분 독백 → 약 14,000자, 회의록 외 슬라이드·이메일 생성, "자신도 언어화 못 한 판단 기준을 AI에 학습". 정확도·화자·단점 서술 없음(호평 일변). [https://note.com/on_consul/n/n758d502e9250, 확인일 2026-09-07]
- WEB3工務店 (2026-08-20): 전사 정확도가 "웹 회의 도구를 확실히 능가", 전사문이 길다, 무제한은 별도 구독 필요, 미팅봇과 크레딧 소모 방식이 다름. 비교표: SecondBrain Note $199 / 300분 무료 / Plus $20 vs PLAUD Note ¥30,800 / 300분 / ¥40,000년 vs Notta Memo ¥23,500. 글에 "112 languages"로 표기되어 있으나 이는 Plaud 스펙과 혼동 가능성 — **미확인**. [https://web3koumuten.com/2026/08/20/secondbrain-note-review/, 확인일 2026-09-07]
- AI氣道 (2026-04-10, 4.0 라이브 리뷰): 온라인(Zoom/Meet/Teams)과 오프라인(Apple Watch) 모두 커버하는 점을 "Genspark의 독자성"으로 평가. 기능 과다로 신규 사용자 탐색 어려움. [https://ai-kidou.jp/genspark-4-ai-meeting-notes/, 확인일 2026-09-07]
- チャエンのAI研究所 (2025-08-22, 2026-08-10 갱신): 노트는 요약·전사·액션아이템("誰が、いつまでに、何をするか")의 3종. 당시 SOC 2·ISO는 "2025年 取得目標" 상태였음. [https://digirise.ai/chaen-ai-lab/apple-watch-genspark-ai/, 확인일 2026-09-07]

### 6.3 영어

- Julian Goldie: "I tested GenSpark AI meeting notes for weeks", 정확도 "90-95% accurate in my testing", 구조화된 노트·원클릭 공유, 인터넷 필수. 화자 라벨 언급 없음. 마케팅 성향 블로그. [https://juliangoldie.com/genspark-ai-meeting-notes/, 확인일 2026-09-07]
- AI Dev Chronicles (2026-03-13, 2026-09-06 갱신): "AI-generated summaries may contain recognition errors in technical terms and proper nouns", 공유 전 수동 검증 권고, 녹음 동의 필요. [https://ai-dev-blog.com/en/post/78-genspark_ai_meeting_notes-en, 확인일 2026-09-07]
- Tom's Guide "I used this AI note taker to record my meetings for a week": 본문 확보 실패(잘림/403). 검색 스니펫상 "회의 전사를 내 이름 언급 기준 일일 to-do로 바꾸는 프롬프트가 잘 작동". 대상 제품이 SecondBrain Note인지 본문으로 확정 못 함 — **미확인**. [https://www.tomsguide.com/ai/..., 확인일 2026-09-07]
- Reddit 실사용 스레드: 검색으로 발견 못 함.

---

## 7. 회사·사업 정보

- 법인·본사: Genspark Inc.(앱 개발사 표기 GENSPARK INC; 앱 패키지·구 프라이버시 도메인은 MainFunc), 캘리포니아 팔로알토. [https://apps.apple.com/us/app/genspark-ai-workspace/id6739554054; businesswire 2026-07-21, 확인일 2026-09-07]
- 창업: 2023년(머니투데이는 2023-12), 창업자 Eric Jing(CEO)·Kay Zhu(CTO, 전 Baidu), COO Wen Sang, CRO Jamison Powell(2026-06 선임). [https://www.mt.co.kr/...; https://www.eesel.ai/blog/genspark-ai-review (검색 스니펫); businesswire 2026-06-17, 확인일 2026-09-07]
- 펀딩: Series B 총 $485M(2026-06-17 $100M 연장 포함), 누적 $645M, 포스트머니 $2.6B(2026-03 $1.6B에서 상승). 투자자: Emergence Capital, LG Technology Ventures, SBI, UpHonest, Pavilion Capital(Temasek), Sozo Ventures, 미래에셋(한국). Dealroom은 Salesforce Ventures·Zoom·Tencent·Box도 캡테이블에 표기. [businesswire 2026-06-17 (미러); https://dealroom.co/companies/genspark-1/; https://finance.yahoo.com/news/genspark-launches-ai-workspace-2-150000379.html, 확인일 2026-09-07]
- ARR: 2026-01 $100M(9개월) → 2026-07 $250M(12개월). 기업 고객 7,000+. [businesswire 2026-01-28, 2026-07-21, 확인일 2026-09-07]
- 직원 수: 상충. GetLatka 41명(2026-02), Dealroom "fewer than 100", 검색 스니펫 "~143명(2026-03)". ZDNet Korea는 "글로벌 100명 추가 채용" 계획. → **미확인**. [https://getlatka.com/companies/genspark.ai; https://dealroom.co/companies/genspark-1/; https://zdnet.co.kr/view/?no=20260724171937, 확인일 2026-09-07]
- 해외 거점: 싱가포르·일본(Dealroom), 2026-01 일본 진출 발표, 2026-07-21 도쿄 6.0 발표. [https://dealroom.co/companies/genspark-1/; yahoo 2026-01-28, 확인일 2026-09-07]
- 한국: 2026-07-24 공식 진출 선언, 3년 1억 달러(약 1,475억원) 투자, LG U+ 파트너·미래에셋 투자자, 국내 리셀러·SI 협력, 소버린 AI 지원. "Korean office already operational"(AVING), 현지 채용. 한국 지사장 이름·지사 규모는 **미확인**. 한국어 마케팅 채널: Threads @genspark_korea, 한국어 블로그(/ko/blog), 한국어 앱스토어 리스팅, 한국 배송 샵(shop.genspark.ai/ko-kr). [https://zdnet.co.kr/view/?no=20260724171937; https://us.aving.net/news/articleView.html?idxno=54103; https://shop.genspark.ai/ko-kr/..., 확인일 2026-09-07]
- 보안·규정: SOC 2 Type II, ISO 27001 보유; ISO 42001·GDPR 진행 중. 데이터 Azure 저장. 비즈니스 플랜 Zero Training·Zero Retention. 개인 플랜 검색 데이터의 학습 사용 기본값은 LayerX(2026-01-30)가 "opt-out 필요"로 지적 — 공식 문서로 재확인 못 함. [https://www.genspark.ai/business; https://www.genspark.ai/privacy; https://layerxsecurity.com/generative-ai/genspark-risks-and-vulnerabilities/, 확인일 2026-09-07]

---

## 8. HeyMoa 관점에서 특히 주목할 점

### 8.1 결정·액션아이템 구조화
- Genspark의 공식 노트 스키마는 이미 "key decisions"를 별도 섹션으로 갖고, 액션아이템에 "담당자 + 기한(발화된 경우)"을 붙인다. Mac Fan 실측은 "핵심 결정과 근거(rationale)"까지 출력됐다고 보고한다. → "결정을 근거와 함께 축적"이라는 HeyMoa의 P1 서술이 회의 단건 수준에서는 이미 경쟁사 출력에 포함된다. HeyMoa의 차별은 단건 요약이 아니라 **회의 간 결정 이력·변경 추적·충돌 감지**에 있어야 한다.
- 결정의 "확정 주체(사람)"를 묻는 단계는 Genspark에 없다. 노트는 편집 가능하지만 되돌리기·버전 이력이 없고, 전사문은 편집 불가. 사람 확정·버전 이력은 빈 자리다.

### 8.2 회의 간 기억
- SecondBrain은 HeyMoa가 말하는 "회의 간 현재성"을 개인 단위의 지속 메모리로 구현한다. 회의록이 자동 유입되고 자연어 질의("그 회의 태스크가 뭐였지")에 기한 붙은 액션을 되돌려 준다(Mac Fan 실측).
- 다만 공개 자료 어디에도 "이전 결정과의 충돌 감지", "결정 변경의 원장(ledger)"은 없다. 기억은 검색·문맥 주입용이며, 프로젝트 단위 결정 상태 기계는 아니다. 이 구분이 HeyMoa 방어선이다.
- SecondBrain은 개인 소유("only accessible to you") 모델이다. 팀 공유 메모리는 GenTeam 채널을 통해 간접 구현된다. 소규모 팀의 공동 결정 원장이라는 포지션은 비어 있다.

### 8.3 외부 도구 실행
- Genspark는 회의 후 Super Agent가 후속 이메일 초안·브리핑 문서·슬라이드·대시보드를 만들고, Notion·Slack·HubSpot·Salesforce·Google Workspace·Microsoft 365 커넥터를 가진다. "승인 게이트"와 "자료 문답"은 이미 있다 — 결정 원장의 [승인 게이트 비차별화] 판단과 일치한다.
- 반면 "액션아이템 → 이슈 트래커(Linear/GitHub/Jira) 생성 → 완료 상태를 회의록으로 환류"하는 개발팀 특화 루프는 공개 자료에서 확인되지 않는다. 학생·개발자 팀에 필요한 외부 결과 환류는 여전히 열린 공간이다.

### 8.4 한국어
- 공식 자료는 한국어 지원을 명시(앱 19개 언어 중 한국어, Speakly 한국어, 한국 진출)하지만 **한국어 회의 전사·화자분리 실측은 어디에도 없다**. 일본어 실측(Mac Fan)은 좋은 결과를 보였으나 부정형 오인식 사례가 있었다 — 한국어에서도 종결어미·부정 표현 오류가 결정 문장의 의미를 뒤집을 위험이 있다. HeyMoa가 한국어 결정 문장 검증(사람 확정)을 내세울 근거.
- 한국 진출 3년 1억 달러 투자와 LG U+ 파트너십은 한국어 마케팅이 빠르게 강화될 것을 시사한다. 엔터프라이즈·리셀러 중심이므로 학생·사이드프로젝트 팀과는 채널이 다르다.

### 8.5 대면 회의
- Apple Watch 더블탭 + SecondBrain Note($179~199)로 대면 회의 입력을 하드웨어까지 내려 해결했다. 폰 마이크만 사용(시스템 오디오 미지원)이라 하이브리드 회의는 봇과 녹음을 따로 써야 한다.
- 대면 회의 파일은 "업로드해서 사후 전사"가 기본이며, 실시간 대면 전사·현장 표시는 Speakly의 자막 기능에 분리돼 있다. 대면 회의 중 결정 후보를 실시간으로 띄우고 그 자리에서 확정받는 흐름은 없다.

### 8.6 가격·접근성 (소규모 팀 관점)
- 녹음형 회의록은 시간 제한 없이 무료 크레딧 범위에서 쓸 수 있고, 하드웨어 무료 300분/월. 학생 팀에게 진입 장벽이 낮다. HeyMoa가 "무료로 전사만" 경쟁을 하면 진다는 뜻이다.
- 크레딧 과금은 봇·요약 처리 단계에 걸리며 분당 단가가 비공개다. 예측 가능한 비용은 소규모 팀에 설득 포인트가 될 수 있다.

---

## 9. 확인하지 못한 것 (unverified)

1. genspark.ai 마케팅 페이지(/meetingnotes, /meetingnotes/home, /meetingnotes/recording, /tools/ai-note-taker), 블로그 개별 글, /privacy-policy, /security 직접 WebFetch → HTTP 403 또는 404. r.jina.ai 경유로 /meetingnotes(랜딩 카피 4줄만), /tools/ai-note-taker, 블로그 3편, /privacy, /business는 확보. /meetingnotes/home은 로그인 벽(쿠키 요구), /meetingnotes/recording은 빈 페이지.
2. 요금제별 Meeting Bot 분 한도·분당 크레딧 단가: 공식 문서에 없음. SecondBrain Note의 "약 5크레딧/분"만 확인.
3. 녹음형(워치/폰) 전사 엔진: Gemini 2.5 Flash 명시는 봇형 페이지 기준. Soniox 사용 범위 미명시.
4. 지원 언어 수: 19(Note Taker) vs "all major languages"(도움말) vs 100+(Speakly) vs 12(lilys.ai 영상 요약) vs 112(일본 블로그, Plaud 혼동 의심). 어느 것이 회의록 화자분리 지원 언어인지 확정 못 함.
5. 한국어 회의록 정확도·화자분리 품질: 공개 실측 없음.
6. 회의 간 결정 충돌 감지·결정 변경 이력 기능 존재 여부: 어떤 자료에도 없음(부재로 추정, 확정 아님).
7. 팀 공유 SecondBrain / 프로젝트 단위 메모리 범위: GenTeam과의 관계 미확인.
8. 공개 API·웹훅: 발견 못 함.
9. 직원 수(41 / <100 / ~143 상충), 한국 지사장·지사 인원.
10. X 공식 게시글(5m 수음·2.95mm 스펙 원문)과 Eric Jing X 계정: 403.
11. Product Hunt 런칭(2026-08-10, 142 업보트) 원 페이지: 404. 수치는 2차 스니펫.
12. Tom's Guide 1주 사용기 본문과 대상 제품 확정.
13. 파이낸셜리뷰 현장리뷰(인증서 만료), Series B 연장 보도자료 원문(403), TechTimes 본문(403), Play 스토어 데이터 안전 섹션(본문 잘림).
14. 개인 플랜에서 회의 녹음이 모델 학습에 쓰이는지: 비즈니스 플랜만 "Zero Training" 명시. 개인 플랜의 음성 데이터 학습 사용 여부·opt-out은 공식 문서에서 확정 못 함.
15. Eric Jing 인터뷰·팟캐스트에서 회의록 기술 방향을 직접 말한 1차 자료: 발견 못 함(보도자료 인용문만).
16. 이랜서 블로그 스니펫의 "결정 사항과 액션 아이템만 요약해서 슬랙·이메일 공유, 참석자별 업무 지정" 문장: 본문에서 미발견.
