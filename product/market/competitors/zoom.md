# Zoom AI — ZoomMate · My Notes

조사일: 2026-08-01 · 재확인: 미실시 (2026-08-11 기준 10일 경과) · 감시 주기: 월 1회

원본 조사는 2026-08-01 기업별 심층(03-zoom, legacy 동결)이다. 단계·조건 이름의 정의는 [landscape](../landscape.md)를 따른다.

## 개요

Zoom은 지난 12개월 동안 회의 AI를 세 번 리브랜딩했다. AI Companion 3.0 → Zoom AI → **ZoomMate + My Notes**. 브랜드 정리가 아니라 구조 변경이었다 — 노트테이커를 번들 기능에서 **별도로 팔리는 SKU**로 떼어냈다. IR 보일러플레이트에서도 "AI Companion"이 빠지고 "Zoom AI"로 바뀌었다.

지금 두 제품이다. **My Notes**는 Zoom·Teams·Google Meet·대면·모바일에서 **봇 없이** 노트를 만드는 크로스플랫폼 노트테이커다(단독 구매 $8.33/user/mo부터). **ZoomMate**는 그 위에 얹힌 에이전틱 계층으로, 에이전트 빌더·Workflows·Agentic Search·Cloud Browser·memory layer를 갖고 Salesforce·Jira·Slack·ServiceNow·Workday·Google·Microsoft에 쓰기까지 한다($20/user/mo, 2,200 AI credits 포함). **ZoomMate는 2026-08-01 기준 북미 한정 GA다.**

즉 이 회사에서 한국이 실제로 마주하는 것은 My Notes 하나다. 상단부는 아직 오지 않았다.

## 단계 위 위치
| 단계 | Zoom의 도달점 | 근거 |
|---|---|---|
| 기록(A1) | **가장 넓다.** *"Automatically take notes across Zoom, Teams, Google Meet, and other third-party meeting platforms — no bots required"* + 대면·모바일 | My Notes 제품 페이지 |
| 이해(A2) | **화자 귀속·인용은 Zoom Meetings 한정.** 제3자 플랫폼 기록에서는 빠진다 | My Notes 요금표 |
| 압축(A3) | Meeting summary 32개 언어(한국어 포함). Smart recording 16개 언어(한국어 포함) | KB0078144 |
| 추출(A4) | Smart recording 출력은 **chapters / highlights / next steps 3종**. highlights는 영어 전용 | KB0061101 · KB0078144 |
| 구조화·확정(A5) | **여기서 멈춘다. 결정(decisions) 전용 섹션 자체가 없다** | KB0061101 |
| 축적·회상(A6) | memory layer를 마케팅 전면에 세웠다(*"preferences, team dynamics, and project history over time"*). 다만 서술 범위가 개인화 수준이고 **회의 회차 간 연속성은 명시되지 않는다** | ZoomMate 제품 페이지 |
| 판단·개입(A7) | **없다** | — |
| 실행(A8) | 외부 시스템 쓰기는 폭이 넓다(Salesforce·Jira·Slack·ServiceNow·Workday·Google·Microsoft) + Zoom MCP 서버 양방향. **승인 게이트 문구는 공식 자료에 없다** | ZoomMate PR · MCP 문서 |
| 실행 결과 추적(A9) | **없다** | — |

횡단 조건은 이렇게 걸린다.

**X1 언어** — 절벽이 하나 있다. Meeting summary는 32개 언어로 한국어를 커버하는데 이건 **Zoom 회의 안에서만** 작동한다. 위협의 실체인 크로스플랫폼 기록은 My Notes 기능이고, My Notes는 제품 페이지가 *"9 languages supported with My Notes"*라고만 적어 놓았다. **9개 목록이 어디에도 없어 한국어 포함 여부가 미확인이다.** Smart recording의 highlights, Team SMS 요약, 이미지 생성은 영어 전용으로 명시돼 있다.

**X2 기록 환경** — 대면 전사(구 Transcribe)는 웹에서 GA, 클라이언트는 coming soon이고, *"it stops automatically when a Zoom Meeting is detected"*라는 제약이 붙는다. 대면 전사 결과는 Zoom 회의의 transcript·AI 요약과 연결되지 않는다.

**X3 신뢰** — 승인 게이트를 다루는 문구가 확인한 1차 자료 6건 어디에도 없다. Business 플랜 이상에서 SSO·감사 로그·보존 정책이 제공되는 것은 확인됐다.

