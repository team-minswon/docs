# 분석 이벤트 · UTM · 검색 노출

갱신: 2026-10-12

heymoa-web과 heymoa-server가 무엇을 어느 분석 도구로 보내는지, 유입 경로를 어디서 보는지, 검색에 무엇을 열어 두었는지를 한곳에 모은다.
**정본은 코드다.** 이 문서와 코드가 다르면 코드를 따르고 이 문서를 고친다. 경로는 따로 적지 않으면 heymoa-web 기준이다.

## 1. 도구마다 맡는 것

같은 사건을 두 도구가 따로 세면 숫자가 서로 달라 어느 쪽을 믿을지 정할 수 없다. 그래서 역할을 나눴다.

| 무엇을 보나 | 도구 | 무엇을 받나 |
|---|---|---|
| 제품 깔때기 · 유입별 가입 전환 · 재방문 | PostHog | 3절의 웹 이벤트와 5절의 서버 이벤트 전부, 페이지뷰 |
| 유입 경로 · 검색 유입 | Google Analytics 4 (`G-YL06KCCE4N`) | 페이지뷰와 이벤트 두 개(`login_started`·`desktop_download_clicked`)뿐 |
| 성능 (LCP · INP · CLS) · 화면별 방문 | Vercel Analytics · Speed Insights | 페이지뷰와 Web Vitals. 맞춤 이벤트는 보내지 않는다 |
| 검색 노출 · 색인 · 검색어 | Google Search Console | 이벤트 없음. GA4와 연결돼 있다 |

정본: `lib/analytics/track.ts` 주석(역할표), `components/analytics/site-analytics.tsx`(네 도구를 붙이는 자리).

### 공통 규칙

- **운영에서만 수집한다.** `VERCEL_ENV === "production"`일 때만 분석 스크립트를 HTML에 싣는다. preview 배포·로컬·e2e는 보내지 않는다(`lib/analytics/should-collect.ts`).
- **회의 제목 · 전사 · 노트 · 이메일 · 이름은 어떤 이벤트에도 싣지 않는다.** 속성은 id · 종류 · 개수만 쓴다. 개인정보 처리방침 5·7조가 이것을 약속한다.
- **사람은 userId(TSID)로만 묶는다.** 로그인 전에는 PostHog가 만든 임의 id로 세고, 로그인하면 `identify(userId)`로 합친다. 로그아웃 · 세션 만료 때 초기화한다.
- **이용자는 거부할 수 있다.** 내 계정 설정 「이용 통계 보내기」를 끄면 그 브라우저에서는 PostHog로 아무것도 보내지 않고, GA로 가는 이벤트 두 개도 막는다. GA 페이지뷰는 Google 차단 부가기능 몫이다. 거부 상태는 브라우저 localStorage `heymoa:analytics-opt-out`에 있어서 **브라우저마다 따로**다. 서버 이벤트(5절)는 이 설정과 별개로 보낸다 — 처리방침 5조가 그렇게 적는다.

### PostHog 프로젝트 설정 (2026-10-12 운영 반영)

| 항목 | 값 | 왜 |
|---|---|---|
| 리전 | Cloud US (`us.i.posthog.com`) | 처리방침 7조의 이전 국가가 미국이다. 바꾸면 7조도 고친다 |
| 요금제 | 무료 (월 100만 이벤트 상한, 보관 1년) | 처리방침 7조의 보관 기간 1년 |
| Discard client IP data | 켬 | 처리방침 「IP는 국가·도시 추정에만 쓰고 저장하지 않음」 |
| autocapture · heatmaps · web vitals · 세션 녹화 · 설문 | 모두 끔 | 화면에 전사 · 요약이 그대로 있다. 코드(`initAnalytics`)에서도 끈다 |
| 주소의 쿼리 · 해시 | 보내기 직전에 지움 | `/invite?token=`의 초대 토큰, `/oauth/*`의 state · code가 남지 않게 (`stripUrlQueries`) |

저장된 insight: 「가입 → 첫 녹음 → 첫 요약」 퍼널(`login_completed` → `recording_started` → `summary_confirmed`). 1단계 `login_completed`는 로그인할 때마다 나서, 지금 이 퍼널은 「그 기간에 로그인한 사람」에서 출발한다. 서버 `user_signed_up`(5절)이 쌓이면 1단계를 그것으로 바꾸고 기간을 서버 배포일 이후로 둔다 — 배포 전에 가입한 사람에게는 이 이벤트가 없다.

