# "Carrot" 특정 및 Push형(선제적) AI Agent 조사

조사일: 2026-08-01

> 표기 규칙
> - **[확인]** = 출처 URL로 직접 확인한 사실
> - **[추론]** = 확인된 사실에서 도출한 조사자 판단 (근거 명시)
> - **[미확인]** = 찾지 못했거나 검증 실패. 지어내지 않음
>
> 조사 제약: 이번 세션은 WebSearch 예산이 소진되어 **WebFetch(직접 URL + DuckDuckGo lite 엔드포인트)** 로만 수행했습니다.
> 일부 사이트(Platum, ACM DL, YC 디렉터리)는 403/404로 접근 실패했고, 그 경우 2차 출처로 교차 확인했습니다.

---

## 0. 결론 요약 (TL;DR)

1. **"Carrot"은 십중팔구 `Caret`(한글 표기: **캐럿**, caret.so)입니다.** 한국인 창업자가 만든 실시간 AI 미팅 어시스턴트이며, YC Fall 2025 배치, 운영사는 **앳(at)**. 한국어로 "캐럿"이라 부르는 제품을 영문으로 옮길 때 `Carrot`으로 잘못 적는 건 매우 흔한 표기 오류입니다. — **신뢰도: 높음 (85%)**
2. Caret은 실제로 **push형에 가깝습니다.** 마케팅 문구가 명시적으로 "요청하지 않아도 먼저 제안한다"고 말합니다. 다만 **실사용 후기와 마케팅 주장 사이에 간극**이 있습니다(§1.4).
3. **"먼저 해주는 Agent"가 성공한 사례는 존재합니다.** 단, 성공한 것들은 전부 **개인 작업 공간에서, 무시 비용이 0에 가까운 형태**(인라인 고스트텍스트, 백그라운드 노트 생성)입니다. **공유된 사회적 공간(회의 발화·채널)에 끼어드는 push는 거의 예외 없이 백래시를 맞았습니다.** (§3)
4. 백래시 신호는 MS Facilitator 하나가 아닙니다. Meta AI 선제 메시지(2025-07), Cluely(2025), AI 노트테이커 봇 전반의 동의(consent) 반발까지 **최소 4건**을 확인했습니다. (§4)

---

## 1. Carrot 특정

### 1.1 결론: `Caret` (캐럿) — caret.so

**[확인]** 한국어 검색 "캐럿 AI 회의 비서"의 최상위 결과가 `caret.so/ko`이며, 슬로건은 **"나를 더 똑똑하게 만들어주는 AI 미팅 어시스턴트"**.
출처: https://caret.so/ko , https://caret.so/

