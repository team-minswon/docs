# Gemini in Google Meet

조사일: 2026-08-01 · **재확인: 2026-08-11** (Decisions 언어 정책·Ask Gemini 확대 — 판정 1건 정정) · 감시 주기: 월 1회

원본 조사는 2026-08-01 기업별 심층(02-google, legacy 동결)이다. 단계·조건 이름의 정의는 [landscape](../landscape.md)를 따른다.

## 개요

Google은 회의 노트를 독립 제품으로 팔지 않는다. **Workspace 좌석에 딸려오는 기본 기능**으로 만들었고, 그 결과 이 시장의 바닥 가격을 스스로 0으로 끌어내렸다.

기능은 다섯 층에 흩어져 있다. 기록은 Meet 온라인 회의에 대면 회의(Beta)와 타 플랫폼 회의가 붙는 중이고, 생성은 Gemini의 "Take notes for me"가 노트를 네 섹션(Summary · Decisions · Next steps · Details)으로 쓰며, 저장은 Google Doc → Drive 회의별 하위폴더 → Meet 홈 허브로 정리되고, 지식화는 Drive Projects와 Gemini Notebook(구 NotebookLM)이 받고, 실행은 Workspace Studio가 받는다. 2026-04-23 Cloud Next '26에서 발표한 Workspace Intelligence가 이 층들을 잇는 시맨틱 레이어로 선언됐다.

"Gemini가 회의록을 만든다"는 한 문장으로는 이 구조를 읽을 수 없다. 층마다 별도로 롤아웃되고, **한국어가 층마다 다르게 걸린다.**

## 단계 위 위치
| 단계 | Google의 도달점 | 근거 |
|---|---|---|
| 기록(A1) | 온라인 GA. 대면은 Beta(Android 기기를 회의 자리에 두는 방식), Zoom·Teams 회의는 2026-04-23 발표 후 롤아웃 공지 없음 | 대면 노트 지원문서 · Cloud Next '26 |
| 이해(A2) | 자동 언어 감지 GA(8개 언어). Visual screenshots가 슬라이드·차트를 노트에 삽입, Q3 2026 GA 예고 | 2026-03-26 · 2026-07-27 |
| 압축(A3) | GA + 대규모 채택. **이 칸은 사실상 종료됐다** | Cloud Next '26 |
| 추출(A4) | Next steps 섹션(한국어 O) + **Decisions 섹션(한국어 Beta 한정, 2026-08-11 확인)** | 2026-04-30 · 2026-08-11 |
| 구조화·확정(A5) | **Decisions 4상태까지 갔다** — Aligned / Needs further discussion / Disagreed / Shelved. 다만 회의 시점 스냅샷이고 사람의 확정 절차·상태 전이는 없다 | 2026-04-30 |
| 축적·회상(A6) | Drive Projects("always up-to-date, shared knowledge base") + Meet 홈 허브 + Ask Gemini in Drive. **결정의 변경 이력은 다루지 않는다** | 2026-04-22 · 2026-07-21 |
| 판단·개입(A7) | **없다** | — |
| 실행(A8) | Workspace Studio가 "When meeting outputs are ready" 트리거로 회의→자동화 파이프라인을 열었다. **사람의 승인·검토 스텝은 문서상 없다** | 2026-05-06 · Studio 라벨 전수 |
| 실행 결과 추적(A9) | **없다** | — |

횡단 조건은 이렇게 걸린다.

**X1 언어** — 이 문서에서 가장 중요한 축이고, **2026-08-11에 판정이 바뀌었다.** 노트 본문은 2025-03부터 한국어를 지원하고(8개 언어 중 하나) Next steps도 2025-08부터 한국어이며, **Decisions 섹션도 한국어가 열렸다 — 단 Beta 사용자 한정이다**(아래 정정 절). Ask Gemini in Meet도 2026-02-02부터 한국어다. 즉 **판정은 「부분」이다** — 전면 개방이 아니라 Beta 게이트가 남아 있다. 음성 실시간 번역은 여전히 한국어를 지원하지 않는다(영어↔스페인·프랑스·독일·포르투갈·이탈리아어만).