## 2. 검색에 열어 둔 페이지

### 공개 페이지 (sitemap)

`https://heymoa.app/sitemap.xml`에 여섯 개가 있다. 모두 서버가 미리 그린 HTML로 나가서 검색 엔진이 내용을 읽을 수 있다. 랜딩을 뺀 다섯은 `force-static`이고, 랜딩은 요청 시점 값을 읽지 않아 정적으로 그려진다.

| 경로 | 무엇 |
|---|---|
| `/` | 랜딩 |
| `/download` | 데스크톱 앱 다운로드 |
| `/help` | 사용법 도움말 |
| `/help/desktop` | 데스크톱 앱 사용법 |
| `/terms` | 이용약관 |
| `/privacy` | 개인정보 처리방침 |

정본: `app/sitemap.ts`. 새 공개 페이지를 만들면 여기에 더한다.

### 검색에서 막은 페이지

| 경로 | 어떻게 막나 | 왜 |
|---|---|---|
| `/w/**` (워크스페이스 · 회의 · 노트) | 페이지 `noindex` | 개인 회의 내용이다. **절대 색인하지 않는다** |
| `/oauth/**`, `/invite` | 페이지 `noindex` | 주소에 토큰 · 인가 값이 실린다 |
| `/auth/callback`, `/settings` | robots.txt `Disallow` | 그릴 내용이 없거나 로그인 뒤 화면이다 |
| 운영이 아닌 배포 (lab 등) | 모든 페이지 `noindex`, sitemap은 자기 주소 | 같은 제품이 여러 주소로 색인되면 운영 순위를 깎는다 |

`/w/**`를 robots.txt `Disallow`로 막지 않는 이유: 크롤러가 그 주소를 아예 읽지 못하면 페이지의 `noindex`도 못 읽어서, 이미 알려진 주소가 색인에 남는다. 그래서 크롤링은 허용하고 페이지가 noindex를 말하게 한다.

정본: `lib/site.ts`(`privateRouteMetadata`, `robotsDirective`), `app/robots.ts`. `e2e/noindex.spec.ts`가 로그인 뒤 화면은 noindex이고 공개 페이지는 막히지 않았는지 서버 HTML로 확인한다.

### Search Console 상태

- 도메인 속성 `heymoa.app`. 소유 확인은 Cloudflare DNS의 TXT 레코드다. 누가 언제 등록했는지는 미확인.
- 2026-10-12: `https://heymoa.app/sitemap.xml` 제출. 제출 직후 상태는 「가져올 수 없음」(Google이 아직 읽지 않음)이었다. 이후 상태는 미확인.
- 2026-10-12: GA4 속성과 연결. GA 「보고서 → Search Console」 컬렉션을 게시해 두었다.
- 하지 않은 것: 구조화 데이터(JSON-LD `SoftwareApplication`), `hreflang`, 기능별 소개 페이지.

## 3. 이벤트 목록 (heymoa-web)

이름은 과거형 snake_case다. **표에 없는 이름은 보낼 수 없다** — `AnalyticsEvent` 타입이 막는다. 정본: `lib/analytics/track.ts`.

서버 변경 요청이 성공했을 때 나는 이벤트는 호출부마다 쓰지 않고 `MutationCache.onSuccess` 한 곳에서 orval operationId로 바꾼다(`lib/query/query-client.ts`). 아래 「언제」 열의 괄호가 그 operationId다.