**X4 확인 부담** — 커스텀 요약 템플릿을 만들면 ZoomMate가 그 형식을 따른다. 다만 무제한은 유료 한정이다.

**X5 번들·가격** — 이 문서에서 가장 중요한 축이다. 아래 §확인된 사실에서 무료 한도를 숫자로 적는다.

## 확인된 사실

**결정 섹션이 없다.** Smart recording의 출력 섹션은 smart chapters · highlights · next steps 세 종뿐이고 결정 전용 구조가 없다(KB0061101). 즉 Zoom은 "무슨 일이 있었나"(chapters)와 "무엇을 할까"(next steps)는 다루지만 **"무엇을 결정했나"를 전용 구조로 다루지 않는다.** 축 좌표로는 A4에서 멈춘 것이다 — 세 플랫폼 번들 가운데 결정 구조화에 가장 덜 들어왔다. 참고로 Google은 이미 4상태 Decisions 섹션을 갖고 있다.

**승인 게이트 문구가 없다.** 확인한 1차 자료 6건(제품 페이지·ZoomMate PR·KB0083738·KB0085614·Enterprise Connect PR·GA PR)에 approval·confirmation·review·human-in-the-loop이 등장하지 않는다. 오히려 반대 방향이다 — *"automatically initiate"*, *"triggers"*, *"send emails … automatically"*를 세일즈 문구로 반복한다([ZoomMate PR, 2026-06-01](https://news.zoom.com/zoom-launches-zoommate/)). **다만 이는 "게이트가 없다"의 증명이 아니라 "공개 자료에 없다"의 확인이다.**

**무료 번들의 범위가 우리 가격 하한을 규정한다.** ZoomMate Basic이 Workplace Basic에 무료로 딸려오고, 한도가 문서에 숫자로 적혀 있다.

| 항목 | 무료 한도 |
|---|---|
| **AI note-taking (My Notes) — Zoom 및 제3자 회의 플랫폼** | **월 3회** |
| Meeting summaries | 월 3회 (호스팅 회의 기준) |
| 회의 중 질문 | 월 3회 |
| AI queries | 월 20회 |
| Agentic search | 파일 10개 + 회의 3건 |
| Workflows | 월 10회 실행, Zoom 애플리케이션 내부 한정 |
| AI help me write (Canvas) | 월 3개 문서 |
| 화자 귀속·인용 | Zoom Meetings 한정 |

여기서 중요한 것은 월 3회라는 숫자가 아니라 **그 3회가 제3자 플랫폼에서도 작동한다**는 사실이다. 즉 Zoom을 이미 쓰는 팀은 Teams 회의와 대면 회의에서까지 무료로 노트테이커를 먼저 시험할 수 있다. 유료 하한은 두 값으로 규정된다 — **My Notes 단독 $8.33/user/mo**, **AI 회의 요약과 My Notes가 포함되는 Workplace 유료 최저 $14.16/user/mo.** 둘 다 제품 페이지 본문에 하드코딩된 1차 수치다. 원화 실판매가는 통화 선택기에 KRW가 있다는 사실만 확인되고 **금액은 미확인**이다(요금 페이지가 JS 렌더링이라 서버 HTML의 schema가 `lowPrice: '00.00'`으로 비어 있다).

**채택 규모.** CEO Eric S. Yuan은 Q1 FY2027(2026-05-21)에 *"AI Companion paid users growing 184% year over year, and My Notes reaching 1.5 million licensed users within just four months of launch"*라고 밝혔다([investors.zoom.us](https://investors.zoom.us/)). AI Companion MAU는 "Q4 FY26에 전년 대비 3배 이상"이라는 배수만 공개돼 있고 **절대값은 미확인이다.** 출시 4개월을 역산하면 My Notes 출시는 2026년 1월 전후인데 **정확한 출시일은 공표되지 않았다.**

**재무 맥락.** FY2026 총매출 $4,868.8M(+4.4%), Q1 FY2027 $1,239.0M(+5.5%), Enterprise NDR 99%(100% 미만), Online 월평균 churn 2.8%→3.0%로 악화. 현금·유가증권 $7.7B, FY27 FCF 가이던스 $1.7B 이상, 2026년 5월 자사주 매입 $1.0B 추가 승인. Zoom의 AI 드라이브는 성장 회복이 아니라 **성숙 플랫폼의 방어** 위에 있다. 가격을 내릴 여력은 사실상 무한하다.

**에이전틱 계층은 아직 한국에 없다.** ZoomMate GA 문구는 *"for online and direct customers in North America"*고, EMEA·APAC은 *"expected to roll out later this year"*다. 지원 문서도 *"ZoomMate may not be available for select verticals and select regional customers"*로 남겨 뒀다. 그런데 **한국어 제품 페이지에는 ZoomMate 요금과 "지금 구매" CTA가 그대로 노출돼 있다** — 관찰된 불일치이고, 한국 계정에서 실제 구매가 되는지는 미확인이다.

**"AI Companion 4.0"은 존재하지 않는다.** 버전 넘버링은 3.0에서 끝났고 이후 Zoom은 제품 분화로 전환했다. 4.0을 언급하는 자료는 신뢰하지 않는다.

**legacy가 이전 기록을 정정한 지점이 몇 개 있다.** Meeting summary 언어 수는 33개가 아니라 32개, smart recording은 17개가 아니라 16개다. 2차 출처의 "Pro $13.33 / Business $18.33"은 1차의 Workplace 최저 $14.16과 어긋나므로 폐기했다. "2026-06-01 Custom AI Companion 단종"은 어떤 1차 자료에도 없어 미확인으로 내렸다.

## 겹침과 공백

겹치는 곳. 봇 없는 기록은 우리 오프라인 코어가 ✅ 동작 중인데, My Notes가 Zoom·Teams·Meet·대면·모바일을 전부 봇 없이 덮는다 — **이 칸에서 Zoom은 우리보다 넓다.** 한국어 회의 요약도 우리 ✅ 동작 중이고 Zoom도 32개 언어로 지원한다(Zoom 회의 안에서). 외부 도구 쓰기는 우리가 GitHub·Linear로 ✅ 동작 중이고 Zoom은 Salesforce·Jira·Slack·ServiceNow·Workday로 더 넓게 쓴다. 승인을 붙이는 쪽은 우리고, Zoom은 공개 자료에서 "자동"을 판다.

비어 있는 곳. 결정을 다루는 구조가 아예 없어서 A5 이후가 통째로 열려 있다 — 결정 레코드, 결정의 변경 추적, 충돌 감지, 실행 결과 추적. 우리 쪽도 이 칸들은 ❌ 미구현이다. memory layer는 A6 방향의 서술이지만 회의 회차 간 연속성을 약속하지 않는다("지난 주간회의에서 정한 것이 이번 주 어떻게 됐나"에 답한다는 문구가 없다).

X 조건 쪽. 화자 귀속이 Zoom Meetings 한정이라 제3자 플랫폼과 대면에서는 "누가 결정했는가"가 남지 않는다 — 다만 우리 화자 분리도 ❌ 미구현이다([근거](../strategy.md)). 한국 로컬 컨텍스트(존댓말·직급 호칭·사내 약어·한영 코드스위칭)는 어떤 공식 문서에도 언급이 없다. AI credits는 이월되지 않고 소진하면 *"unable to use metered AI-based features"*로 기능이 차단된다 — 팀 단위 도입에서 예측 불가능한 마찰이다.

## 위협 판정

Zoom도 기능으로 겨루는 상대가 아니라 **가격 하한을 규정하는 제약**이다(`X5`). 다만 셋 중 성격이 가장 다르다.

Microsoft와 Google은 무료 구간을 좌석 번들로 넓히면서 우리를 아래에서 압박한다. Zoom은 여기에 **가격표를 하나 더 얹었다.** My Notes 단독 $8.33/user/mo는 "회의 노트만 사는 값"을 시장에 명시한 숫자고, 그 위에 무료 3회가 제3자 플랫폼에서도 돌아간다. 노트테이커 전용 제품이 매길 수 있는 가격의 심리적 상한이 이 두 값 사이에서 정해진다. 자본 체력이 그 압력을 보증한다 — 현금·유가증권 $7.7B(위 재무 문단), non-GAAP 영업이익률 41.1%(Q1 FY2027, 1차 IR — 이 문서의 재무 문단에는 없던 수치라 출처를 병기한다: 원본 조사 §재무).

한편 상단부의 압력은 아직 한국에 도달하지 않았다. 에이전틱 실행·Agentic Search·Cloud Browser·Workflows 전부가 ZoomMate에 묶여 있고 ZoomMate는 북미 한정이다. 그래서 지금의 Zoom 위협은 **A1과 X5에 집중된 위협**이고, A5 이후에서는 세 번들 중 가장 덜 들어와 있다.

판정을 가르는 단일 변수가 하나 있다. **My Notes 9개 언어에 한국어가 있는가.** 없으면 크로스플랫폼 기록 위협은 한국에서 사실상 무효고, 있으면 봇 없는 기록이 무료 3회와 $8.33로 정면에서 압박된다. 이 질문의 답이 나오기 전까지 Zoom 관련 판단은 조건부로 둔다. 어떻게 대응할 것인가의 판정은 [strategy](../strategy.md)가 한다.

## 감시 대상

| 신호 | 무엇이 흔들리나 |
|---|---|
| **My Notes 9개 언어에 한국어 포함 여부** | Zoom 위협 등급 전체. **최우선** |
| ZoomMate의 한국·APAC 출시 | 상단부 압력이 한국에 도달한다. PR 기준 2026년 말이 사실상 마감선 |
| **Zoomtopia 2026 (2026-10-20~22, APAC·Korea 트랙 10-22)** | 한국 출시 발표의 가장 유력한 창구. Technical Connect에 ZoomMate 로드맵 세션 |
| **Q2 FY2027 실적 (2026-08-25)** | ZoomMate 첫 온기. AI 지표 절대값이 나올 수 있다 |
| 결정(decisions) 전용 섹션 등장 | A5로 진입한다. 지금은 부재 |
| memory layer에 회의 회차 간 연속성 문구 등장 | A6가 겹친다 |
| 승인·검토·확인 단계 문구 등장 | X3 조건이 바뀐다 |
| 제3자 플랫폼 기록에 화자 귀속 확대 | X2 조건이 닫힌다 |
| 원화 실판매가 공개 · 한국 가격 인하 | 가격 하한이 다시 내려간다 |
| 대면 전사의 클라이언트 출시 + Zoom 회의 transcript 연결 | 대면 파이프라인이 이어진다 |

## 미확인

- **My Notes 9개 언어의 목록과 한국어 포함 여부** — 제품 페이지가 개수만 적었고 KB0078144에 My Notes 항목이 없다. **최우선 미확인.**
- **플랜별 정확 금액**(Pro · Business · Business Plus · Enterprise · Pro Plus · Enterprise Plus · Enterprise Bundle) — 요금 페이지가 JS 렌더링이라 서버 HTML에서 추출되지 않는다.
- **한국 원화 실판매가** — 통화 선택기에 KRW가 있다는 사실만 확인했다.
- **AI Companion MAU 절대값** — Zoom이 배수만 공개한다.
- **My Notes 정식 출시일** — 보도자료가 없고 CEO 발언의 "4개월 전"에서 역산만 된다.
- **ZoomMate의 한국·APAC 정확 출시일** — PR은 "later this year"까지만 적었다.
- **ZoomMate 제외 대상** — *"select verticals and select regional customers"*의 실제 목록이 문서에 없다.
- **ZoomMate 전반(agents · workflows · search)의 한국어 지원** — 언어 지원 문서가 없다.
- **Voice Translator의 대상 언어** — 요금표에 기능명만 있다.
- **Custom AI Companion($12/user/mo) 및 standalone AI Companion($10) SKU의 현존 여부** — 단종 문구가 어떤 1차 자료에도 없다. 기존 기록의 "2026-06-01 단종"은 재확인되지 않아 인용을 보류한다.
- **Zoom Tasks 제품의 현 상태** — 현 네비게이션에 없다. Workflows·Hub로 흡수된 것으로 보이나 공식 공지가 없다.
- **Zoom 한국 법인 · 한국 점유율 · 한국 유료 고객 수** — Zoom이 지역별 매출 분해를 공개하지 않는다.
- **한국어 요약 품질의 실사용 평가** — 2차 출처를 수집하지 못했다.
- **언어 수 변동의 원인** — meeting summary 33→32, smart recording 17→16의 KB 갱신 시점이 확인되지 않는다.
- **2026-08-11 시점의 재확인 전체** — 이 문서는 2026-08-01 조사의 이관이다. 그 사이 10일의 변화를 확인하지 않았다.