**"Carrot"이라 지목됐을 개연성 [추론]**
- 한국어 표기가 **"캐럿"** 으로 동일합니다. 영어 `caret`(문자 `^`)은 한국에서 일상 단어가 아니고, `carrot`(당근)은 누구나 아는 단어라 → 역표기 시 `Carrot`으로 적히는 게 자연스럽습니다.
- 나무위키 문서 제목도 **"캐럿(애플리케이션)"** 입니다. (https://namu.wiki/w/캐럿(애플리케이션))
- 팀이 한국 팀이고, "실시간으로 무언가 해주는 Agent"의 레퍼런스로 지목했다는 맥락과 Caret의 포지셔닝이 정확히 일치합니다.
- 실제로 한국어 블로그 리뷰들도 "캐럿(Carat)", "캐럿 AI(Carat AI)" 등 **철자를 제각각 틀리게 씁니다** — 표기 혼동이 실재한다는 방증.

**신뢰도를 100%로 두지 않는 이유 [추론]**: 팀 내부에서 실제 URL을 확인한 게 아니라 구두로 전달됐을 가능성이 크므로, **팀에 "caret.so 맞느냐"고 한 줄 확인받는 것을 권장**합니다.

### 1.2 Caret 7축 정리

| 축 | 내용 |
|---|---|
| **1. 무엇을 하는 제품인가** | 온·오프라인 회의를 실시간 기록·번역·요약하고, **통화 중에 사용자의 문서/과거 미팅에서 답을 찾아 화면에 띄워주는** AI 미팅 어시스턴트. 회의 후에는 팔로업 이메일 초안, 태스크 생성, CRM 기록까지 자동화. 세일즈/BD 직군을 주 타깃으로 함. **[확인]** caret.so |
| **2. 실시간성** | **높음.** "Get real-time answers during calls. Caret pulls context from your docs and past meetings in **under a second**." 회의 중 ① 문서에서 즉답 검색, ② 과거 통화 맥락 참조, ③ **후속 질문 추천**. 음성은 5~10초 후 자동 교정되며 실시간 자막으로 표시. **[확인]** caret.so, namu.wiki |
| **3. 자율성 (pull vs push)** | **Push 지향.** 홈페이지가 명시적으로 "picks up on context and **suggests follow-up questions to keep the conversation moving**" — 사용자 요청 없이 먼저 제안. 통화 전에는 캘린더·이메일·CRM을 **미리 끌어와 한 화면에 준비**. 슬로건 **"Never get caught off guard again."** → 선제성이 핵심 밸류프롭. **단, §1.4의 반증 참고.** **[확인]** caret.so |
| **4. 동작 표면** | **macOS/Windows 데스크톱 앱** (메뉴바 UI) + iOS/Android 앱. 회의 플랫폼: **Zoom, Google Meet, Microsoft Teams, Slack, Webex**. 핵심 차별점 — **봇이 회의에 참가하지 않고 로컬 디바이스에서 녹음** ("미팅에 참여하지 않고, 로컬 디바이스에 녹음 파일을 저장할 수 있습니다"). 화면 공유 시 Caret 창은 숨겨짐. 연동: Slack, Gmail, Notion, Salesforce, HubSpot, Attio, Pipedrive. **[확인]** caret.so, App Store |
| **5. 가격·라이선스** | 상용 SaaS. **Free: $0, 월 200분 크레딧** + AI 노트/요약 + 기본 연동. 유료는 **Lite / Plus / Team / Enterprise**. App Store 인앱결제 기준(원화 추정): Lite **₩14,000/월 (₩129,000/년)**, Plus **₩25,000/월 (₩229,000/년)**, Team **₩44,000/월 (₩449,000/년)**. 연간 결제 20% 할인, 학생 40% 할인, Plus 14일 무료 체험. Enterprise는 문의(커스텀 AI 스킬 생성, 타 툴 콜로그 임포트 포함). **[확인]** caret.so/ko/pricing, App Store · ※ 통화 기호는 페치 과정에서 깨져 표시됨 → **원화 여부는 재확인 필요 [미확인]** |
| **6. 한국어 지원** | **완전 지원.** 한국어 UI/웹사이트, 한국어 STT·요약. 총 **11개 언어**(한국어, 영어, 일본어, 중국어, 스페인어, 프랑스어, 독일어, 베트남어, 힌디어, 인도네시아어, 러시아어). App Store 등록 언어는 한국어·영어. **[확인]** namu.wiki, App Store |
| **7. 출시 상태** | **GA (정식 출시, 활발히 운영 중).** App Store 4.4/5 (리뷰 9개, 한국 스토어 기준 — 표본 매우 적음). 최신 버전 3.0.0 (Liquid Glass 디자인 적용). **[미확인]** 페치된 릴리즈 날짜가 "2025-02-03"으로 나왔으나 Liquid Glass는 2025년 하반기 이후 디자인이라 **날짜 신뢰 불가** — 2026-02-03의 오독 가능성. **[확인]** App Store |

### 1.3 회사·투자

**[확인]** (출처: 유니콘팩토리 https://unicornfactory.co.kr/article/2025092910342967118 , Bloter, 아시아경제 core.asiae.co.kr — DuckDuckGo lite 스니펫으로 3중 교차 확인. Platum 원문 https://platum.kr/archives/271689 은 403으로 직접 접근 실패)

- 운영사: **앳(at)** — 영문 표기는 매체·채널마다 상이: 웹사이트 "**At Your Side Inc.**"(HQ 샌프란시스코), App Store 개발자명 "**At, Inc.**"
- 창업자: **김효준**
- 투자: **2025-09-29, 프리시드 10억원**, **더벤처스(The Ventures) + Y Combinator**
  - ※ 일부 페치 요약이 "10억원 ≈ $7.5M"라 했으나 **이는 오류**입니다. 10억원 ≈ **$700K~750K** 수준. **[확인·정정]**
- **YC Fall 2025 배치** 선발
- 창업팀: **소프트웨어 마에스트로 출신** **[확인]** namu.wiki
- 제품군 2개: **Caret(캐럿)** — 글로벌 기업용 AI 미팅 노트 / **Aside(어사이드)** — 세일즈 특화 AI 미팅 어시스턴트

### 1.4 ⚠️ 중요한 반증 — 마케팅 주장 vs 실사용 후기

이게 HeyMoa에게 가장 값진 데이터 포인트입니다. **[확인]**

- **마케팅(caret.so)**: 1초 내 실시간 즉답, 후속 질문 선제 제안, "Never get caught off guard again"
- **실사용 후기 A** (https://triplelog.tistory.com/entry/caret-ai-meeting-note-review): **"실시간 번역과 자막이 지원되지 않아 라이브 발표를 따라가기 어렵다"**, 녹음 종료 후 요약·제목이 뜨기까지 **수 분 대기**. 한국어 강의인데 요약이 영어로 나오는 언어 설정 버그. 텍스트 편집 불가, 재생 싱크 문제.
- **실사용 후기 B** (https://teamcandid.kr/blog/best-ai-notetaker, 헤드헌팅 스타트업이 6개월간 5종 실사용 비교: 클로바노트·티로·**Caret**·하이퍼노트·Krisp): Caret은 **"실시간 스크립트 정확도"와 IT 용어 인식, 문맥 이해에서 최고**로 평가받았고 **가장 오래 쓴 툴**. 그런데 최종적으로 **Krisp으로 이탈** — 이유는 품질이 아니라 **가격 모델**(분 단위 과금 대신 용량 기반 과금 + 무제한 전사).
- **App Store 리뷰**: **"봇이 회의에 안 들어와서 어색함이 줄었다"** 는 점을 명시적으로 칭찬. 반면 음성 인식 오류와 앱 크래시 지적.

**[추론] 시사점 3가지**
1. **선제성은 마케팅 문구에서 강하고, 실제 체감은 그보다 약할 수 있습니다.** 후기 어디에도 "AI가 먼저 끼어들어 성가셨다"는 불만이 없고, 오히려 "실시간 기능이 기대만큼 안 됐다"는 불만이 있습니다. → **push의 실제 강도는 낮게 튜닝되어 있을 가능성**이 큽니다.
2. **"봇이 회의에 안 들어온다"가 실제 구매 이유로 언급됩니다.** 사회적 마찰(다른 참가자에게 보이는 것)을 없앤 게 먹혔습니다.
3. **이탈 사유가 품질이 아니라 과금 모델(분 단위)이었습니다.** 실시간 처리는 비싸고, 분 과금은 이탈을 유발합니다. HeyMoa 가격 설계 시 직접적 교훈.

### 1.5 배제한 다른 "Carrot" 후보들

전부 확인했고, **회의·협업 실시간 Agent 맥락과 무관**하다고 판단합니다. **[확인]**

| 후보 | 정체 | 배제 사유 |
|---|---|---|
| **Carrot Labs** (carrotlabsai.co) | **YC W26**, SF, 2명. AI 에이전트 **연속 파인튜닝/품질 개선 플랫폼**. "Make Your AI Agents Faster and Better" | AI 인프라 B2B 툴. 회의·실시간 어시스턴트 아님. **단, YC W26 + "AI Agent" 키워드 때문에 혼동 여지는 있음** — 2순위 후보로 남겨둠 |
| **Carrot** (carrot.io) | **시야검사(visual field testing) 의료기기** | 완전 무관 |
| **CARROT** (meetcarrot.com) | iOS/Mac **"사디스틱한 성격의" 생산성·날씨 앱** 시리즈 | 개인용 노벨티 앱. 팀 협업 아님 |
| **Carrot Fertility** | 미국 **HR 난임/가족계획 복리후생** 플랫폼 | HR 벤핏. 회의 맥락 무관 (과업 힌트의 "HR 도구" 항목에 해당 → 무관하다고 보고) |
| **Lucky Carrot** | **직원 인정·리워드(employee recognition)** 플랫폼 | HR 인게이지먼트. 실시간 Agent 아님 |
| **Carrot** (Product Hunt, "Remote teams communicate differently") | 원격팀 **비동기 사내 커뮤니케이션** 툴 | 비동기 전용, **실시간의 정반대**. 현재 활성 여부 **[미확인]** |
| **Carrot-i** (carrot-i.com) | 한국 **제조·금융 데이터/예측 AI 솔루션** | B2B 데이터 분석. 회의 무관 |
| **CarrotAI** (github.com/Xingsandesu/CarrotAI) | 오픈소스 SSE 스트리밍 챗 에이전트 | 개인 OSS 프로젝트 |
| **Karrot / 당근** | 중고거래 마켓플레이스 | 완전 무관 |
| **Carrot** (Product Hunt, "PRD 작성") | PRD 작성 도구 | 실시간 아님 |

---

## 2. Push형(선제적) AI Agent 카탈로그 — 7개 제품

과업이 요구한 "최소 5개"를 충족하고, **push 강도 순서**로 정렬했습니다.

### 2.1 Microsoft Teams Facilitator — **push 강도: 최상 (그리고 백래시 사례)**

| 축 | 내용 |
|---|---|
| 제품 | 회의를 집중·정리·실행 지향으로 유지하는 Teams 내장 AI 에이전트 **[확인]** learn.microsoft.com/en-us/microsoftteams/facilitator-teams |
| 실시간성 | 회의를 **실시간으로 듣고**, 참가자가 묻기 **전에** 답을 먼저 제시. "ambient and always ready"를 지향 **[확인]** |
| 자율성 | **완전 Push.** 호출 없이 개입 |
| 표면 | Microsoft Teams 회의 (Windows/macOS/모바일/웹) |
| 가격 | M365 Copilot 라이선스 부속 **[미확인]** — 단독 가격 확인 못 함 |
| 한국어 | **[미확인]** |
| 출시 | 2026 초 도입 → **2026-07 초 Targeted Release** → **2026-07 말 GA** 예정. GA 실제 완료 여부 **[미확인]** |
| **백래시** | **직원·IT 관리자 반발.** 핵심 불만: **"어시스턴트와 감시의 경계를 넘었다"**, 민감한 맥락에서 충분한 동의 없이 자동 전사·분석. Microsoft는 **회의 중(in-meeting) 토글**을 출시 — Copilot/Facilitator/Recap을 통화 중에 끌 수 있게 함. **[확인]** enterprisedna.co, twinstrata.com, toolradar.com |
| **미해결 결함** | 토글 권한이 **주최자/발표자에게만** 있음 → 개별 참석자는 스스로 못 끔. **동의가 여전히 중앙집중적**. **[확인]** |

> ※ 팀이 이미 확보한 "2026-07 백래시 → 미드미팅 토글" 사실과 **일치**합니다. 다만 확인된 출처들이 전부 **2차 매체(뉴스 애그리게이터)** 이며, Microsoft 공식 발표문은 이번 조사에서 **직접 확인 못 했습니다 [미확인]**. Facilitator 담당 조사자가 learn.microsoft.com / Message Center 공지로 1차 확인 권장.

### 2.2 Cluely — **push 강도: 중 (하지만 사회적 백래시 최대)**

| 축 | 내용 |
|---|---|
| 제품 | 회의·통화를 실시간으로 듣고 **화면에 보이지 않는(invisible)** 오버레이로 답변·노트·후속 질문을 제공 **[확인]** cluely.com |
| 실시간성 | **300ms 응답**, 전사 정확도 95% 주장 |
| 자율성 | **실제로는 Pull 우세.** `Cmd/Ctrl + Enter`로 사용자가 트리거. 다만 대화는 **상시 청취**하며 맥락을 미리 쌓아둠 → **"준비는 push, 발화는 pull"** 하이브리드 **[확인]** |
| 표면 | 데스크톱 앱 + iOS. Zoom/Slack/Webex/Teams/Meet. **봇 미참가**, 화면 공유·녹화에 안 잡힘 |
| 가격 | **[미확인]** — 홈페이지에서 확인 실패 |
| 한국어 | **12개 이상 언어** 지원(영어/중국어/스페인어 명시). 한국어 포함 여부 **[미확인]** |
| 출시 | 정식 출시(App Store/데스크톱 다운로드 가능) |
| **백래시** | **대규모.** 전신 "Interview Coder"로 면접 부정행위 도구로 출발 → 창업자 Roy Lee **컬럼비아대 정학**, $5.3M 유치. "cheat on everything" 마케팅으로 광범위한 비난. **이후 "AI meeting assistant"로 리브랜딩** 하며 도발적 마케팅 철회. **[확인]** techcrunch.com/2025/04/21/..., sfstandard.com/2025/07/18/..., aichief.com, medium.com/utopian |

**[추론]** Cluely의 교훈은 "push 자체"가 아니라 **"보이지 않게(invisible) 개입한다"** 는 포지셔닝이 사회적 신뢰를 파괴했다는 것입니다. 같은 "봇 미참가/비가시성"이 Caret에서는 **칭찬**받고 Cluely에서는 **비난**받았습니다 — 차이는 **누구를 속이는가**(동료 vs 면접관/거래상대)의 프레이밍.

### 2.3 Otter Meeting Agent — **push 강도: 상 (자동 참가·자동 실행)**

| 축 | 내용 |
|---|---|
| 제품 | AI 노트테이커 + 에이전트. 실시간 전사, 화자 인식, 요약, 액션아이템, 세일즈 콜 코칭 팁 **[확인]** otter.ai/meeting-agent |
| 실시간성 | 실시간 다국어 전사 + 라이브 화자 인식 + 즉시 요약 |
| 자율성 | **Push.** 캘린더 연동으로 **예정된 회의에 자동 참가**, 요약·액션아이템 자동 생성, **연동 툴로 데이터 자동 푸시**(워크플로 자동 실행) |
| 표면 | Zoom/Meet/Teams, Mac·Windows 데스크톱(봇 없는 녹음도 지원), iOS/Android, 웹, Chrome 확장 |
| 가격 | Basic **무료**, Business **$19.99/user/월**(7일 체험), Enterprise 커스텀 |
| 한국어 | **미지원.** 전사 지원 언어 = 영어, 프랑스어, 스페인어, 일본어, 독일어, 중국어(만다린) **[확인]** |
| 출시 | **GA.** 4,000만+ 사용자 주장 |

### 2.4 Zoom AI Companion 3.0 — **push 강도: 상 (플랫폼 번들)**

| 축 | 내용 |
|---|---|
| 제품 | Zoom Workplace 전반에 걸친 에이전틱 AI. "free up my time", 회의 준비, 그룹 지원, **in-meeting recommendations** **[확인]** news.zoom.com/zoomtopia2025/ |
| 실시간성 | 회의 중 추천 제공 |
| 자율성 | **Push 지향.** "reactive support → proactive workflow automation" 전환을 명시적 포지셔닝으로 삼음 |
| 표면 | Zoom Workplace, 신규 웹 인터페이스, Zoom Docs |
| 가격 | **[미확인]** — 역사적으로 유료 Zoom 플랜에 무상 번들이었으나 3.0 기준 재확인 필요 |
| 한국어 | **[미확인]** |
| 출시 | Zoomtopia 2025(2025-09) 발표 → **2025-12 롤아웃 시작 → 2026-03까지 기능 확대**. Personal workflows는 **베타** |

### 2.5 Google Meet + Gemini ("Take notes for me") — **push 강도: 중 (조용한 백그라운드)**

| 축 | 내용 |
|---|---|
| 제품 | Gemini가 회의를 실시간 전사·요약하고 액션아이템 추출, Google Docs에 자동 저장 **[확인]** Google Workspace 지원문서 |
| 실시간성 | 백그라운드 실시간 캡처 |
| 자율성 | **Push이되 조용함.** 켜두면 요청 없이 노트 작성 → **회의 후 이메일 리캡 자동 발송**. 회의 흐름에 발화로 끼어들지 않음 |
| 표면 | Google Meet (데스크톱/Android), Google Calendar/Greenroom에서 사전 활성화, 대면 회의도 지원 |
| 가격 | Google AI Pro/Ultra 구독자 + 일부 Workspace 비즈니스 플랜. **관리자가 자동 활성화 가능** |
| 한국어 | **[미확인]** |
| 출시 | GA. 권장 회의 길이 15분~8시간 |

**[추론]** 이게 **"백래시 없이 성공한 push"** 의 대표 사례입니다. 이유는 §3.2 참조.

### 2.6 Read AI — **push 강도: 중상 (실시간 코칭까지)**

| 축 | 내용 |
|---|---|
| 제품 | 실시간 미팅 노트·토픽·액션아이템 + **Speaker Coach**(발화 피드백) + engagement score **[확인]** read.ai |
| 실시간성 | 실시간 노트 및 라이브 제안 |
| 자율성 | **하이브리드.** 초대되면 자동 녹음·리캡 전달(push), 요약·검색은 수동 트리거도 가능(pull) |
| 표면 | Meet/Teams/Zoom/Webex, Gmail/Outlook/Slack, Salesforce/HubSpot/Notion/Asana/Linear/Jira, Windows/macOS/iOS/Android/Chrome 확장. 최근 **Claude Connector, ChatGPT App** 연동 추가 |
| 가격 | **월 5회 무료**(신용카드 불필요) + 유료 티어. 유료 금액 **[미확인]** |
| 한국어 | **20개 이상 언어** 지원 주장. 한국어 포함 여부 **[미확인]** |
| 출시 | GA |

### 2.7 Caret — §1.2 참조 (push 강도: 상, 단 실사용 체감은 중)

---

## 3. 핵심 질문: "먼저 해주는 Agent"는 성공했는가?

### 3.1 성공한 push 사례 (확인된 것)

| 사례 | 무엇을 했나 | 왜 성공했나 [추론] |
|---|---|---|
| **GitHub Copilot 인라인 고스트텍스트** | 요청 없이 에디터에 회색 텍스트로 코드 제안. **[확인]** code.visualstudio.com, docs.github.com | **무시 비용이 0.** 계속 타이핑하면 사라짐. 아무도 안 봄. 되돌릴 필요 없음 |
| **Google Meet "Take notes for me"** | 요청 없이 노트 작성 + 회의 후 리캡 자동 발송 **[확인]** | **회의 중에는 완전히 침묵.** 산출물이 회의 종료 후에만 등장 |
| **Otter 자동 참가·자동 액션아이템** | 캘린더 보고 알아서 참가, 결과를 연동 툴에 push. 4,000만 사용자 **[확인]** otter.ai | **작업이 아니라 결과물을 push.** 사용자 주의를 실시간으로 요구하지 않음 |
| **Caret의 "봇 없는 로컬 녹음"** | 회의에 봇이 보이지 않음 → App Store 리뷰가 이를 명시적 구매 이유로 언급 **[확인]** | **다른 참가자에게 사회적 비용을 전가하지 않음** |

**[확인] 학술적 뒷받침**: *"Assistance or Disruption? Exploring and Evaluating the Design and Trade-offs of Proactive AI Programming Support"* (Pu et al., CHI 2025, arXiv:2502.18658, DOI 10.1145/3706598.3713357). 참가자 18명, 3가지 인터페이스 변형(prompt-only / proactive agent / proactive agent + presence·context) 비교.
- **선제적 에이전트는 prompt-only 대비 효율을 높였다** — push의 효용은 실증됨
- **동시에 워크플로 중단(disruption)을 유발했다**
- **presence indicator와 interaction context를 추가하면 중단이 줄었다** → "AI가 지금 뭘 하고 있는지 보이게 하는 것"이 완화책
- 결론: **"proactivity는 개인의 작업 프로세스에 맞춰 조정되어야 하며 획일적으로 적용하면 안 된다"**
- 부수 수치: 선제적 지원은 사용자 해석 시간을 **약 45% 감소**시키지만 **체감 중단은 증가** (※ 이 45%는 2차 스니펫에서 확인 — 원문 대조 **[미확인]**)

### 3.2 실패한 push 사례

| 사례 | 무엇이 실패했나 | 왜 [확인/추론] |
|---|---|---|
| **Clippy / Office Assistant (1997~2007)** | 선제적 도움말의 원형이자 대표적 실패. 밈으로 남음 **[확인]** | "맥락을 무시하고, 흐름을 끊고, 신기함을 유용함으로 착각했다." **사용자 목표 모델링 실패**, 언제 도움이 환영받고 언제 방해인지 구분 못 함. **"맥락 없는 도움은 곧 방해가 된다"** |
| **Microsoft Teams Facilitator (2026)** | 직원·IT 관리자 반발 → Microsoft가 **미드미팅 킬스위치** 출시 **[확인]** | **"어시스턴트와 감시의 경계를 넘었다."** 문제는 유용성이 아니라 **동의(consent)**. 게다가 토글이 주최자에게만 있어 개별 동의는 여전히 미해결 |
| **Meta AI 선제 메시지 (2025-07)** | 사용자에게 먼저 말 거는 챗봇 실험이 유출 → 리텐션 목적이 드러나며 "deeply intrusive" 비판 **[확인]** businessinsider.com, techcrunch.com/2025/07/03/..., winbuzzer.com | **push의 동기가 사용자 이익이 아니라 인게이지먼트 지표**임이 드러나면 즉시 신뢰가 붕괴 |
| **Cluely (2025)** | 부정행위 도구 프레이밍 → 정학·비난 → **리브랜딩으로 후퇴** **[확인]** techcrunch, sfstandard | 실시간 개입이 **제3자를 속이는 데** 쓰인다는 인식 |
| **AI 노트테이커 봇 전반** | 관리자들이 로비/전면 차단 도입, 클라이언트가 봇 있는 회의 거부 **[확인]** Reddit r/sysadmin 등 | 아래 §4 참조 |

### 3.3 [추론] 성공/실패를 가르는 3개 축

확인된 사례들을 관통하는 패턴:

1. **무시 비용 (Cost of Ignoring)** — 고스트텍스트는 무시 비용 0, Clippy/Facilitator는 주의를 강제로 뺏음. **성공한 push는 전부 "안 봐도 되는" 형태**입니다.
2. **개인 공간 vs 공유 사회적 공간** — 내 에디터/내 화면에 뜨는 push는 성공, **여러 사람이 있는 회의 발화·채널에 끼어드는 push는 예외 없이 실패**했습니다. 후자는 나 혼자가 아니라 **타인에게 비용을 전가**하기 때문.
3. **동의의 단위** — Facilitator 백래시의 핵심은 "AI가 유용하냐"가 아니라 **"내가 껐다고 말할 수 있느냐"** 였습니다. Microsoft의 수정안조차 **개별 참석자 단위 동의는 못 줬고** 그게 여전히 지적받고 있습니다.

**[확인] 보조 데이터**: "Background Agents and the Notification Budget" (tianpan.co, 2026-05-13)는 **선제적 AI 에이전트가 사용자당 하루 3~5건의 알림 상한에 부딪힌다**고 주장하며, 주의 예산을 무시하면 리텐션 지표가 역전된다고 경고합니다. ※ 개인 블로그 출처, **1차 데이터 미검증 [미확인]**.

---

## 4. 사용자 백래시 신호 모음 (HeyMoa가 반드시 봐야 할 것)

**[확인]** 출처: Reddit r/sysadmin 등 커뮤니티 스니펫, 관련 기사

1. **관리자들이 아예 차단하고 있음** — read.ai, otter.ai, fireflies.ai 봇에 대해 **로비 강제 + 회의 전체 차단**을 도입. *"보안 관점에서는 그냥 우리 회의에서 전면 금지하고 싶다."*
2. **데이터 유출(spillage) 우려** — *"로컬 녹음은 유출 시 정리할 수 있다. AI를 회의에 넣으면 유출된 내용이 **다른 곳에 존재하게 된다**."*
3. **동의 피로 (consent fatigue)** — 하루에도 여러 봇의 고지를 처리해야 하는 피로. **클라이언트가 봇 있는 회의를 거부하기 시작**.
4. **인지 없는 확산** — 설문상 미국 노동자의 **약 1/3**이 AI 봇이 참석한 회의를 경험했으나, **2/3는 일부 주(州)법이 전원 동의를 요구한다는 사실을 모름**. (원 설문 출처 **[미확인]**)
5. **동의 책임의 잘못된 배치** — 노트테이커 기본 설정은 **동의 확보 책임을 계정 소유자에게 떠넘김**. 봇 자체는 책임지지 않음 → 무단 활성화 가능.
6. **Meta AI 선제 메시지** — 인게이지먼트 목적의 unprompted follow-up이 유출되자 즉각 "침해적" 비판.
7. **MS Teams Facilitator** — §2.1. **push형 회의 Agent가 실제로 롤백에 가까운 조치를 받은 유일한 확인 사례**.

---

## 5. [추론] HeyMoa에 대한 시사점

이건 조사자 판단이며, 팀이 검증해야 할 가설입니다.

1. **"먼저 해주는 Agent"는 방향 자체는 검증됐지만, 회의 중 발화 개입은 현재 시점에서 검증된 실패 영역입니다.** MS가 자원과 배포력을 다 갖고도 한 달 만에 킬스위치를 달았습니다.
2. **Caret이 실제로 취한 포지션은 "조용한 push"입니다** — 회의에 봇을 안 넣고, 내 화면에만, 무시 가능하게. 그리고 **그게 리뷰에서 칭찬받는 지점**입니다. 팀이 Caret을 레퍼런스로 삼는다면, **"실시간 개입"이 아니라 "실시간 준비 + 무시 가능한 표시"** 를 베끼는 게 맞습니다.
3. **동의 UX를 기능이 아니라 1급 설계 요소로 다뤄야 합니다.** Facilitator 백래시의 잔여 불만이 정확히 "개별 참석자 단위 opt-out 부재"입니다. **참석자 단위 opt-out은 아직 아무도 제대로 안 한 빈 자리**입니다.
4. **가격 모델: 분 단위 과금은 이탈 사유로 실제 관측됐습니다** (§1.4 후기 B). 실시간 기능은 원가가 높지만, 분 과금은 사용자가 "쓰면서 아까워하는" 구조를 만듭니다.
5. **한국어 실시간은 여전히 방어 가능한 해자입니다.** Otter는 한국어 전사를 아예 지원하지 않습니다 **[확인]**. Zoom/Gemini/Read AI의 한국어 실시간 품질은 이번 조사에서 확인 못 했습니다 **[미확인]** → **별도 실측 조사 권장**.

---

## 6. 미확인 항목 (후속 조사 필요)

- [ ] **팀 확인**: "Carrot" = `caret.so` 맞는지 한 줄 확인 (2순위 후보: Carrot Labs YC W26)
- [ ] Caret 가격의 통화 단위(원화 여부)와 최신 앱 버전 릴리즈 **정확한 날짜**
- [ ] Caret의 실시간 선제 제안이 **실제 제품에서 어느 정도 강도로 동작하는지** — 직접 설치 실측 권장 (마케팅과 후기의 간극이 큼)
- [ ] MS Teams Facilitator 백래시 및 미드미팅 토글의 **Microsoft 1차 출처**(Learn 문서 / M365 Message Center)
- [ ] Teams Facilitator / Zoom AI Companion 3.0 / Gemini in Meet의 **한국어 지원 여부 및 실시간 품질**
- [ ] Cluely 가격, Read AI 유료 가격
- [ ] "미국 노동자 1/3이 AI 봇 회의 경험" 설문의 원 출처
- [ ] Zoom AI Companion 3.0 가격 정책(유료 플랜 번들 유지 여부)
- [ ] Product Hunt의 "Carrot — Remote teams communicate differently"(비동기 사내 커뮤니케이션) 현재 생존 여부 — carrot.io 도메인이 의료기기 회사로 넘어간 것으로 보임

---

## 7. 출처 목록

**Caret / 앳(at)**
- https://caret.so/ , https://caret.so/ko , https://caret.so/ko/pricing
- https://apps.apple.com/kr/app/caret-your-meeting-assistant/id6745173181
- https://play.google.com/store/apps/details?id=at.studio.caret&hl=ko
- https://namu.wiki/w/캐럿(애플리케이션)
- https://unicornfactory.co.kr/article/2025092910342967118 (프리시드 10억, 더벤처스+YC)
- https://platum.kr/archives/271689 (403 — 스니펫으로만 확인)
- https://triplelog.tistory.com/entry/caret-ai-meeting-note-review (실사용 후기, 단점)
- https://teamcandid.kr/blog/best-ai-notetaker (5종 6개월 비교, Caret→Krisp 이탈)
- https://news.hada.io/topic?id=19054

**Microsoft Teams Facilitator**
- https://learn.microsoft.com/en-us/microsoftteams/facilitator-teams
- https://enterprisedna.co/resources/news/microsoft-teams-meeting-ai-kill-switch-copilot-facilitator-2026/
- https://www.twinstrata.com/microsoft-reverses-course-on-teams-ai/
- https://toolradar.com/blog/how-to-turn-off-copilot-teams

**Cluely**
- https://cluely.com/
- https://techcrunch.com/2025/04/21/columbia-student-suspended-over-interview-cheating-tool-raises-5-3m-to-cheat-on-everything/
- https://sfstandard.com/2025/07/18/cluely-startups-roy-lee-columbia-cheating-viral-tiktok/
- https://aichief.com/news/ai-startup-cluely-faces-backlash-for-cheating-tool/

**Otter / Zoom / Google / Read AI**
- https://otter.ai/meeting-agent
- https://news.zoom.com/zoomtopia2025/
- https://www.read.ai/

**Meta AI 선제 메시지 백래시**
- https://techcrunch.com/2025/07/03/meta-has-found-another-way-to-keep-you-engaged-chatbots-that-message-you-first
- https://www.businessinsider.com/meta-ai-studio-chatbot-training-proactive-leaked-documents-alignerr-2025-7
- https://winbuzzer.com/2025/07/04/meta-trains-ai-chatbots-to-proactively-message-users-sparking-intrusion-concerns

**연구·분석**
- https://arxiv.org/abs/2502.18658 — Pu et al., *Assistance or Disruption?* (CHI 2025)
- https://dl.acm.org/doi/10.1145/3706598.3713357 (403 — arXiv로 대체 확인)
- https://arxiv.org/pdf/2601.10253 — *Developer Interaction Patterns with Proactive AI: A Five-Day Field Study* (초록 미확인)
- https://link.springer.com/article/10.1007/s12599-024-00918-y — *When AI-Based Agents Are Proactive: Implications for User Autonomy*
- https://dail.human.cornell.edu/projectsdail/proactive-ai-assistance
- https://tianpan.co/blog/2026-05-13-background-agents-notification-budget-attention-economy (개인 블로그)

**기타 Carrot 후보 (배제)**
- https://carrotlabsai.co , https://www.ycombinator.com/companies (검색 실패) , https://carrot.io , https://meetcarrot.com , https://www.carrot-i.com , https://github.com/Xingsandesu/CarrotAI