| 이벤트 | 언제 | GA로도 | 속성 |
|---|---|---|---|
| `login_started` | 로그인 버튼을 누름 | ✅ | — |
| `login_completed` | 로그인을 마칠 때마다 (다시 로그인 · 다른 기기 포함). 가입 수는 이것이 아니라 서버 `user_signed_up`으로 센다 | | — |
| `workspace_created` | 워크스페이스를 만듦 (`createWorkspace`) | | `workspace_id` |
| `project_created` | 프로젝트를 만듦 (`createProject`) | | `workspace_id` |
| `meeting_created` | 새 회의(노트)를 만듦 (`createNote`) | | `workspace_id` |
| `recording_started` | 녹음이 실제로 시작됨 (권한 허용 · 연결 성공 뒤) | | `workspace_id` |
| `recording_failed` | 녹음 시작에 실패함 | | `workspace_id`, `reason` (오류 코드. 예: `NotAllowedError`) |
| `meeting_ended` | 「회의 종료」 (`endMeeting`) | | `workspace_id` |
| `summary_viewed` | 요약 탭을 엶 | | `workspace_id` |
| `summary_confirmed` | 요약 「검토 완료」 (`approveMeetingReview`) | | `workspace_id` |
| `invite_sent` | 팀원 초대를 보냄 (`createWorkspaceInvitation`) | | `workspace_id` |
| `invite_accepted` | 초대를 수락함 (`acceptInvitationByToken` · `acceptWorkspaceInvitation`) | | `workspace_id` |
| `task_created` | 할 일을 직접 추가함 (`createProjectTask`) | | `workspace_id` |
| `chat_message_sent` | 챗봇에 질문함 (`sendAgentChatMessage`) | | `workspace_id` |
| `integration_connected` | Linear · GitHub 연동을 연결함 | | `provider` |
| `agent_connected` | AI 앱(MCP) 연결을 승인함 (`approveAgentOAuthConsent` · `createAgentDelegation`) | | `workspace_id` |
| `desktop_download_clicked` | 다운로드 페이지 「설치 파일과 새 버전 보기」를 누름 | ✅ | — |
| `help_opened` | 도움말을 엶 | | `from` 또는 `topic` |
| `onboarding_completed` | 「시작하기」 필수 세 단계를 막 마침 | | — |
| `onboarding_dismissed` | 「시작하기」를 닫음 | | `done` (닫을 때 마친 단계 수) |
| `onboarding_reopened` | 「시작 안내 다시 보기」 | | — |
| `speaker_assigned` | 스크립트의 화자를 사람에게 이음 (`assignNoteSpeaker` · `assignSegmentSpeaker`). 연결을 지우거나 「참석자 중에 없다」로 두면 세지 않는다 | | — |
| `review_item_edited` | 회의 정리 결과에 항목을 더하거나 고침 (`createMeetingReviewItem` · `updateMeetingReviewItem`) | | `action` (`created` · `updated`) |
| `tool_call_resolved` | 챗봇의 외부 실행 제안을 승인하거나 거절함 (`resolveToolApproval`) | | `decision` (`APPROVED` · `REJECTED`) |
| `task_completed` | 할 일을 완료 상태로 저장함 (`updateProjectTask`). 이미 완료된 할 일의 내용만 고쳐도 다시 센다 | | `workspace_id` |
| `analysis_requested` | 「다시 분석」 (`requestAnalysis`) | | — |
| `agent_disconnected` | 내 AI 앱(MCP) 연결을 회수함 (`revokeAgentDelegation`) | | — |
| `integration_disconnected` | Linear · GitHub 연동을 끊음 (`disconnectWorkspaceIntegration`) | | `workspace_id`, `provider` |

도구가 스스로 보내는 것:

- PostHog: `$pageview`, `$pageleave`, `$identify`. 모든 PostHog 이벤트에 `client`(`web` · `desktop`) 속성이 붙는다.
- GA4: 페이지뷰, 세션 시작 같은 자동 수집 이벤트.

화면을 열었는지는 따로 이벤트를 두지 않는다. `$pageview`가 모든 화면 이동을 주소(`$pathname`, 쿼리 제외)와 함께 남기므로, 예를 들어 프로젝트 화면 방문은 주소가 `/w/…/projects/…`인 `$pageview`로 센다.

### 어디서 보나

| 보고 싶은 것 | PostHog | GA4 |
|---|---|---|
| 방금 들어온 이벤트 | 「Activity」 — 이벤트 · 사람 · 주소 · 시각이 실시간으로 쌓인다 | 보고서 → 「실시간」 |
| 이벤트 이름과 받은 양 | 「Data management → Events」 — 지금까지 받은 이벤트 이름 전부. 왼쪽 메뉴에 없으면 ⌘K로 `Data management` 검색 | 보고서 → 참여도 → 「이벤트」 |
| 날짜별 횟수 · 사람 수 | 「Product analytics → New insight → Trends」에 이벤트를 고르고 「Total count」 · 「Unique users」 | 보고서 → 참여도 → 「이벤트」에서 이벤트를 누름 |
| 가입 수 | Trends에 서버 `user_signed_up`, 「Total count」. 서버 배포 전 기간은 `login_completed`를 「First time for user」로 센다 | 해당 없음 |
| 단계별 전환 | 「Funnels」 — 저장된 「가입 → 첫 녹음 → 첫 요약」(1단계는 1절 설명 참고) | 해당 없음 |
| 속성별로 나눠 보기 | insight의 「Breakdown」에 `client`, `workspace_id`, `reason`, `$initial_utm_source` | 보고서의 측정기준 |
| 웹 · 서버 이벤트 가르기 | 「Activity」나 insight 필터에 `$lib` — 서버가 보낸 것은 `heymoa-server`, 웹은 `web` | 해당 없음 |
| 한 사람의 기록 | 「People and groups」에서 userId(TSID)로 검색 | 해당 없음 |

