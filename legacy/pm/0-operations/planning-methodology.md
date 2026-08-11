# 기획·문서화 방법론 리서치 — 우리 체계에 적용할 처방

조사일: 2026-08-01 · 조사자: 웹 리서치 (WebSearch/WebFetch) · 대상: 외부 공개 자료

## 이 문서를 읽는 법

| 표기 | 의미 |
|---|---|
| **[사실]** | 출처 URL에서 확인한 내용. 원문 인용 또는 요약 |
| **[해석]** | 우리 체계에 대입한 판단. 출처가 뒷받침하지 않는다 |
| **[미확보]** | 찾으려 했으나 근거를 확보하지 못한 것 |

**이 문서가 맡는 범위** — 방법론을 조사하고 처방을 제시하는 데까지다. 실제 반영은 각 층위 문서가 맡는다. [7-reference/doc-strategies-catalog.html](../7-reference/doc-strategies-catalog.html)(2026-07-26)은 문서화 전략 30종과 3인 팀 추천 조합을 모은 목록이다. 반면 이 문서는 *지금 하려는 일이 타당한지 판단할 찬반 근거*를 다룬다.

![근거와 사용자 조사에서 최소 명세, 구현, 검토로 이어지는 기획 방법론](attachment/planning-methodology-overview.png)

1. 팀이 풀 문제와 시간 예산을 정한다.
2. 외부 근거와 현재 자료를 확인한다.
3. 사용자 조사로 가설을 검증한다.
4. 필요한 만큼만 명세하고 구현한다.
5. 결과를 검토해 다음 판단에 반영한다.

---

## 1. 요약 — 당장 바꿔야 할 것 5가지