**X2 기록 환경** — 대면 노트는 여전히 *"only available to Beta users"*고 Android 기기를 회의 자리에 둬야 하며 최소 15분을 권장한다. 그럼에도 2026-04-23에 대면과 Zoom·Teams 회의까지 흡수한다고 발표했다.

**X3 신뢰** — OU·그룹 단위 관리자 제어, 에이전트 데이터 접근 감사, 클라이언트 측 암호화, 주권 제어가 있다. 다만 주권 제어의 데이터 처리·저장 고정 대상은 **미국과 EU뿐**이고 한국 리전 언급이 없다.

**X4 확인 부담** — 노트 4섹션을 **회의 중에 개별로 켜고 끌 수 있다**(Beta). 사용자가 섹션을 신설하거나 프롬프트를 쓰는 방식이 아니라 카탈로그에서 토글하는 방식이다.

**X5 번들·가격** — Business Standard($14) 이상이면 추가 결제 없이 포함되고, Drive 자동 정리와 Meet 홈 허브는 **에디션 제약 없이 전 Workspace 고객**에게 갔다. 반면 최저가 Business Starter($7)에는 AI 노트가 없다.

## 확인된 사실

**Decisions 섹션이 결정을 4상태로 추적한다.** 2026-04-30에 Google은 회의 노트를 네 섹션으로 나누고, Decisions 섹션에서 결정을 **Aligned / Needs further discussion / Disagreed / Shelved**로 분류하기 시작했다([workspaceupdates, 2026-04-30](https://workspaceupdates.googleblog.com/2026/04/new-ways-to-customize-ai-generated-meeting-notes.html)). 우리 [결정 상태값](../../ledger/decisions.md#결정-상태값)가 결정 상태값을 `합의 / 추가논의 필요 / 반대 / 보류` 네 종으로 정한 근거가 이것이다 — 확정/미확정 2분법이 실제 회의와 맞지 않는다는 판단을 Google이 같은 형태로 먼저 상품화했다.

### ⚠️ 2026-08-11 정정 — Decisions 한국어가 열렸다 (Beta 한정)

**2026-08-01 판정 「영어 전용」은 더 이상 참이 아니다.** 헬프센터 원문을 직접 확인했다.

> "This feature is available to all users in English and to **Beta users** in French, German, Italian, Japanese, **Korean**, Portuguese, and Spanish."
> — [support.google.com/meet/answer/14754931](https://support.google.com/meet/answer/14754931) (1차, 접근 2026-08-11)

기준선이었던 2026-04-30 공지의 *"The Decisions section will initially be available in English only"*도 1차로 재확인했다. 즉 **4월 발표 시점의 영어 전용이 기준일까지 사이에 7개 언어 Beta로 완화됐고, 우리는 그것을 놓치고 있었다.**

**X1 판정을 「도달」이 아니라 「부분」으로 쓴다.** 전체 사용자 GA가 아니라 Beta 사용자 한정이고, Workspace Updates 주간 리캡 2026-07-31까지 다국어 GA 공지가 없다. 영어판 헬프 문서와 한국어 로캘판 사이에 기술 불일치가 있는 것도 확인됐다.

**이 정정이 무엇을 건드리나.** [한국어 최우선](../../ledger/decisions.md#한국어-최우선)이 딛고 있던 "글로벌 제품의 한국어는 A1까지는 따라오지만 A4 이후에서 무너진다"는 명제의 **가장 강한 사례가 약해졌다.** 패턴 자체가 사라진 것은 아니다 — 여전히 Beta 게이트가 있고, MS Audio Recap은 한국어가 없으며, Zoom highlights와 Notion 화자 구분은 영어 전용이다. 그러나 **"Google이 Decisions를 영어로 잠갔다"를 단독 근거로 쓰던 문장은 전부 다시 써야 한다.**

한국어 확장의 리드타임은 legacy에 이렇게 정리돼 있다. 노트 본문은 영어 GA에서 한국어까지 약 1년, Next steps는 그 뒤 약 5개월, 자동 언어 감지는 처음부터 8개 언어 동시. **원본 조사가 "추세가 짧아지고 있으므로 Decisions의 한국어 도래를 가정해야 한다"고 판단했고, 그 판단이 3개월 만에 맞았다.**

### Ask Gemini in Meet — 스냅숏이 놓친 것

2026-08-01 조사가 누락한 사실이 둘 더 있다. 둘 다 스냅숏보다 **6개월 앞선** 사건이므로 「변화분」이 아니라 **스냅숏 판정의 정정**이다.

- **한국어 포함 7개 언어 확대** — *"Beginning in early February, it will become available in French, German, Italian, Japanese, Korean, Portuguese, and Spanish."* 롤아웃 2026-02-02 시작(모바일 2026-02-09)
- **Business Standard로 에디션 확대** — 2026-01-26 시작. 이전 대상은 Business Plus · Enterprise Standard · Enterprise Plus였다(2차, 9to5google 2026-01-21). **"Enterprise 전용"이라고 쓰면 부정확하다**

단 Ask Gemini in Meet 자체는 결정·액션아이템을 **나열(list)**하는 A4 수준이다 — *"List key takeaways, decisions, and action items mentioned in the meeting."* 같은 문서에서 status·record·field·edit 검색 시 결정 관련 매치가 0건이다.

**Google Meet을 한 덩어리로 판정하면 오류가 난다.** 한 제품 안에 **Ask Gemini(A4 나열)**와 **Take notes for me의 Decisions 섹션(② 상태 부여)**이 공존한다. 매트릭스에는 기능 단위로 분리해 기재한다.

출처: [workspaceupdates 2026-01-21](https://workspaceupdates.googleblog.com/2026/01/ask-gemini-google-meet-expansion-business-standard.html) · [support.google.com/meet/answer/16024610](https://support.google.com/meet/answer/16024610) (전부 1차, 접근 2026-08-11)

**요약 템플릿이 4섹션 개별 토글 구조다.** 회의 중에 네 섹션을 각각 켜고 끄는 방식이며 2026-04-30 발표 시점 기준 Beta다(*"Section customization and screenshots restricted to Beta users"*). 우리 [요약 템플릿 토글](../../ledger/decisions.md#요약-템플릿-토글)이 요약 템플릿을 **고정 섹션 카탈로그 + 토글**로 정하고 자유 템플릿 작성을 배제한 근거의 절반이 이 관측이다. 나머지 절반은 Microsoft가 아젠다를 입력으로 요구한다는 관측이다 — 이 폴더의 Microsoft 문서에 적혀 있다.

**2026-04-23 Cloud Next '26에서 대면 회의와 Zoom·Teams까지 흡수한다고 발표했다.** 원문은 *"Regardless of whether your meeting is in-person, or hosted on another provider like Zoom or Teams"*다([10 more announcements](https://workspace.google.com/blog/product-announcements/10-more-announcements-workspace-at-next-2026), 접근 2026-08-11 — 채택 수치 4종의 1차 재확인 포함). **이 발표가 "오프라인 대면 우위"라는 차별화 축 하나를 사망시켰다.** 대면 노트가 아직 Beta라는 사실은 시한을 늦추는 조건일 뿐 방향을 되돌리지 않는다.

같은 발표에서 채택 규모가 공개됐다. **직전 달 1억 1천만 명의 회의 참석자가 Google의 AI 노트를 썼고, 전년 대비 8.5배 성장했다.** Workspace 전체로는 30억 사용자·1,300만 고객사다. 네 수치 전부 출처가 legacy 안에 있고 같은 공식 블로그 한 편에서 나왔다(위 링크, 2026-04-23). 다만 읽는 법에 조건이 붙는다 — **30억은 무료 Gmail 계정을 포함한 값이고 유료 좌석 수는 Google이 공시하지 않는다(미확인).** 경쟁 판정에 쓸 수 있는 숫자는 30억이 아니라 1억 1천만이다. 이건 "Workspace를 쓰는 사람 수"가 아니라 **이미 AI 회의 노트를 실제로 써본 사람 수**다.

**Drive Projects가 2026-04-22에 GA했다.** *"curate related files and folders into a central, always up-to-date, and shared knowledge base"* — 관련 파일과 폴더를 상시 최신 공유 지식베이스로 묶는다([workspaceupdates, 2026-04-22](https://workspaceupdates.googleblog.com/2026/04/ask-gemini-in-drive-now-generally-available.html)). 여기에 Gmail이 소스로 추가되고(2026-06-03) Gemini Notebook 리브랜드(2026-07-16)가 이어졌다. 프로젝트 자료를 근거로 답하는 동작은 이미 플랫폼 기본 기능이고, 이것이 [자료 문답 배관](../../ledger/decisions.md#자료-문답-배관)이 프로젝트 자료 문답을 배관으로 강등한 근거다. 단, **Drive Projects가 회의 노트를 소스로 지원하는지는 발표문에 언급이 없다 — 미확인.**

**저장·탐색 공백이 2026-07에 닫혔다.** Drive에 "Google Meet" 폴더가 생기고 **회의별 하위폴더**에 노트·전사·녹화가 자동 정리되며(2026-07-22), 새 Meet 홈페이지가 과거 회의의 노트·녹화·전사를 한곳에 모은다(2026-07-21). 원문은 *"Find meeting notes, recordings, and transcripts from past meetings without digging through your inbox or Drive."* **둘 다 에디션 제약 없이 전 Workspace 고객**에게 갔다. "자료가 흩어진다"를 문제로 서술하는 경로는 이 두 건으로 막혔다.

**Workspace Studio에는 사람의 승인 스텝이 문서상 없다.** 2025-12-03 출시 이후 Studio 관련 공식 업데이트 7건을 전수 확인한 결과 approval·review·confirmation 스텝이 어디에도 문서화돼 있지 않다. 반대 방향으로는 갖춰져 있다 — Meet 트리거("When meeting outputs are ready", 플로우당 최대 100개 회의), Repeat for each(발표문 예시에 "회의 노트로부터 태스크 생성"), 관리자 세분화 제어. **다만 "문서에 없음"이 "제품에 없음"을 보장하지 않는다.**

**가격.** Business Starter $7에는 AI 노트가 없고 Business Standard $14부터 포함된다. 즉 "Google을 쓰니까 공짜"가 성립하는 최소 지출이 사용자당 월 $14다. 한국 원화 정가는 **없다** — `workspace.google.com/intl/ko_kr/pricing.html`은 UI만 한국어고 금액은 전부 USD다. 개인 구독의 원화 가격은 두 공식 도메인이 서로 다르게 표시해(`one.google.com` AI Pro ₩29,000 vs `gemini.google/subscriptions` ₩119,000, 용량도 2TB vs 400GB로 불일치) **원화 정가는 미확정이다. 비교표·제안서에 인용하지 않는다.**

**관리자 기본값이 에디션별로 갈린다.** 2026-09-21부터 Business Standard/Plus는 자동 노트가 기본 ON이고, Enterprise Standard/Plus·Frontline Plus·Google AI Pro for Education은 **기본 OFF**다. 참석자 3명 이상 회의만 활성화하는 세 번째 선택지도 추가됐다([workspaceupdates, 2026-07-16](https://workspaceupdates.googleblog.com/2026/07/new-google-meet-take-notes-for-me-settings-for-admins-and-end-users.html)).

## 겹침과 공백

겹치는 곳이 넓다. 한국어 전사와 종료 시 요약은 우리 ✅ 동작 중이고 Google도 GA다 — 이 칸에서 우리가 얻을 것은 없다. 프로젝트 자료를 근거로 답하는 챗봇은 우리 ✅ 동작 중이고 Drive Projects·Ask Gemini in Drive가 같은 칸에 있다. 회의 산출물의 저장·탐색은 2026-07 업데이트 두 건으로 Google 쪽이 무료·전 고객으로 앞섰다. 결정 상태 4종은 우리가 [결정 상태값은 4종이다](../../ledger/decisions.md#결정-상태값)로 정했고 아직 ❌ 미구현인데, Google은 영어로 이미 내보내고 있다.

비어 있는 곳은 결정의 **시간축**이다. Google의 Decisions는 회의 시점의 스냅샷이고, 회의를 가로질러 같은 결정이 번복되거나 재결정되는 과정을 추적하는 동작은 어떤 발표문에도 없다. 사람이 결정을 확정·기각하고 그 기각이 다음 회의에 반영되는 절차(A5의 판정 질문)도 없다. 충돌 감지(A7)와 실행 결과 추적(A9)는 흔적이 없다. 우리 쪽도 이 칸들은 ❌ 미구현이다.

X 조건 쪽에서는 두 가지가 남아 있다. 한국어 결정 구조화는 Google이 스스로 잠갔고, 회의당 1개 언어 제약 때문에 한영 혼용 회의도 남아 있다 — 자동 언어 감지는 언어를 **전환**할 뿐 동시에 처리하지 않는다. 다만 우리 화자 분리는 ❌ 미구현이고([근거](../../ledger/decisions.md#화자분리-이월)) 한↔영 처리도 아직 요구([근거](../../ledger/decisions.md#화자분리-핵심요구))에 머물러 있다. **비어 있는 칸을 세는 것과 그 칸을 채웠다는 것은 다르다.**

## 위협 판정

Google은 기능으로 겨루는 상대가 아니라 **우리 가격의 하한을 규정하는 제약**이다(`X5`). 그리고 셋 중 그 힘이 가장 강하다.

근거는 두 개다. 첫째, 이미 무료로 쓴 사람이 많다 — 직전 달 1억 1천만 명, 전년 대비 8.5배. "AI로 회의록을 만들어 드립니다"라는 문장은 이 숫자 앞에서 아무 정보가 없다. 둘째, 무료의 범위가 계속 넓어진다. Drive 회의별 자동 정리와 Meet 홈 허브는 **에디션 제약 없이** 전 Workspace 고객에게 갔다. 우리가 A1~A3과 저장·탐색 구간으로 과금하려 하면 경쟁이 아니라 산술이 막는다.

두 번째 층위는 차별화 축 하나가 사망한 사건이다. 2026-04-23에 Google이 대면 회의와 Zoom·Teams까지 흡수한다고 발표한 순간, "우리는 오프라인 대면 회의를 한다"는 서술은 좌표상의 위치가 아니라 실행 시점의 문제로 바뀌었다. 대면 노트가 Beta라는 사실은 그 시점을 늦출 뿐이다.

세 번째 층위는 방향이 우리와 같다는 것이다. Decisions 섹션 4상태와 Drive Projects의 "상시 최신 공유 지식베이스"는 A5·A6를 향한 이동이고, 2026-07 한 달에 저장·탐색 발표가 세 건 나왔다. Google은 "회의록을 만든다"에서 **"회의록이 쌓여서 찾을 수 있게 한다"**로 전선을 옮기는 중이다.

그 압력을 지금 늦추는 것은 두 가지뿐이다. Decisions 한국어가 **아직 Beta 게이트 뒤에 있다는 사실**(2026-08-11 정정 — 「영어 전용」이 아니다)과, Workspace Studio에 사람의 승인 스텝이 문서상 없다는 사실. 둘 다 **Google이 마음을 바꾸면 닫히는 조건**이고, 그래서 감시 항목의 맨 위에 놓는다. 이 조건을 어떻게 쓸 것인가의 판정은 [strategy](../strategy.md)가 한다.

## 감시 대상

| 신호 | 무엇이 흔들리나 |
|---|---|
| **Decisions 섹션의 한국어 지원** | [한국어 최우선](../../ledger/decisions.md#한국어-최우선)의 핵심 근거. **최우선** |
| Workspace Studio에 approval·review 스텝 등장 | [승인 게이트 비차별화](../../ledger/decisions.md#승인-게이트-비차별화)가 이미 내린 판정이 한 번 더 굳는다 |
| 대면 회의 노트 Beta → GA | X2 조건이 닫힌다 |
| Zoom·Teams 회의 노트의 실제 롤아웃 공지 | 같음. 2026-04-23 발표 후 개별 공지 없음 |
| Drive Projects가 회의 노트를 소스로 지원 | A6에서 프로젝트 기억이 겹친다 |
| 회의 간 결정 변경 추적 기능 등장 | 결정의 시간축이 겹친다. 지금은 흔적 없음 |
| 회의당 다국어(한·영 혼용) 동시 처리 | X1 조건이 닫힌다 |
| Workspace 3rd-party 목록에 GitHub·Linear 등장 | 현재 공식 언급은 Asana·Jira·Salesforce·HubSpot |
| 한국 데이터 리전 · 원화 정가 도입 | X3·X5의 조달 조건이 바뀐다 |
| 2026-09-21 관리자 기본값 발효 후 실제 활성화율 | 무료 노출 범위가 예상과 다를 수 있다 |

## 미확인

- **Workspace 유료 좌석 수** — Google이 별도 공시하지 않는다. 30억·1,300만은 무료 계정을 포함한 값이다.
- **Gemini 앱 MAU 2026년 공식 수치** — 공식 채널에 게시가 없다.
- **개인 구독 원화 정가** — 두 공식 도메인이 가격과 용량 모두 불일치한다(AI Pro ₩29,000 vs ₩119,000, 2TB vs 400GB). **인용 금지.**
- **Decisions 섹션 한국어 지원 시점** — 공식 로드맵이 없다. legacy의 "2026 하반기~2027 상반기"는 과거 리드타임에서 뽑은 추정이다.
- **Zoom·Teams 회의 노트의 롤아웃 상태** — 2026-04-23 발표 후 개별 공지가 없다.
- **대면 회의 노트의 GA 시점** — 지원문서에 *"only available to Beta users"*로 남아 있다.
- **Drive Projects가 회의 노트를 소스로 쓰는지** — GA 발표문에 언급이 없다.
- **Drive Projects 29개 언어의 한국어 포함 여부 · Gemini Notebook의 한국어 지원** — 개별 언어 목록이 비공개다.
- **Workspace Studio의 승인 스텝 실제 부재** — 문서 7건 전수 확인 결과 부재이나, 문서에 없음이 제품에 없음을 보장하지 않는다.
- **Meet 노트 → Google Tasks 자동 등록** — 지원문서가 외부 태스크 시스템 연동을 언급하지 않는다. Studio로 수동 구성은 가능함이 시사된다.
- **Gemini 최신 모델의 Meet 적용 여부** — 2026년 Meet 관련 공식 포스트 19건에 모델 버전 언급이 전무하다.
- **한국 Workspace 점유율 · 도입 사례 상세** — 공식 고객 페이지에서 대한항공 로고만 확인했다.
- **2026-08-11 시점의 재확인 전체** — 이 문서는 2026-08-01 조사의 이관이다. 그 사이 10일의 변화를 확인하지 않았다.