PostHog는 한 번이라도 들어온 이벤트만 고르는 목록에 보여 준다. 운영에서 아직 아무도 하지 않은 행동의 이벤트는 insight에서 고를 수 없다.

### PostHog 말고 다른 도구에서 보기

세 도구의 방문자 수는 서로 다른 것이 정상이다. Vercel Analytics는 「이용 통계 보내기」를 꺼도 세고(`site-analytics.tsx`가 거부를 보지 않음) 우리 도메인 주소로 보내서 차단기에 덜 걸린다. PostHog · GA는 외부 주소로 보내서 거부한 사람과 차단기 쓰는 사람만큼 적게 나온다. 방문자 수 자체는 Vercel이 실제에 가장 가깝다.

#### Google Analytics 4 — 유입 경로

analytics.google.com → 측정 ID `G-YL06KCCE4N` 속성. 기간은 오른쪽 위 날짜에서 바꾼다. 「실시간」 말고는 하루쯤 늦게 채워진다. 메뉴 이름이 다르면 위쪽 검색창에 보고서 이름을 친다.

| 볼 수 있는 것 | 보는 방법 |
|---|---|
| 지금 사이트에 있는 사람 · 방금 본 페이지 | 보고서 → 「실시간」 |
| 어디서 들어왔나 (검색 · 직접 · 추천 · 소셜) — **GA에서만** | 보고서 → 획득 → 「트래픽 획득」. 표 첫 열 「세션 기본 채널 그룹」을 눌러 「세션 소스/매체」나 「세션 캠페인」으로 바꾸면 사이트 이름과 UTM 값(4절)이 보인다 |
| 처음 온 사람이 어디서 왔나 | 보고서 → 획득 → 「사용자 획득」 (첫 방문 기준) |
| 페이지별 조회 수 · 머문 시간 | 보고서 → 참여도 → 「페이지 및 화면」 |
| 로그인 버튼 · 설치 파일 클릭 수 | 보고서 → 참여도 → 「이벤트」에서 `login_started` · `desktop_download_clicked` |
| 국가 · 기기 · 브라우저 | 보고서 → 사용자 → 「인구통계 세부정보」 · 「기술 세부정보」 |
| 구글 검색어별 클릭 · 검색으로 들어온 페이지 | 보고서 → 「Search Console」 아래 두 보고서. Search Console 데이터를 GA 화면에서 보는 것이다 |

#### Google Search Console — 검색 노출 · 색인 (여기서만)

search.google.com/search-console → 도메인 속성 `heymoa.app`. 「실적」은 2~3일 늦게 채워지고, 찾는 사람이 아주 적은 검색어는 Google이 개인정보 보호로 표에서 뺀다.

| 볼 수 있는 것 | 보는 방법 |
|---|---|
| 구글에서 무슨 검색어로 몇 번 노출 · 클릭됐나, 클릭률, 평균 순위 | 「실적」 → 위쪽 네 칸(총 클릭수 · 총 노출수 · 평균 CTR · 평균 게재순위)을 눌러 켜고, 아래 「검색어」 · 「페이지」 · 「국가」 · 「기기」 탭 |
| 어떤 페이지가 색인됐나 · 안 된 이유 | 「색인 생성 → 페이지」 |
| sitemap을 읽었나 · 몇 페이지 찾았나 | 「Sitemaps」 |
| 주소 하나의 색인 상태 · 다시 읽어 달라는 요청 | 맨 위 「URL 검사」 칸에 주소 → 결과 화면의 「색인 생성 요청」 |

#### Vercel Analytics · Speed Insights — 실제 방문자 수 · 성능 (여기서만)

Vercel 대시보드 → heymoa.app을 배포하는 웹 프로젝트 → 위쪽 탭.