| # | 바꿀 것 | 지금 | 근거 |
|---|---|---|---|
| **1** | **모든 기획 산출물에 appetite(시간 예산)를 먼저 못 박는다** | 산출물 A~D·PRD·feature-specs 8종에 *분량 목표는 있으나 시간 상한이 없다* | Shape Up: appetite는 추정이 아니라 **고정 예산**이다. "how much time we want to spend and how that constrains the solution" — [Shape Up ch.6](https://basecamp.com/shapeup/1.5-chapter-06) |
| **2** | **feature-specs 8개 파일 계획을 MVP 2 범위 2개로 줄인다** | [feature-specs/README.md](../2-product/feature-specs/README.md)가 01~08 파일을 예고했고 본문은 0건 | 문서 깊이는 팀 규모가 아니라 **blast radius**로 정한다: "What's the blast radius if something goes wrong?" — [LogRocket](https://blog.logrocket.com/product-management/prd-alternatives-modern-product-teams/) |
| **3** | **PRD는 얇은 조립형 1장(2~3p)으로만 만들고, 대체형을 금지한다** | [planning-deliverable-bar](../6-sprints/insights/2026-07-31-planning-deliverable-bar.md)가 조립형/대체형을 미결로 둠 | "Aim for brevity. Short specs are more likely to be read." — [Linear Method](https://linear.app/method/introduction) · "Nobody ever reads large documents" — [Nygard](https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions) |
| **4** | **미결 9건에 결정자·결정일을 붙인다 (DACI의 D·A)** | [mvp-2-plan.md](../6-sprints/mvp-2-plan.md) 안건 9개에 *결정해야 할 것*은 있으나 **누가 언제** 결정하는지 없다 | "Every project should have a named owner" — [Linear Method](https://linear.app/method/introduction) · DACI는 **결정**의 소유권 프레임 — [Quire](https://quire.io/blog/p/raci-daci-rapid-ownership-frameworks.html) |
| **5** | **모든 산출물에 non-goals / no-gos 절을 강제한다** | 우리 템플릿·명세 구성 어디에도 "안 만든다"를 적는 칸이 없다 (미결 칸만 있다) | Google design doc의 필수 5절 중 하나가 goals **and non-goals** — [Design Docs at Google](https://www.industrialempathy.com/posts/design-docs-at-google/) · Shape Up 5재료 중 하나가 No-gos — [ch.6](https://basecamp.com/shapeup/1.5-chapter-06) |

**[해석]** 5가지 모두 "더 쓰라"가 아니라 **"쓰기 전에 경계를 정하라"**다. 우리 체계는 문서를 *추가*하는 규칙(INDEX 갱신 의무)은 강하고, 문서를 *제한·폐기*하는 규칙이 없다.

---

## 2. 조사 축 1 — PRD와 기능 명세 작성법

### 2.1 형식 비교

| 형식 | 무엇을 강제하는가 | 맞는 팀 규모 | 확인된 실패 사례 | 출처 |
|---|---|---|---|---|
| **Amazon PR/FAQ** (Working Backwards) | 코드 이전에 **고객 언어로 된 출시 보도자료**를 쓴다. External FAQ(가격·기능·지원) + Internal FAQ(경쟁·시장 규모·기술 난제·재무) 분리 | 대규모·의사결정 계층이 여럿 | **초안은 몇 시간, 최종본은 "months of work"**. "requires too much upfront definition rather than taking a MVP or Riskiest Assumption Test approach"; 반복적 발견이 필요한 문제에 부적합 | [workingbackwards.com](https://workingbackwards.com/concepts/working-backwards-pr-faq-process/) · [ModelThinkers](https://modelthinkers.com/mental-model/amazons-working-backwards) · [Commoncog](https://commoncog.com/putting-amazons-pr-faq-to-practice/) |
| **Shape Up pitch** (Basecamp) | 5재료 — Problem / **Appetite** / Solution / Rabbit holes / **No-gos**. appetite는 *예측이 아니라 예산* (small batch 1~2주, big batch 6주) | 소~중규모, 자율 팀 | 6주 주기가 "too long to maintain urgency, yet too short to achieve anything substantial". betting table이 팀 자율성을 오히려 뺏은 사례. cooldown이 밀린 일 처리로 변질 | [ch.6](https://basecamp.com/shapeup/1.5-chapter-06) · [marmelab 후기](https://marmelab.com/blog/2024/09/26/shape-up.html) |
| **Google Design Doc** | Context/scope → **Goals and non-goals** → 설계 → **Alternatives considered** → cross-cutting concerns. 분량 **10~20p(대형)·1~3p(증분)** | 중~대규모 엔지니어링 | 명시적 **쓰지 말아야 할 때**를 규정: 해가 자명해 트레이드오프가 없을 때, 문서가 "implementation manual"이 될 때, **빠른 프로토타이핑이 중요한 국면일 때** | [Design Docs at Google](https://www.industrialempathy.com/posts/design-docs-at-google/) |
| **RFC** | 광범위한 의견 수렴이 목적. 승인 절차·템플릿은 회사마다 다름 | **5~10명 스타트업부터 대기업까지 사용** | 소규모에서는 대체로 **선택적**으로 운용: "we don't mandate it, and early stage speed means that we don't always write them" | [Pragmatic Engineer](https://blog.pragmaticengineer.com/rfcs-and-design-docs/) |
| **Linear** (제품 조직 공개 사례) | 프로젝트마다 **named owner**가 brief와 배송을 책임. spec은 why/what/how를 짧게 전달. 전 영역 PM을 두지 않고 팀 전체가 제품을 생각 | 소규모 제품 조직 | (실패 사례 [미확보]) 다만 지표 대신 **taste와 conviction**으로 결정한다고 공개 — 재현성이 낮은 방식 | [Linear Method](https://linear.app/method/introduction) · [Lenny's Newsletter](https://www.lennysnewsletter.com/p/how-linear-builds-product) |
| **AI 시대 PRD** (2025~2026) | spec을 code가 아닌 **source of truth**로 두는 spec-driven development. 남길 것: 가설 · 전략 적합성 · 롤아웃 · 성공 지표 · **non-goals와 수용 가능한 트레이드오프** | 도구 의존 | **"PMs started using LLMs to create overly long PRDs that said nothing."** 길이 자체가 가치가 아니다 | [Aakash Gupta](https://www.news.aakashg.com/p/ai-prd) · [Product Builder](https://www.productbuilder.net/learn/spec-driven-development) · [Addy Osmani](https://addyosmani.com/blog/good-spec/) |

### 2.2 3인 팀에 PRD가 필요한가

**[사실] 문서 깊이를 정하는 기준은 팀 규모가 아니라 리스크다.** LogRocket은 PRD 대안 6종(product brief / decision log / RFC / ticket / prototype / AI spec)을 나열하고 선택 기준을 이렇게 제시한다 — 저위험(UI·카피 변경)은 티켓과 메모, 중위험(의존성 있는 신기능)은 product brief + 프로토타입, 고위험(컴플라이언스·보안·고객 피해)만 전통적 PRD. 판단 질문은 **"What's the blast radius if something goes wrong?"**이고, "Scope and complexity / Novelty / Team context"가 보조 기준이다. ([LogRocket](https://blog.logrocket.com/product-management/prd-alternatives-modern-product-teams/))

**[사실] 2~3인 팀에 가장 직접적인 처방을 내놓은 자료는 Shape Up 부록이다.** "Adjust to Your Size"는 아주 작은 팀이라면 **"a tiny team can throw out most of the structure"**라고 명시한다. 6주 주기·cooldown·정식 pitch·betting table은 버리고, "Set an appetite, shape what to do next, build it, then shape the next thing."이라는 원리만 남기라고 한다. ([Shape Up appendix 2](https://basecamp.com/shapeup/4.1-appendix-02))

**[사실] Marty Cagan은 고충실도 프로토타입이 요구사항을 전달하는 유일한 spec이라고 본다.** "the high-fidelity prototype is the only form of spec that can deliver on requirements" — 프로토타입의 1차 목적은 리스크(가치·사용성·실현성·사업성) 해소이고, 2차 효과가 *prototype as spec*이다. ([SVPG](https://www.svpg.com/high-fidelity-prototypes/))

**[해석] 우리 답 — 필요하다. 단 "조립형 2~3페이지" 수준까지만이다.**

| 판단 | 근거 |
|---|---|
| 필요한 이유 | 우리는 blast radius가 낮지 않다. 회의 **녹음·전사 데이터**를 다루고(개인정보), 워크스페이스 테넌트 경계가 있으며, MVP 5~6에 실팀 배포가 예정되어 있다. LogRocket 기준으로 "고위험" 요소를 이미 갖고 있다 |
| 그러나 두꺼우면 안 되는 이유 | Shape Up이 2~3인에게 구조를 버리라 한 이유와 동일 — 조율 비용이 거의 0인 팀에서 문서는 조율이 아니라 **기억**의 역할만 한다 |
| 이미 갖고 있는 것 | 우리 `1-vision`~`4-user-stories`는 PRD가 담는 내용을 이미 **분산 정본**으로 갖고 있다. 새 PRD는 내용 생산이 아니라 **인덱싱** 작업이다 |

### 2.3 무거운 PRD가 소규모 팀에서 실패하는 실제 근거

| 근거 | 내용 | 출처 |
|---|---|---|
| 분석 마비·미독 | 문서가 무거우면 analysis paralysis, 이해관계자가 긴 절을 건너뜀, 창의성 저하. "bloated PRD with unvalidated features that isn't read by anyone except strained developers" | [LogRocket](https://blog.logrocket.com/product-management/prd-alternatives-modern-product-teams/) · [UserVoice](https://uservoice.com/blog/is-the-product-requirements-document-dead) |
| 큰 문서는 갱신되지 않는다 | "Large documents are never kept up to date… Nobody ever reads large documents, either." Nygard가 ADR을 **1~2페이지**로 못 박은 이유 | [Nygard 2011](https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions) |
| 사전 명세의 낭비 | Standish Group: 기능의 **45%가 한 번도 사용되지 않고**, 19%가 드물게 사용(합 64%). CHAOS는 구현 전 명세된 기능 요구사항의 2/3가 거의 사용되지 않는다고 보고 | [Derek Huether](https://www.derekhuether.com/blog-details/2011/07/07/waste-in-software-projects) |
| ↑ 그 수치를 반박하는 근거 | **표본 구성 미공개·원자료 비공개.** Eveleens & Verhoef(IEEE Software 2010)는 CHAOS의 정의가 실패율을 부풀린다고 비판. "CHAOS should be treated as an industry survey, not an audited dataset" | [BudgetOverrun 정리](https://budgetoverrun.com/studies/standish-chaos-report) · [fairness.coop 검증](https://fairness.coop/blog/45-pourcent-fonctionnalites-jamais-utilisees) |
| 프로토타입과의 시간 대비 | 실무 기록: "I spent 6 hours writing the spec. I built the prototype in 1." | [Mind the Product](https://www.mindtheproduct.com/be-a-product-builder-period/) |

**[해석]** 45% 수치는 **방향의 근거로만 쓰고 숫자로 인용하지 않는다.** 우리 [AGENTS.md](../../../AGENTS.md) §5("확인한 사실과 제안을 구분")와 [user-research/README.md](../5-research/user-research/README.md)("인용 없는 주장은 배움이 아니라 의견")의 기준을 우리 자신에게도 적용하면, 감사받지 않은 업계 설문의 절대 수치를 우리 문서에 옮겨 적으면 안 된다.

---

## 3. 조사 축 2 — 세부 기능 명세를 어디까지 쓸 것인가

### 3.1 형식별 비교

| 형식 | 강제하는 것 | 비용 | 언제 이득인가 | 출처 |
|---|---|---|---|---|
| **Given/When/Then** (Gherkin) | 시작 상태 → 행위 → 관찰 가능한 결과. 검증 가능한 문장 강제 | **"Gherkin doesn't reduce effort, it redistributes it."** step definition 폭발·중복·유지보수 비용. 시나리오 아웃라인 남용 → 시나리오 수 폭증 | 인수 기준이 실제 자동화 테스트로 이어질 때 | [Cucumber anti-patterns](https://cucumber.io/docs/guides/anti-patterns/) · [part 2](https://cucumber.io/blog/bdd/cucumber-anti-patterns-part-two/) · [thinkcode](https://www.thinkcode.se/blog/2016/06/22/cucumber-antipatterns) |
| **Job Story** | "When [상황] I want to [동기] So I can [결과]" — **페르소나를 빼고 상황을 넣는다** | 기존 US 번호 체계와 충돌 | 상황 의존 기능(우리 E8 프로젝트 기억, FR-10 회의 중 개입) | [Intercom](https://www.intercom.com/blog/accidentally-invented-job-stories/) · [Klement](https://jtbd.info/replacing-the-user-story-with-the-job-story-af7cdee10c27) |
| **Use Case** | 액터·주 흐름·대안 흐름·예외 흐름의 완결성 | 흐름당 문서량이 크다 | [미확보] — 소규모 팀 적용 근거를 찾지 못함 | — |
| **Spec by Example** | 목표에서 범위 도출 → 예시로 설명 → 명세 정련 → **명세를 바꾸지 않고 검증 자동화** → living documentation | 자동화 인프라가 전제. 협업 워크숍 시간 | 명세가 곧 테스트가 되어 문서 부패를 막을 때 | [Manning](https://www.manning.com/books/specification-by-example) · [패턴 요약](https://gist.github.com/rpivo/1469476d9c4cd3ea41f8709eaae94920) |
| **명세 없이 프로토타입** | 없음 | 기록이 남지 않음 | 리스크 해소가 목적이고 반복이 빠를 때. Google도 "rapid prototyping and iteration are critical"이면 design doc을 쓰지 말라고 명시 | [SVPG](https://www.svpg.com/high-fidelity-prototypes/) · [Design Docs at Google](https://www.industrialempathy.com/posts/design-docs-at-google/) |

### 3.2 과잉 명세의 비용 — 반대편 근거

**요청대로 반대편 근거를 우선 수집했다.**

| # | 근거 | 출처 |
|---|---|---|
| 1 | Gherkin은 **노력을 줄이지 않고 재분배한다.** 유지보수는 아무도 추적하지 않는 보이지 않는 일이 되고, step은 낡았는데 테스트는 여전히 통과하거나 불규칙하게 실패한다 | [Cucumber anti-patterns](https://cucumber.io/docs/guides/anti-patterns/) |
| 2 | 행위를 검증하는 시나리오에 **무관한 세부는 전부 노이즈**다 — 유지비를 올리고 검증 대상 행위를 가린다 | [Cucumber](https://cucumber.io/blog/bdd/cucumber-anti-patterns-part-two/) |
| 3 | Gherkin은 협업 도구인데 **실제로는 한 사람이 쓰고 나머지는 훑는다.** 정렬은 검증되지 않은 채 가정된다 | 위 동일 |
| 4 | Google은 문서가 **"implementation manual"이 되면 쓰지 말라**고 명시한다. 트레이드오프 논의가 없으면 문서의 존재 이유가 없다 | [Design Docs at Google](https://www.industrialempathy.com/posts/design-docs-at-google/) |
| 5 | 이해관계자는 "혹시 필요할지 모르는" 요구사항을 브레인스토밍하도록 **동기부여되어 있다.** 그래서 적합성 없는 요구사항이 개발 자원을 잠식한다 | [Boost](https://www.boost.co.nz/blog/2015/10/waterfall-and-why-its-not-suitable-for-software-development/) |
| 6 | 미사용 45% 기능의 **비용은 예산의 45%보다 훨씬 크다** (기회비용·유지비 누적) | [Derek Huether](https://www.derekhuether.com/blog-details/2011/07/07/waste-in-software-projects) |
| 7 | LLM으로 길이만 늘린 PRD는 **아무 말도 하지 않는다** | [Aakash Gupta](https://www.news.aakashg.com/p/ai-prd) |

**반대편의 반대편도 적는다 (공정성).** 검색 결과 중 요구사항에 예산의 5% 미만을 쓴 팀은 80~200% 비용 초과를, 8~14%를 쓴 팀은 60% 미만에 머물렀다는 주장이 [pharos-solutions](https://pharos-solutions.de/blog/product-requirements-document-guide/) 경유로 유통된다. **[미확보]** — 이 수치의 1차 출처(원 연구)를 확인하지 못했다. **인용하지 말 것.**

### 3.3 어느 깊이까지가 이득인가

**[해석]** 위 근거를 하나의 규칙으로 압축하면:

> **명세는 "코드를 읽어서는 알 수 없는 것"만 적는다.** 코드에서 읽히는 것을 문서에 복사하면 그 순간부터 두 곳이 어긋난다.

우리 [feature-specs/README.md](../2-product/feature-specs/README.md)가 이미 이 기준을 갖고 있다 — "제품 판단이 필요한 지점이 다 적혀 있는가", "명세를 쓰다가 '이건 만들면서 정하면 되는데'라는 생각이 들면 쓰지 말고 미결로 남긴다". **기준은 이미 옳다. 문제는 그 기준을 적용할 파일 수를 8개로 미리 정해 둔 것이다.**

---

## 4. 조사 축 3 — 문서 체계 아키텍처

| 체계 | 핵심 규칙 | 우리 체계와의 관계 | 출처 |
|---|---|---|---|
| **Diátaxis** | 4모드(tutorial/how-to/reference/explanation) × 2축(Action↔Cognition, Study↔Work). **"Crossing or blurring the boundaries… is at the heart of a vast number of problems in documentation."** 점진 도입 명시: "Decide on one thing you could do to it right now, however small… Do that thing. And then repeat." | 우리 0~7 층위는 **제품 층위**(왜/무엇/어떻게 보이나) 분할이지 Diátaxis의 **독자 목적** 분할이 아니다. 두 분류축은 직교한다 — 대체 대상이 아니다 | [diataxis.fr](https://diataxis.fr/start-here/) |
| **ADR** (Nygard) | Title / Context / Decision / Status / Consequences, **1~2페이지**. 이유가 기록되지 않으면 신규 인원은 맹목적 수용 아니면 맹목적 번복만 가능하고, 결국 "the development team becomes afraid to change anything" | 우리 `insights/`는 **관찰**의 기록이지 **결정**의 기록이 아니다. `mvp-2-plan` 9개 안건이 결정되면 그 결정을 어디에 남길지 정해지지 않았다 | [Nygard](https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions) · [adr.github.io](https://adr.github.io/) · [Red Hat](https://www.redhat.com/en/blog/architecture-decision-records) |
| **docs-as-code** | 문서를 소스처럼 — 버전 관리·PR 리뷰·CI. 그러나 **"it still requires humans to remember to update the docs"** | 우리는 이미 docs-as-code다(git + 상대 링크 검증 스크립트). **남은 공백은 "기억"의 자동화** | [Falconer](https://falconer.com/guides/docs-as-code) |
| **문서 부패 방지** | "If you write broken code, tests fail. If you write broken documentation, nothing happens." 예방의 핵심 통찰: **문서를 코드 옆에 두지 말고 코드에서 파생시켜라.** 자동화 가능한 것이 가장 빨리 썩는다 | 우리 `develop/MVP{n}/contracts/`의 `openapi3-server.yml`이 이미 생성물이다 — 방향이 맞다. `pm/`은 파생 불가 영역이라 다른 장치가 필요 | [Devonair](https://devonair.ai/blog/pain-points/documentation-rot) · [Falconer](https://falconer.com/guides/docs-as-code) |
| **단일 정본 (GitLab)** | handbook-first. **먼저 문서에 쓰고 그 뒤에 Slack으로 알린다** — "so there is no need for documentation after the communication". 2,700+ 페이지 공개 운영 | 우리 [insight-loop](insight-loop.md)는 반대 방향(대화 → 인사이트 → 환류)이다. **양쪽 다 성립하나 우리 방향은 지연을 내장한다** | [GitLab Handbook](https://handbook.gitlab.com/handbook/company/culture/all-remote/handbook-first/) |

### 4.1 분산 정본과 통합 PRD의 공존 선례

**[사실]** 명확한 선례를 찾은 것은 **"PRD를 허브로, 세부는 링크"** 패턴이다 — "Linking these specs back to the originating PRD and roadmap item keeps delivery aligned with intent"([Notion 제품 문서 가이드](https://www.notion.com/use-case/product-management/product-management-documentation)). Pragmatic Engineer가 조사한 회사들도 템플릿은 제각각이나 **공통 4요소**(context/background, proposal/decision, alternatives considered, consequences)만 공유한다([출처](https://blog.pragmaticengineer.com/rfcs-and-design-docs/)).

**[미확보]** — "층위별 분산 정본을 유지한 채 통합 PRD를 얹은" 조직의 **사후 평가**(잘 됐는지 실패했는지)를 담은 자료는 찾지 못했다. 허브-스포크 패턴을 *권고*하는 문서는 많으나 *검증*한 문서는 없다.

**[해석]** 따라서 조립형 PRD는 **검증된 선례가 아니라 우리의 베팅**이다. 그렇다면 베팅답게 kill 기준을 붙여야 한다 → §6 처방 P3.

---

## 5. 조사 축 4 — 소규모 팀의 기획 프로세스와 문서 분담

| 주제 | 확인된 내용 | 출처 |
|---|---|---|
| PM 없는 팀의 실제 운영 | 초기 스타트업은 **공동창업자 전원이 제품 발견에 참여**한다. 고객 인터뷰와 지원 업무를 나눠 맡고, "customer perspective becomes a team responsibility instead of the responsibility of a single product manager" | [Mind the Product 사례](https://www.mindtheproduct.com/a-case-study-building-a-product-without-any-full-time-product-managers/) |
| 엔지니어가 spec을 쓸 때 | "a product spec has to speak to all three teams: product, engineering, and business" — 엔지니어가 쓰면 PM이 재현할 수 없는 관점이 들어온다 | [Supramono](https://supramono.com/blog/why-engineers-who-write-product-specs-close-more-cross-team-gaps/) |
| 소규모 관행 | 전통적 PM이 spec을 내려주지 않고, 엔지니어가 **기능을 개념→배포→유지까지 end-to-end 소유**. 아이디어·버그 티켓은 전원이 쓴다 | [PostHog](https://posthog.com/blog/product-engineer-vs-product-manager) |
| 오너십 모델 | **RACI는 일(work), DACI는 프로젝트 내 결정(decision), RAPID는 거부권이 여럿인 드문 교차 결정**용. 다만 "If your team is small and communication is naturally clear, you may not need RACI at all" | [Quire](https://quire.io/blog/p/raci-daci-rapid-ownership-frameworks.html) · [Atlassian](https://www.atlassian.com/work-management/project-management/raci-chart) |
| 문서 오너 지정 | "Every project should have a named owner who's responsible for writing the project brief and delivery. The same applies to issues" | [Linear Method](https://linear.app/method/introduction) |
| 문서에 쓰는 시간 | **문서 *작성* 시간의 표준 비율은 [미확보].** 확인된 것은 반대 방향 지표 — 문서 부재로 인한 탐색·질문 비용이 **엔지니어링 캐파의 15~25%**를 잠식한다 | [DX](https://getdx.com/blog/developer-documentation/) |
| 개발자 시간 배분 | 새 코드 작성·개선은 전체의 **32%**. 유지 19% + 테스트 12% + 보안 4% = 35%, 회의·관리·운영 23% | [InfoWorld/IDC 정리](https://www.infoworld.com/article/3831759/developers-spend-most-of-their-time-not-coding-idc-report.html) |

**[해석] 3인 팀에 RACI는 과잉이고, DACI의 D·A만 필요하다.** 우리 문제는 "누가 실행하나"(3명뿐이라 자명)가 아니라 **"누가 결정을 닫나"**다. [mvp-2-plan.md](../6-sprints/mvp-2-plan.md) 9개 안건이 2026-07-31 이후 하나도 닫히지 않은 채 착수 예정일(07-28)을 넘긴 것이 그 증상이다.

**[해석] 우리 insight 템플릿의 "기록자:" 필드가 9건 전부 비어 있다.** 오너 없는 문서는 갱신 책임자도 없다.

---

## 6. 조사 축 5 — 딥리서치·시장조사 수행법

### 6.1 확증 편향을 막는 장치

| 장치 | 내용 | 출처 |
|---|---|---|
| **The Mom Test 3규칙** | ① 당신의 아이디어가 아니라 **그들의 삶**을 말하라 ② 미래 가정이 아니라 **과거의 구체적 사실**을 물어라 ③ 적게 말하고 많이 들어라. 핵심: "questions that customers can't lie about even if they want to, because the questions aren't about your idea at all" | [UXtweak](https://blog.uxtweak.com/the-mom-test/) · [mtlynch 서평](https://mtlynch.io/book-reports/the-mom-test/) |
| 피칭 금지 | 인터뷰 중 아이디어를 제시하면 상대는 **실행 가능한 데이터 대신 격려성 립서비스**를 준다 | 위 동일 |
| **가정 매핑 / RAT** | "영향이 크고 아는 게 적은" 가정부터 검증. 한 번에 실험 1~2개. **반증 가능한(falsifiable) 형태**로 진술해야 통과/실패를 잴 수 있다 | [Firmhouse](https://firmhouse.com/blog/mapping-your-riskiest-assumptions-to-find-out-what-to-test-first-d16f38ba39fb) · [Design a Better Business](https://www.designabetterbusiness.tools/tools/riskiest-assumption-canvas) |
| 유도 질문 | 유도 질문은 "설계자가 듣고 싶은 답"을 반영하게 만든다. 예: "Don't you think our product is the best on the market?" | [SurveyMonkey](https://www.surveymonkey.com/learn/survey-best-practices/how-to-avoid-common-types-survey-bias/) · [IntelliSurvey](https://www.intellisurvey.com/blog/how-to-minimize-survey-bias) |
| 응답 편향 완화 | 최선의 방법은 **문항을 신중히 워딩하고 필드 테스트**하는 것 | 위 동일 |

### 6.2 몇 명이면 충분한가 — 실제 근거

| 목적 | 인원 | 근거 | 출처 |
|---|---|---|---|
| **질적 사용성 문제 발견** | **5명** | Nielsen-Landauer 모델. 5명이 이슈의 **85%**를 드러낸다. 전제: 문제 발견율 L≈31%, "누군가 겪은 문제는 고칠 가치가 있는 문제"라는 가정 | [NN/g](https://www.nngroup.com/articles/why-you-only-need-to-test-with-5-users/) |
| **정량 지표(성공률·소요 시간)** | **40명 이상** (최소 30 초과) | 신뢰구간이 좁아지려면 40+. "knowing that a success rate is between 5% and 95% is not very helpful" | [NN/g qual vs quant](https://www.nngroup.com/articles/5-test-users-qual-quant/) |
| **질적 인터뷰 주제 포화** | **9~17건** (체계적 문헌고찰) · **12~16건** (개별 연구) | 신규 주제 출현이 멈추는 지점. 근사 포화는 계획 인터뷰의 33~60%(n=15~23), 완전 포화는 91~100%(n=30~67)에서 도달했다는 2차 분석도 있음 | [Systematic review](https://www.sciencedirect.com/science/article/pii/S0277953621008558) · [Guest 2020](https://journals.plos.org/plosone/article?id=10.1371%2Fjournal.pone.0232076) · [PMC 2차분석](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC11267098/) |
| **모집단 비율 추정(±5%p)** | **n≈384** | 오차한계 5% 유지 기준. 단 **"if you're deciding whether to invest in 1,000 more responses or better question design, better design almost always wins"** | [Lensym](https://lensym.com/blog/survey-sample-size-guide/) |
| 설문 vs 인터뷰 | "you can learn a lot more from a five-minute video interview than 500 or 5,000 survey responses" (Gustaf Alströmer, YC) | [YC Startup Library](https://www.ycombinator.com/library/Iq-how-to-talk-to-users) | |

**[해석] 우리 [survey-and-interview-design.md](../5-research/user-research/survey-and-interview-design.md)의 표본 계획은 문헌과 정합한다.** 인터뷰 최소 6·목표 8은 포화 문헌의 하한(9~17)보다 낮으나, 그 문서가 **캐퍼시티를 이유로 명시**하고 있어 근거 없는 숫자가 아니다. 설문 코어 60~100은 ±10~13%p이며 기각 문턱이 35~60%의 굵은 값이라 판정이 가능하다 — 이 계산도 문서에 이미 적혀 있다.

**보강할 한 곳**: 그 문서 §6이 포화 근거를 "리서치 실무의 널리 인용되는 경험칙"이라고만 적었다. 위 3개 문헌 링크로 바꾸면 우리 자신의 "출처 없는 주장 금지" 규칙을 만족한다.

---

## 7. 우리 체계 진단

### 7.1 잘 되어 있는 것 (바꾸지 말 것)

| # | 무엇 | 왜 좋은가 | 대응하는 외부 방법론 |
|---|---|---|---|
| 1 | **분산 정본 + 명시적 우선순위** (`pm/` > `develop/MVP{n}/contracts`) | 충돌 시 판정 규칙이 있다. "같은 사실을 두 곳에 복사하지 않는다"가 문장으로 존재 | Diátaxis의 경계 원칙과 같은 문제의식 |
| 2 | **INDEX(라우팅)와 README(서술)의 역할 분리** | 에이전트용/사람용 분리는 대부분의 조직이 안 하는 것이다 | [미확보] — 동일 사례를 찾지 못함. **우리 고유 자산으로 보인다** |
| 3 | **번호 영구 불변** (FR/US/E/S) | 추적성. 폐기를 번호 삭제가 아니라 상태(❌)로 처리 | 결정 이력 보존 = ADR의 Status 축과 같은 원리 |
| 4 | **open-issues 등재 규격 4요소** | "4요소를 못 채우면 발견이 아니라 조사할 질문"이라는 문턱이 노이즈를 막는다 | 반증 가능성 요건과 동형 |
| 5 | **user-research 사전 고정 분석 계획** | 기각 조건·집계 규칙·코드북을 **데이터 수집 전에** 커밋. 유도 질문 제거 체크리스트. 원본/해석 분리 보관. 개인정보 보유 6개월·철회 절차 | 학술의 pre-registration에 준한다. **The Mom Test·가정 매핑 요구사항을 이미 넘어선다** |
| 6 | **feature-specs 상세화 기준** | "제품 판단이 필요한가"로 쓸지 말지를 판정. 구현 세부는 repo 정본 | Google design doc의 "implementation manual 금지"와 동일 |
| 7 | **insight-loop의 배치 환류** | "인사이트는 수시 기록, 환류는 스프린트 경계에서 일괄 — 문서를 매일 고치지 않는다" | 문서 부패 방지의 실용적 절충 |

### 7.2 방법론적으로 취약한 지점

| # | 취약점 | 증거 (우리 문서) | 무엇이 없어서 생기나 |
|---|---|---|---|
| **V1** | **시간 예산(appetite)이 어디에도 없다** | [planning-deliverables-abcd](../6-sprints/insights/2026-07-31-planning-deliverables-abcd.md)의 A~D에 분량 목표("1페이지")는 있으나 **작성 시간 상한이 없다**. feature-specs 8개 파일도 마찬가지 | Shape Up의 appetite. 예산이 없으면 범위가 문서의 야심을 따라간다 |
| **V2** | **"안 만든다"를 적는 칸이 없다** | feature-specs 명세 구성은 가치·동작·제약·예외·인수조건·미결 6절. **non-goals가 없다.** 템플릿 4종(insight·sprint-plan·sprint-review·feature-proposal)에도 없다 | Google의 non-goals, Shape Up의 no-gos |
| **V3** | **결정을 남기는 형식이 없다** | `insights/`는 "관찰/해석/제안 반영/상태" 구조 — **관찰의 기록이다.** [mvp-2-plan](../6-sprints/mvp-2-plan.md) 9개 안건이 결정되면 그 결정문이 어디에 남는지 정의되어 있지 않다 | ADR. "왜 그렇게 정했나"가 없으면 3개월 뒤 맹목적 번복이 일어난다 |
| **V4** | **결정자·기한이 없다** | 9개 안건 표의 열은 *안건 / 결정해야 할 것 / 근거 / 범위 영향*. **결정자·결정일 열이 없다.** insight 9건 전부 "기록자:" 공란 | DACI의 D(driver)·A(approver) |
| **V5** | **문서를 줄이는 규칙이 없다** | [AGENTS.md](../../../AGENTS.md) §2는 추가·이동·삭제 시 INDEX 갱신을 강제하지만, **무엇을 폐기·병합할지 판정하는 규칙은 없다.** §6 "하지 않을 것"도 전부 보존 규칙 | 문서 수 단조 증가. 8/1 하루에 feature-specs·user-research 2폴더 신설 |
| **V6** | **8/1 작업이 INDEX 부채를 만들고 있다** | `pm/2-product/INDEX.md`는 "**FR-1~9**"라고 적혀 있으나 functional-requirements.md는 FR-10·FR-11을 신설. `feature-specs/`가 INDEX 미등재. `5-research/INDEX.md`에 `user-research/` 미등재 | *아직 미커밋이므로 규칙 위반은 아니다.* 다만 커밋 시점에 3곳을 동시에 고쳐야 한다 |
| **V7** | **feature-specs가 README만 있고 본문 0** | README 5.2KB가 01~08 파일 8개를 예고. 실제 파일 0개. MVP 2 착수까지 **2일** | 예고와 실물의 간극. 이 상태가 유지되면 README 자체가 첫 번째 부패 문서가 된다 |
| **V8** | **문서 작업의 캐파가 계획에 반영되지 않았다** | mvp-2-plan은 P0~P1이 "~75% 부하". survey-and-interview-design 일정표는 3주 39시간(≈5인일). **A~D·PRD·명세 8종은 추정치 자체가 없다** | 아래 §9.1 산술 참조 |

---

## 8. 처방

### 8.1 도입한다

| # | 처방 | 무엇을 | 도입 비용 (누가·얼마나) | 근거 |
|---|---|---|---|---|
| **P1** | **Appetite 필수화** | `sprint-plan`·`feature-proposal` 템플릿과 기획 산출물 목록에 **"이 문서에 쓸 시간 상한"** 한 줄 추가. 상한 초과 시 문서를 늘리지 말고 **미결로 남기고 종료** | 김민수 30분(템플릿 2개 수정). 이후 문서당 1분 | [Shape Up ch.6](https://basecamp.com/shapeup/1.5-chapter-06) |
| **P2** | **non-goals 절 강제** | feature-specs 명세 구성에 `**안 만든다**` 절 추가(미결과 분리 — 미결은 "아직", non-goal은 "이번엔 안 한다"). 템플릿 4종에도 | 김민수 30분. 문서당 3~5분 | [Google](https://www.industrialempathy.com/posts/design-docs-at-google/) · [Shape Up](https://basecamp.com/shapeup/1.5-chapter-06) |
| **P3** | **조립형 PRD 1장 (2~3페이지 상한)** | `pm/2-product/prd.md` — 배경·목표·비목표·사용자·범위·지표를 **각 층위 문서로 링크만** 하고 본문은 요약 3~5줄씩. **대체형 금지**(FR/에픽 번호 불변 규칙과 충돌) | 작성 2~3시간(1인). 갱신은 스프린트당 15분. **kill 기준: MVP 3 리뷰 시점에 "이 문서를 읽어서 얻은 것"을 못 대면 폐기** | [Linear](https://linear.app/method/introduction) · [LogRocket](https://blog.logrocket.com/product-management/prd-alternatives-modern-product-teams/) · [Notion 가이드](https://www.notion.com/use-case/product-management/product-management-documentation) |
| **P4** | **결정 기록(ADR형) 도입** | `pm/decisions/NNNN-제목.md`, **1~2페이지 상한**, 5절(제목/맥락/결정/상태/결과). 첫 대상은 mvp-2-plan 9개 안건. `insights/`(관찰)와 명확히 분리 | 결정 1건당 20~30분. 9건 = 3~4시간, 3인 분담 시 1인 1~1.5시간 | [Nygard](https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions) · [Red Hat](https://www.redhat.com/en/blog/architecture-decision-records) |
| **P5** | **결정자·기한 열 추가** | mvp-2-plan 안건 표에 **결정자 / 결정일** 2열. insight 템플릿의 "기록자:"를 필수 필드로(공란 커밋 금지) | 표 수정 20분. 이후 0 | [Linear](https://linear.app/method/introduction) · [Quire DACI](https://quire.io/blog/p/raci-daci-rapid-ownership-frameworks.html) |
| **P6** | **문서 폐기 규칙** | AGENTS.md §6 옆에 **"문서를 줄이는 규칙"** 신설: ① 스프린트 리뷰마다 "지난 스프린트에 한 번도 열지 않은 문서" 확인 ② 2회 연속이면 병합·폐기 판정 ③ 폐기는 삭제가 아니라 상위 문서로 흡수 | 규칙 작성 30분. 스프린트당 점검 10분 | [Nygard](https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions) · [Devonair](https://devonair.ai/blog/pain-points/documentation-rot) |
| **P7** | **표본 근거 링크 보강** | survey-and-interview-design §6의 "널리 인용되는 경험칙"을 문헌 3건 링크로 교체 | 15분 | [systematic review](https://www.sciencedirect.com/science/article/pii/S0277953621008558) 외 |

### 8.2 버린다 / 줄인다

| # | 버릴 것 | 대신 | 근거 |
|---|---|---|---|
| **D1** | **feature-specs 8개 파일 동시 작성** | **MVP 2 범위에 걸린 2개만** 작성(01-workspace-and-notes: 삭제·권한 = 베타 blocking · 03-analysis-summary 또는 04-chatbots 중 P0 결함이 있는 쪽). 나머지 6개는 README의 표에 "미작성" 표기로 남기고 **파일을 만들지 않는다** | blast radius 기준 — [LogRocket](https://blog.logrocket.com/product-management/prd-alternatives-modern-product-teams/). 명세된 요구의 상당수가 사용되지 않는다는 방향 — [Huether](https://www.derekhuether.com/blog-details/2011/07/07/waste-in-software-projects) |
| **D2** | **"기업 보고서 수준" 목표 자체** | 목표를 **"3개월 뒤의 우리가 결정을 재현할 수 있는가"**로 바꾼다. 보고서 품질은 외부 심사용이지 개발 조율용이 아니다 | "LLMs to create overly long PRDs that said nothing" — [Aakash Gupta](https://www.news.aakashg.com/p/ai-prd) |
| **D3** | **A~D 4종 동시 착수** | 순서를 강제한다: **회의 유형 조사 → A(사용자·문제) → 인터뷰 6~8건 → C(기능 가치 맵) → D(범위·검증)**. B(서비스 블루프린트)는 인터뷰 결과가 있어야 As-Is가 사실이 된다 — **인터뷰 전 작성 금지** | The Mom Test: 우리 아이디어가 아니라 그들의 삶에서 시작 — [UXtweak](https://blog.uxtweak.com/the-mom-test/). A~D 순서 의존은 팀이 이미 인식([insight](../6-sprints/insights/2026-07-31-planning-deliverables-abcd.md)) |
| **D4** | **FigJam 신규 도구 도입 (지금)** | B·C를 마크다운 표로 먼저 쓴다. 시각화가 실제로 막혔을 때만 도구를 늘린다 | 도구 하나 추가 = 정본 관계 정의 + 원장 등재 + 3인 계정. [pm/tools](../tools/README.md) "도구는 원본을 소유하지 않는다" 규칙 유지 비용 |
| **D5** | **Given/When/Then의 명세 확대 적용** | GWT는 **4-user-stories에만** 유지(이미 있음). feature-specs에서는 링크만 걸고 재작성하지 않는다 | "Gherkin doesn't reduce effort, it redistributes it" — [Cucumber](https://cucumber.io/docs/guides/anti-patterns/) |

### 8.3 도입 비용 합계

| 처방 | 1회 비용 | 반복 비용 |
|---|---|---|
| P1·P2·P5·P6 (템플릿·규칙 수정) | 1인 × **약 2시간** | 스프린트당 10분 |
| P3 (조립형 PRD) | 1인 × **2~3시간** | 스프린트당 15분 |
| P4 (결정 9건 ADR화) | 3인 × **1~1.5시간** | 결정당 20~30분 |
| P7 | 15분 | — |
| **합계** | **약 8~10 인시간** | 스프린트당 30분 + 결정당 30분 |

**[해석]** D1(명세 8→2)로 절약되는 시간이 이 비용을 상회한다. 명세 1건을 feature-specs README 구성대로 쓰면 최소 1.5~2시간으로 보이므로, 6개 미작성 = **9~12시간 절약**.

---

## 9. 지금 하려는 일에 반대하는 근거

> 이 절은 "두꺼운 PRD + 세부 기능 명세 8종 + 산출물 A~D 동시 작성"에 **반대하는** 논거만 모은다. 찬성 근거는 §2~§4에 이미 있다.

### 9.1 반대 근거 1 — 캐퍼시티 산술이 맞지 않는다 [해석]

우리 문서에서 인용한 숫자만 사용한다.

| 항목 | 출처 문서 | 부하 |
|---|---|---|
| MVP 2 개발 P0~P1 | [mvp-2-plan.md](../6-sprints/mvp-2-plan.md) | "P0~P1이 ~75% 부하" |
| 리서치 (인터뷰 8 + 설문) | [survey-and-interview-design.md](../5-research/user-research/survey-and-interview-design.md) §1 일정표 | 3주 합 **39시간** (문서 자체 계산: 12+12+15) |
| ↑ 인터뷰만 | 같은 문서 §6 | "8건 = 20시간… 3인 팀이 3주간 리서치에 쓸 수 있는 시간의 절반" |
| 산출물 A~D | [insight](../6-sprints/insights/2026-07-31-planning-deliverables-abcd.md) | **추정치 없음** |
| PRD | [insight](../6-sprints/insights/2026-07-31-planning-deliverable-bar.md) | **추정치 없음** |
| feature-specs 8종 | [feature-specs/README.md](../2-product/feature-specs/README.md) | **추정치 없음** |

3인 × 3주 = **45인일 ≈ 315인시간**(1일 7시간 가정)으로 잡으면, 개발 75% = 236시간, 리서치 39시간 → 이미 **87%**. 남는 것은 약 40시간이고, 여기에 A~D(4종) + PRD + 명세 8종을 넣어야 한다. **명세 8종만으로 12~16시간**(1건 1.5~2시간)이므로 A~D와 PRD에 남는 시간은 24시간 이하 — 4종 + 1종을 3인이 나눠 5시간씩이다.

**같은 문서가 이미 이 논리를 인정하고 있다**: "10건 이상은 개발 일정을 침범한다"([survey design §6](../5-research/user-research/survey-and-interview-design.md)). 인터뷰에 적용한 기준을 문서 작성에는 적용하지 않았다.

### 9.2 반대 근거 2 — 문서가 먼저 나오면 리서치가 확증 도구가 된다 [사실+해석]

**[사실]** The Mom Test의 1규칙은 "당신의 아이디어가 아니라 그들의 삶을 말하라"이고, 피칭은 응답자에게 **격려성 립서비스**를 유발한다([UXtweak](https://blog.uxtweak.com/the-mom-test/)). 우리 자신의 [survey-and-interview-design.md](../5-research/user-research/survey-and-interview-design.md)도 같은 이유로 **"노출 금지 원칙"**(폼 어디에도 우리 가설 어휘 금지)을 두었고, Q3 보기를 "인터뷰 W1 결과로 채운다"고 비워 두었다.

**[해석]** 그런데 A~D와 feature-specs를 **인터뷰 전에** 완성하면, 그 문서들이 팀의 어휘를 고정한다. Q3의 잠정 보기 ③"예전에 왜 그렇게 정했는지 찾을 수 없음"은 이미 우리 가설 어휘다. 문서를 먼저 두껍게 쓸수록 **인터뷰가 응답자의 언어를 채취하는 작업이 아니라 우리 어휘를 확인받는 작업이 된다.** 이는 "명분 만들기"가 실패하는 정확한 경로이며, 우리 문서가 스스로 경고한 것이다.

### 9.3 반대 근거 3 — 규모 처방이 정반대다 [사실]

| 출처 | 2~3인 팀에 내린 처방 |
|---|---|
| [Shape Up "Adjust to Your Size"](https://basecamp.com/shapeup/4.1-appendix-02) | **"a tiny team can throw out most of the structure."** 정식 pitch·betting table·cooldown·6주 주기 전부 버리고 남기는 건 appetite 설정 하나 |
| [Shape Up "How to Begin"](https://basecamp.com/shapeup/4.2-appendix-03) | 한 번에 다 도입하지 말고 **"pick one thing… and just start doing it"** |
| [Diátaxis](https://diataxis.fr/start-here/) | **"Decide on one thing you could do to it right now, however small… Do that thing. And then repeat."** 전면 도입 요구 없음 |
| [Pragmatic Engineer](https://blog.pragmaticengineer.com/rfcs-and-design-docs/) | 초기 단계 회사: **"we don't mandate it, and early stage speed means that we don't always write them"** |
| [Google](https://www.industrialempathy.com/posts/design-docs-at-google/) | **빠른 프로토타이핑과 반복이 중요한 국면에는 design doc을 쓰지 말라** |

**[해석]** 우리가 참조하려는 방법론들이 **하나같이 점진 도입과 구조 축소를 처방한다.** "A~D + PRD + 명세 8종 동시"는 이들 중 어느 것과도 정합하지 않는다.

### 9.4 반대 근거 4 — 큰 문서는 갱신되지 않고, 갱신 안 되는 문서는 해롭다 [사실]

| 근거 | 출처 |
|---|---|
| "Large documents are never kept up to date… Nobody ever reads large documents, either." | [Nygard](https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions) |
| "If you write broken code, tests fail. If you write broken documentation, nothing happens." docs-as-code로도 **사람이 기억해야 한다는 문제는 남는다** | [Falconer](https://falconer.com/guides/docs-as-code) · [Devonair](https://devonair.ai/blog/pain-points/documentation-rot) |
| 문서 문제(탐색·문의)가 엔지니어링 캐파의 **15~25%**를 잠식 — 즉 **틀린 문서는 없는 문서보다 비싸다** | [DX](https://getdx.com/blog/developer-documentation/) |

**[해석] 우리에게 이 위험은 특히 크다.** MVP 1에서 "문서화가 개발을 못 따라간 것이 이 체계를 만든 계기"([insight-loop.md](insight-loop.md))인데, 그 대응이 **문서를 더 많이 쓰는 것**이면 같은 실패를 더 큰 표면적으로 반복한다. MVP 1의 실패 원인은 문서의 *부족*이 아니라 문서와 코드의 *동기화 실패*였고, 문서를 늘리면 동기화해야 할 면적이 늘어난다.

### 9.5 반대 근거 5 — Amazon 수준을 목표로 삼는 것의 실제 비용 [사실]

**[사실]** PR/FAQ는 초안이 "a few hours"지만 **"months of work for the most successful products at Amazon before we finalized the PR/FAQ"**이며, 문서 스스로 "It takes conviction and discipline to say, 'We are not ready yet to start building'"이라고 경고한다([workingbackwards.com](https://workingbackwards.com/concepts/working-backwards-pr-faq-process/)). 비판 쪽 근거: MVP/RAT 접근 대비 **선행 정의가 과다**하고, 반복적 발견이 필요한 문제에 부적합하다([ModelThinkers](https://modelthinkers.com/mental-model/amazons-working-backwards)).

**[해석]** 우리는 **MVP 2 착수 2일 전**이고, 착수 예정일(07-28)을 이미 넘겼으며, 제품 정체성(안건 #1)이 미결이다. "months of work" 형식을 3주 스프린트 안에 넣을 수 없다.

### 9.6 이 반대 근거들이 틀릴 수 있는 지점 [해석]

공정하게 적는다.

| 반대 근거의 약점 | 내용 |
|---|---|
| 우리 맥락이 순수 스타트업이 아니다 | AI·SW마에스트로 승계 프로젝트다. **외부 심사·발표라는 산출물 요구**가 실재한다면 "3인 팀에 과하다"는 논거는 그 요구 앞에서 무력하다. 다만 그렇다면 목표는 *개발 조율*이 아니라 *심사 대응*이고, **둘은 다른 문서다** — 이 구분을 하지 않는 것이 진짜 위험이다 |
| Standish 45%는 신뢰할 수 없다 | §2.3에 명시. 방향 근거로만 사용 |
| 조립형 PRD도 검증된 선례가 없다 | §4.1 [미확보]. 우리 처방 P3도 베팅이다 — 그래서 kill 기준을 붙였다 |
| 문서가 적어서 생기는 비용은 측정하지 않았다 | DX의 15~25%는 문서 *부재* 비용이기도 하다. 이 조사는 과잉 쪽 근거를 우선 수집하라는 요청을 따랐으므로 **비대칭적이다** |

---

## 10. 미확보 목록

| 찾으려 한 것 | 상태 |
|---|---|
| 층위별 분산 정본 + 통합 PRD 공존의 **사후 평가** 사례 | 미확보. 권고 문헌만 존재 |
| 소규모 팀의 문서 **작성** 시간 표준 비율 | 미확보. 문서 *부재* 비용(15~25%)만 확인 |
| "요구사항에 예산 8~14% 투자" 수치의 1차 출처 | 미확보. 2차 유통본만 확인 — **인용 금지** |
| Use Case 형식의 소규모 팀 적용 근거 | 미확보 |
| Linear의 방법론 **실패** 사례 | 미확보 (공개 자료는 성공 서술 위주) |
| Eveleens & Verhoef 원문(IEEE Software 2010) | 미확보 (2차 요약만 확인) |
| YC "How to Talk to Users" 원문 본문 | 부분 확보 — 핵심 인용문은 2차 경유로 확인 |

---

## 갱신 이력

| 날짜 | 변경 |
|---|---|
| 2026-08-01 | 신설. 웹 리서치 5축 조사 → 처방 P1~P7 · 축소 D1~D5 제안. **INDEX 미등재 상태** — 팀이 이 문서를 채택하면 `pm/0-operations/INDEX.md`와 README 표에 등재해야 한다 ([AGENTS.md](../../../AGENTS.md) §2) |