| 볼 수 있는 것 | 보는 방법 |
|---|---|
| 방문자 · 페이지뷰 · 이탈률 | 「Analytics」 탭 위쪽 그래프. 기간은 오른쪽 위 |
| 경로별 방문 · 들어오기 전 사이트 | 같은 화면 아래 「Pages」 · 「Referrers」 |
| 국가 · 기기 · 브라우저 · OS | 같은 화면 아래 「Countries」 · 「Devices」 · 「Browsers」 · 「Operating Systems」 |
| 실제 사용자 기준 성능 점수 | 「Speed Insights」 탭의 「Real Experience Score」 |
| LCP · INP · CLS · FCP · TTFB | 같은 화면에서 지표를 고르고 「Mobile」 · 「Desktop」을 바꿔 본다. 값은 사용자 75%가 그보다 빠른 기준(P75)이다 |
| 느린 페이지 | 같은 화면 아래 경로별 표에서 점수가 낮은 경로 |

### 이벤트로 바꾸지 않은 요청

API 계약(`openapi3.yml`, heymoa-web `origin/dev` 기준)의 변경 요청(POST · PUT · PATCH · DELETE) 50개 가운데 21개를 이벤트로 바꾼다. 나머지(회의 · 프로젝트 삭제, 멤버 내보내기 · 나가기, 참석자 편집, 로그인 갱신, 알림 읽음 등)는 아직 이벤트가 없다. [제품 지표](../../../product/definition/metrics.md)에 새 사건이 필요해지면 위 표와 `MUTATION_EVENTS`에 더한다.

속성은 enum만 싣는다. 처리방침 7조가 적은 범위(회원 · 워크스페이스 식별자, 사용한 기능)를 넘지 않도록 note_id · chat_id 같은 새 식별자는 보내지 않는다.

서버만 아는 사건은 5절에 있다.

## 4. UTM으로 유입 경로 보기

UTM은 링크 주소 뒤에 붙여 「어디서 들어왔나」를 남기는 값이다. 예: `https://heymoa.app/?utm_source=chatgpt&utm_medium=referral&utm_campaign=beta`.

### 어디서 보나

| 도구 | 어디 | 무엇이 보이나 |
|---|---|---|
| GA4 | 보고서 → 획득 → 「트래픽 획득」 · 「사용자 획득」 | 세션 · 첫 방문 기준 소스/매체/캠페인. UTM이 없으면 referrer와 검색으로 추정한 값 |
| PostHog | insight의 Breakdown에 `utm_source` (이벤트 속성) 또는 `$initial_utm_source` (사람 속성) | 유입별 가입 전환. 예: 위 퍼널을 `$initial_utm_source`로 나누면 「ChatGPT에서 온 사람 중 몇 %가 첫 요약까지 갔나」 |

- 확인한 것: GA는 주소 쿼리를 그대로 받으므로 UTM을 스스로 읽는다. PostHog SDK는 기본값(`save_campaign_params`)으로 `utm_*`을 이벤트 속성과 사람의 첫 값으로 저장하고, 우리 `stripUrlQueries`는 주소 속성(`$current_url` 등)의 쿼리만 지우고 `utm_*` 속성은 건드리지 않는다(코드 확인).
- 미확인: 운영에서 UTM을 붙여 들어와 두 도구에 실제로 찍히는지는 아직 확인하지 않았다.
- 로그인은 Google을 거쳐 돌아오지만 같은 브라우저라 PostHog의 사람 첫 값(`$initial_utm_*`)은 유지된다. 다른 기기에서 다시 들어오면 그 기기의 첫 값은 따로다.

### 링크를 만들 때 (제안)

팀이 같은 값을 쓰지 않으면 `ChatGPT` · `chatgpt` · `gpt`가 서로 다른 유입으로 갈라진다.

| 키 | 규칙 | 예 |
|---|---|---|
| `utm_source` | 어디에 올렸나. 소문자, 띄어쓰기 대신 `-` | `linkedin`, `swm-slack`, `velog` |
| `utm_medium` | 어떤 종류 | `social`, `community`, `email`, `referral` |
| `utm_campaign` | 어떤 알림 · 행사 | `beta-2026-10`, `demo-day` |

UTM은 우리가 직접 배포하는 링크에만 붙인다. 다른 서비스가 스스로 붙이는 값(예: AI 검색이 붙이는 `utm_source`)은 그 서비스가 정한 문자열 그대로 들어온다. 어떤 값이 들어오는지는 GA 「트래픽 획득」에서 확인한다.

## 5. 이벤트 목록 (heymoa-server)

브라우저가 볼 수 없는 순간이 있다. 회의 분석이 끝났는지, 화자 분리가 실패했는지, 브라우저를 닫은 뒤 녹음이 끊겼는지는 서버만 안다. 그런 사건 아홉 개를 heymoa-server `54c69353`(APP-1071)부터 PostHog로 보낸다.

정본: heymoa-server `core/.../shared/application/ProductEvent.kt`(이름 목록), 아래 「언제」 열의 클래스(보내는 자리), 설계는 [APP-1071 spec](../spec/APP-1071/spec.md).

| 이벤트 | 언제 (서버 코드의 자리) | 누구로 | 속성 |
|---|---|---|---|
| `user_signed_up` | OAuth 로그인에서 계정이 처음 만들어짐 (`ResolveOAuthUserHandler`). 같은 계정의 동시 첫 로그인은 커밋된 쪽 하나만 | 가입한 사람 | `provider` (`google`) |
| `meeting_analysis_completed` | 회의 분석 요청 하나가 끝남 (`ReceiveMeetingAnalysisCallbackService`). 요청 단계마다 한 번씩 나므로 「분석 결과가 생성된 회의」는 `summary = true`만 센다 | 분석을 요청한 사람 | `workspace_id`, `summary` (요약을 요청했나), `succeeded_regions` · `failed_regions` (영역 수) |
| `meeting_analysis_failed` | 분석 결과가 형식 검사에서 거절됨 (`RecordMeetingAnalysisRejectionHandler`) · 시간 안에 안 끝나 만료됨 (`RecordExpiredAnalysisRequestsHandler`) | 분석을 요청한 사람 | `workspace_id`, `reason` (`rejected` · `expired`) |
| `diarization_completed` | 화자 분리 결과를 받아 발화에 화자를 이음 (`ReceiveDiarizationResultHandler`) | 회의를 시작한 사람 | `workspace_id` |
| `diarization_failed` | 화자 분리가 실패로 끝남 (`ReceiveDiarizationResultHandler`, `DiarizationJobStateHandler`, `RecoverStaleDiarizationJobsService`). 소리가 없어 건너뛴 회의는 세지 않는다 | 회의를 시작한 사람 | `workspace_id`, `reason` (`vendor_failed` 업체가 실패로 끝냄 · `no_audio_plan` 합본 계획을 다시 못 만듦 · `assembly_failed` 녹음 조각 조립 실패 · `stale` 업체 결과 보존 24시간을 넘김) |
| `recording_interrupted` | 녹음 중(ACTIVE)인 세션을 서버가 닫음 (`InterruptOpenTranscriptionSessionHandler`, `TranscriptionSessionLifecycleHandler.interrupt`). 녹음 시작 전(READY)에 닫힌 것은 세지 않는다 | 녹음을 시작한 사람 | `workspace_id`, `reason` (`heartbeat_timeout` · `internal_error` · `client_protocol_error` · `meeting_ended`) |
| `desktop_login_completed` | 데스크톱 앱 로그인 교환 성공 (`DesktopAuthHandler`) | 로그인한 사람 | — |
| `agent_first_used` | 외부 AI 앱(MCP) 위임으로 처음 요청이 들어옴 (`ResolveAgentDelegationHandler.markUsed`). 위임 행을 잠근 채 `lastUsedAt`이 비어 있을 때 한 번만 | 위임한 사람 | `workspace_id` |
| `invitation_email_sent` | 초대 메일 발송 성공 (`InvitationEmailConsumer`) | 초대한 사람 | `workspace_id` |

- 지표와 잇는 법: [회의 결과 검토 완료율](../../../product/definition/metrics.md#제품-완성의-중심-지표)은 `meeting_analysis_completed`(`summary = true`)가 분모, 웹 `summary_confirmed`가 분자다. [초대 합류율](../../../product/definition/metrics.md#팀과-프로젝트-공간)의 분모는 `invitation_email_sent`다. 웹 `desktop_download_clicked` 다음 단계가 `desktop_login_completed`, 웹 `agent_connected`(동의) 다음 단계가 `agent_first_used`다.
- `recording_interrupted`의 `reason = meeting_ended`는 녹음이 열린 채 「회의 종료」가 와서 서버가 닫은 것이다. 사고가 아니므로 끊김을 셀 때는 뺀다. 사유 값은 `TranscriptionSessionEndReason`을 소문자로 바꾼 것이다.
- 분석 영역 일부만 실패한 것은 `meeting_analysis_failed`가 아니라 `meeting_analysis_completed`의 `failed_regions`로 본다.
- 분석 · 화자 분리 · 녹음 사건에서 「누구로」의 사람이 없으면(요청자를 모르는 옛 요청 등) 회의를 시작한 사람으로 보내고, 그도 없으면 보내지 않는다.
- 제안 단계와 달라진 것: `agent_first_tool_called`는 도구 호출 자리가 아니라 위임 사용 자리에서 세므로 `agent_first_used`로 이름을 바꿨고 `tool_name`은 뺐다. `note_id` · `delegation_id` · `default_workspace_id` · `elapsed_seconds` · `duration_ms`는 처리방침 7조가 적지 않은 식별자이거나 이번에 필요하지 않아 싣지 않는다.

웹과 겹쳐서 **서버에서 보내지 않는** 것: 요약 검토 완료(`summary_confirmed`), 초대 수락(`invite_accepted`), 웹에서 연결한 연동(`integration_connected`).

알아 둘 것: 가입하면 서버가 기본 워크스페이스를 자동으로 만든다(`ProvisionGoogleUserHandler`). 그래서 웹 `workspace_created`에는 첫 워크스페이스가 잡히지 않는다.

### 보내는 방식

- **사람은 웹과 같은 userId(TSID 문자열)로 보낸다.** PostHog `distinct_id`가 웹 `identify`의 값과 같아서 한 사람으로 합쳐진다. 워크스페이스는 group이 아니라 `workspace_id` 속성이다.
- **커밋 뒤에 자기 실행기로 보낸다.** `ProductEvents.record`가 `afterCommit`으로 미루고, 스레드 하나 · 대기열 1000개짜리 실행기가 PostHog `/i/v0/e/`로 보낸다. 대기열이 차거나 전송이 실패하면 WARN 로그만 남기고 버린다. 다시 보내지 않으며, 분석 전송 때문에 본 요청이 실패하지 않는다.
- **운영에서만 보낸다.** 키(`analytics.posthog.api-key`)가 `application.yml`의 prod 문서에만 있다. lab · 로컬은 키가 비어 있어 보내지 않는다.
- **시험 트래픽은 뺀다.** 시험 워크스페이스(`METRICS_TEST_WORKSPACE_IDS`)의 사건은 보내지 않는다. 워크스페이스가 없는 사건(`user_signed_up` · `desktop_login_completed`)은 거르지 않는다.
- **모든 서버 이벤트에 붙는 것:** `$lib = heymoa-server`, `$geoip_disable = true`(서버 IP로 위치를 추정하지 않음). 웹과 달리 `client`는 없다.
- **이용자 거부와 별개다.** 「이용 통계 보내기」를 끈 사람의 서버 사건도 보낸다(사용자 결정, 2026-10-12). 처리방침 5조에 「서버에서 처리된 기록은 이 설정과 별개로 보낸다. 회원 · 워크스페이스 식별자와 사건 종류만 보낸다」를 더했다.
- **속성 기준은 서버 로깅 규칙과 같다.** 토큰 · 요청 본문 · 사용자가 쓴 글(전사 · 채팅 · 제목) · 이메일 · 이름은 보내지 않는다. 한국어 자유문인 실패 사유는 위 enum으로 바꿔 보낸다.

### 남은 것

- **무료 요금제 상한(월 100만 이벤트).** 위 사건은 사람 행동 단위라 상한에 닿기 어렵다. 빈도가 높은 MCP 사용은 위임마다 첫 번째만 보낸다.
- **데스크톱 · 웹 구분.** 녹음 세션에는 어느 클라이언트에서 녹음했는지가 없어 서버 이벤트에 `client`를 채울 수 없다.
- 외부 도구(Linear · GitHub)에 이슈가 실제로 만들어졌는지는 heymoa-ai가 실행해서, 서버가 그 결과를 아는지는 미확인이다.
- 운영에서 서버 이벤트가 실제로 들어오는지는 배포 뒤 PostHog 「Activity」에서 `$lib = heymoa-server`로 확인한다.
