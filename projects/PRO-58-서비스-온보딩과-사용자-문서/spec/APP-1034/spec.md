# 가입부터 첫 요약까지의 행동을 PostHog 이벤트로 남긴다

- 이슈: [APP-1034](https://linear.app/minswon/issue/APP-1034) — 관련 [APP-1037](https://linear.app/minswon/issue/APP-1037)(GA 역할) · [APP-1068](https://linear.app/minswon/issue/APP-1068)(키 투입 · 처리방침) · [APP-1023](https://linear.app/minswon/issue/APP-1023)(시작하기 체크리스트) · [APP-1072](https://linear.app/minswon/issue/APP-1072)(이벤트 확장)
- 프로젝트: [PRO-58 서비스 온보딩과 사용자 문서](../../prd.md) — 이벤트 목록 · 도구별 역할 · PostHog 프로젝트 설정은 [분석 이벤트 · UTM · 검색 노출](../../docs/analytics-and-search.md)
- 영향받는 서비스: heymoa-web
- 계약 변경: 없음. orval이 만든 operationId 이름을 읽기만 한다
- 읽은 코드: heymoa-web `ea22c19` · `origin/dev @ 3934e2f`

## 무엇이 문제인가

사용자가 가입한 뒤 워크스페이스 · 프로젝트를 만들고 첫 회의를 녹음해 요약을 확인하기까지, 어느 단계에서 멈추는지 볼 수단이 없었다. APP-1023의 완료 기준 「가입 → 첫 녹음 → 첫 요약 확인 전환」을 잴 지표가 없다는 뜻이다. 실측은 없다. 잴 도구가 없었기 때문이다.

- 운영에 켜져 있던 분석 도구는 Google Analytics 4(GA4, `G-YL06KCCE4N`)와 Vercel Analytics · Speed Insights였다. 둘 다 페이지뷰와 성능만 받고, 사람 단위로 어떤 기능을 썼는지는 받지 않았다.
- 어느 도구가 무엇을 세는 정본인지 정해져 있지 않았다(APP-1037).
- 화면에 전사 · 요약이 그대로 있고, 개인정보 처리방침은 「회의 음성 · 스크립트 · 노트의 내용은 분석 도구로 전송하지 않는다」고 약속한다. 화면 글자를 가져가는 수집은 이 약속과 부딪힌다.
- 주소 쿼리에 비밀 값이 실린다. `/invite?token=`에는 초대 토큰이, `/oauth/*`에는 외부 AI 앱 인가의 state · code가 있다.

## 이렇게 만든다

### 이벤트 이름과 내는 자리

- **이름은 `lib/analytics/track.ts`의 union 타입 `AnalyticsEvent` 하나에 둔다.** 표에 없는 이름은 컴파일되지 않는다. PostHog 깔때기는 이름 문자열로 묶이는데, 호출부마다 손으로 쓰면 `meeting_create` · `meeting_created`처럼 갈라지기 때문이다. 이름은 과거형 snake_case이고, 이 커밋에서 20개다. 목록은 이벤트 문서 3절에 있다.
- **서버 변경 요청이 성공해서 나는 이벤트는 한 곳에서 낸다.** `lib/query/query-client.ts`의 `MutationCache.onSuccess`가 `trackMutation`을 부르고, `MUTATION_EVENTS` 표가 orval operationId를 이벤트 이름으로 바꾼다(예: `createNote` → `meeting_created`). 요청 변수에 `workspaceId`가 있으면 `workspace_id` 속성으로 싣는다.
- **화면만 아는 사건은 호출부에서 `track()`을 부른다.** 로그인 시작 · 완료, 녹음 시작 · 실패(`reason`), 요약 열람, 연동 연결, 데스크톱 앱 다운로드 클릭, 도움말 열기다.
- **속성은 id · 종류 · 개수만 싣는다**(`workspace_id`, `reason`, `provider`). 회의 제목 · 전사 · 이메일 · 이름은 싣지 않는다. 모든 이벤트에 `client`(`web` · `desktop`)를 붙인다.
- **가입은 따로 보내지 않았다.** 웹은 서버에게서 신규 여부를 받지 못해, 사람마다 첫 `login_completed`를 가입으로 본다.
- `onTrack`으로 이벤트를 듣는 쪽을 둘 수 있다. APP-1023의 체크리스트가 「해 봤다」를 기록할 때 쓴다.

### 언제 켜지나

- **운영에서만 켠다.** 기존 게이트 `shouldCollectAnalytics()`(`VERCEL_ENV === "production"`)를 그대로 쓴다. `SiteAnalytics`가 Server Component라 preview · 로컬 · e2e에서는 스크립트가 HTML에 실리지 않는다.
- **PostHog 프로젝트 키가 비면 PostHog만 꺼진다.** 키 자리는 `components/analytics/site-analytics.tsx`의 `POSTHOG_PROJECT_KEY`다. 이 커밋에서는 PostHog 프로젝트가 없어 빈 문자열로 두었다. 키는 APP-1068이 넣는다.
- `SiteAnalytics`를 Providers 안으로 옮겼다. `PostHogAnalytics`가 로그인한 사람을 알아야 하기 때문이다. 그 안에서 effect 하나가 PostHog를 켜고(`initAnalytics`), 다음 effect가 사람을 묶는다(`identifyUser`).
- **켜기 전에 난 이벤트는 20개까지 모았다가 켤 때 차례대로 보낸다.** 연동 복귀 주소나 요약 링크로 처음 들어오면 그 화면의 effect가 초기화보다 먼저 돌아, `integration_connected` · `summary_viewed`가 버려졌다.

### 사람을 묶는 방법

- 로그인하면 `identify(userId)`만 부른다. userId는 TSID다. 이메일 · 이름은 보내지 않는다. 로그인 전에는 PostHog가 만든 임의 id로 센다(`person_profiles: "identified_only"`).
- 로그아웃과 세션 만료가 모두 지나는 `leaveAuthenticatedApp`(`components/auth/auth-provider.tsx`)에서 `posthog.reset()`을 부른다. 같은 브라우저의 다음 사람이 이전 사람으로 묶이지 않게 하려는 것이다.

### 끈 것과 주소 정리

- autocapture, rage click, dead click, 히트맵, 세션 녹화, 설문을 초기화 옵션에서 끈다. 이벤트는 `track()`으로만 나간다.
- 기능 플래그도 끈다(`advanced_disable_flags`). 켜 두면 `identify()`마다 `/flags` 요청으로 userId가 나가는데, 이 요청은 `before_send`를 거치지 않는다.
- PostHog로는 `https://us.i.posthog.com`에 바로 보낸다. 우리 도메인을 거치는 프록시는 두지 않는다.
- **`before_send`가 보내기 직전에 주소의 쿼리 · 해시를 지운다**(`stripUrlQueries`). 속성 이름이 아니라 값으로 고른다. 값이 `http(s)://`로 시작하는 문자열이면 모두 지우고, `$initial_person_info`처럼 한 단계 안쪽 객체의 값도 지운다. `utm_source` 같은 주소가 아닌 값은 그대로 두어, PostHog에서 유입별 전환을 볼 수 있다.

### 이용자의 거부

- 내 계정 설정에 「이용 통계 보내기」 스위치를 둔다(`components/settings/account-settings-form.tsx`). 설명은 「어떤 기능을 썼는지만 보내고, 회의 내용은 보내지 않습니다. 이 브라우저에만 적용됩니다」이다.
- **거부의 원본은 localStorage `heymoa:analytics-opt-out` 하나다.** 그래서 브라우저마다 따로다. PostHog SDK의 동의 저장(`opt_out_capturing`)은 쓰지 않는다.
- 거부한 브라우저에서는 PostHog를 아예 초기화하지 않는다. 켜 두면 이벤트가 아니어도 SDK가 스스로 요청을 보내기 때문이다. 켜진 뒤에 거부하면 `before_send`가 자동 이벤트(`$pageview` · `$pageleave`)까지 버린다. 다시 허용하면 다음 문서부터 켜진다.
- localStorage에 쓰지 못하면(사생활 보호 모드 · 저장 공간 부족) 그 문서 동안은 메모리 값이 저장소보다 우선한다.
- 거부해도 체크리스트 같은 기기 안의 듣는 쪽에는 알린다. 바깥으로 보내는 것만 막는다.

### GA와 나눈 역할 (APP-1037)

같은 사건을 두 도구가 따로 세면 숫자가 갈라진다. 그래서 GA4에는 페이지뷰와 `GA_EVENTS` 두 개(`login_started`, `desktop_download_clicked`)만 보내고, 나머지는 PostHog에만 보낸다. 역할표의 정본은 `track.ts`의 주석이다. 「이용 통계 보내기」를 끄면 GA로 가는 이 두 이벤트도 막힌다. GA 페이지뷰는 Google의 차단 부가기능으로 거부한다.

### 시험

- `lib/analytics/track.test.ts`: operationId 변환, GA로는 유입 이벤트만 보내는지, 거부하면 바깥으로 보내지 않는지, 저장소가 막히거나 꽉 찬 브라우저, `stripUrlQueries`(`$session_entry_url`의 초대 토큰 · OAuth state가 지워지고 `utm_source`는 남는지)
- `lib/analytics/track-init.test.ts`: 켜기 전 이벤트를 차례대로 보내는지, 거부한 브라우저에서 PostHog를 켜지 않는지
- `components/settings/account-settings-form.test.tsx`: 스위치

## 무엇을 포기했나

| 대안 | 왜 안 골랐나 |
|---|---|
| PostHog 셀프호스트 | 이슈의 「결정할 것」이었고 Cloud US로 정했다. 셀프호스트를 뺀 이유는 이슈 · 코멘트에 없다(미확인) |
| `/ingest` 리버스 프록시로 광고 차단기를 피한다 | 차단기 때문에 덜 잡힌다는 근거가 아직 없다. 넣을 때는 `next.config` rewrites로 두고 `proxy.ts` matcher에서 그 경로를 빼야 한다(코드 주석) |
| SDK의 동의 저장(`opt_out_capturing`)을 우리 키와 같이 쓴다 | 로그아웃 `reset()`이 SDK의 동의를 지우고, 저장 공간이 차면 한쪽만 저장돼 둘이 어긋났다(codex 4 · 5회차) |
| autocapture · 세션 녹화 · 히트맵을 켠다 | 화면에 전사 · 요약이 그대로 있다. 처리방침이 회의 내용을 분석 도구로 보내지 않는다고 약속한다 |
| 주소 속성을 이름 목록(`$current_url` 등)으로 골라 쿼리를 지운다 | SDK가 이름을 조합해 붙이는 `$session_entry_url` · `$session_entry_referrer`에 초대 토큰과 OAuth state가 남았다(codex 2회차 P1) |
| mutation 성공 이벤트를 호출부마다 `track()`으로 낸다 | 열두 곳에 흩어지고, 빠뜨려도 아무도 모른다 |
| GA에도 모든 이벤트를 보낸다 | 같은 사건을 두 도구가 따로 세면 어느 숫자를 믿을지 정할 수 없다(APP-1037) |
| 처리방침 5 · 7조의 PostHog 문안을 이 커밋에 넣는다 | 7조의 PostHog 연락처 · 보관 기간이 비어 있어 운영 `/privacy`에 자리표시가 보인다. 수집하지 않는 도구를 처리방침에 먼저 적지 않으려고 키와 같이 넣기로 했다(APP-1068) |

## 범위 밖

- 서버만 아는 사건(가입, 분석 완료, 화자 분리 등). [APP-1071](../APP-1071/spec.md)이 만든다.
- 세션 녹화. 개인정보 검토 뒤 따로 정한다.
- GA · Vercel 페이지뷰 주소의 초대 토큰. [APP-1046](https://linear.app/minswon/issue/APP-1046)으로 다뤘다가 취소했다. 초대 수락에는 초대받은 이메일과 같은 계정이 필요해 토큰만으로는 쓸 수 없다.
- PostHog 키 투입과 처리방침 문안. APP-1068이 한 커밋으로 넣는다.

## 어떻게 실패하나

| 상황 | 영향 | 감지 · 복구 |
|---|---|---|
| 광고 차단기를 쓰거나 거부한 사람 | 그만큼 PostHog · GA 숫자가 적다 | 따로 감지하지 않는다. 방문자 수는 우리 도메인으로 보내는 Vercel Analytics가 실제에 가장 가깝다 |
| 켜기 전 이벤트가 20개를 넘음 | 늦게 난 것부터 버려진다 | 감지하지 못한다. 첫 화면에서 20개를 넘는 경우는 없다고 보고 수용했다 |
| SDK가 두 단계 이상 깊은 객체에 주소를 싣는다 | 그 주소의 쿼리는 지워지지 않는다 | PostHog Activity에서 속성을 직접 봐야 안다. `stripUrlQueries`를 넓혀 고친다 |
| 한 브라우저에서만 거부 | 다른 브라우저에서는 계속 수집된다 | 설정 문구와 처리방침에 「그 브라우저에서는」이라고 적었다 |

되돌릴 때는 `POSTHOG_PROJECT_KEY`를 비우면 PostHog만 꺼진다. 이미 보낸 이벤트는 PostHog에 남으므로 지우려면 PostHog에 따로 삭제를 요청해야 한다.

## 열린 질문

- [ ] lab 배포가 `VERCEL_ENV=production` 조건에 걸리는지 미확인이다. 걸리면 lab 방문이 운영 지표에 섞인다. Vercel 프로젝트의 환경 설정으로 확인한다.
- [ ] `/ingest` 프록시가 필요한지. Vercel Analytics 방문자 수와 PostHog `$pageview` 사람 수의 차이로 판단한다.

## 다 됐다고 판단하는 기준

- [ ] 운영에서 새 계정으로 가입부터 첫 요약 확인까지의 이벤트가 PostHog 퍼널로 보인다(키를 넣은 APP-1068 뒤에 확인).
- [ ] PostHog에 들어온 이벤트 속성에 회의 제목 · 전사 · 이메일 · 이름이 없다.
- [ ] `/invite?token=…`로 들어와도 PostHog에 남은 주소 속성에 토큰이 없다.
- [ ] 「이용 통계 보내기」를 끈 브라우저에서 새로 열면 `us.i.posthog.com`으로 가는 요청이 없고, GA로 `login_started` · `desktop_download_clicked`가 가지 않는다.
- [ ] preview 배포와 로컬의 HTML에 분석 스크립트가 없다.
- [ ] 로그아웃한 브라우저에서 다른 사람이 로그인하면 새 userId로 묶인다.

## 구현 기록

- 이슈 커밋 `ea22c19`(PRO-58 프로젝트 브랜치). PRO-58 통합 머지 `f621d89`로 dev · main에 들어갔다.
- codex 리뷰 6회. 1~5회차의 P1 1건 · P2 6건을 반영했고 6회차는 지적이 없었다. 리뷰로 바뀐 것은 켜기 전 이벤트 모으기, 값 기준 쿼리 제거, 거부 원본을 우리 키 하나로 둔 것, 기능 플래그 끄기, 저장하지 못한 선택의 메모리 보관이다.
- 검증: 단위 2232 · lint · typecheck · build · e2e 94 통과(이슈 코멘트 기준).
- 이슈 「정한 것」과 달라진 것
  - 처리방침 5 · 7조 반영을 이 커밋에서 뺐다. APP-1068 `ad42643`이 키와 함께 넣었다.
  - 거부 상태의 원본이 SDK opt_out이 아니라 우리 키다.
- 뒤에 달라진 것
  - 이벤트 수: 20개 → APP-1023 `a67b5b0`이 `onboarding_completed`를 더해 21개 → APP-1072 `4e83bb3`이 28개. APP-1072는 `MUTATION_EVENTS`가 요청 내용을 보고 이벤트와 속성을 고르는 함수도 받게 바꿨다.
  - 이슈 「남은 것」 가운데 할 일 완료는 APP-1072가 `task_completed`로 더했다. 데스크톱 앱 연결은 웹 이벤트가 없고, 가장 가까운 것이 APP-1071의 서버 이벤트 `desktop_login_completed`(데스크톱 로그인 성공)다. 퍼널은 APP-1068에서 저장했다. 유지(retention)는 PostHog 기본 insight만 있다.
  - APP-1071이 서버 `user_signed_up`을 더해 가입은 그 이벤트로 센다(이벤트 문서 3절). 그런데 `origin/dev`의 `track.ts` 머리 주석은 아직 「가입은 따로 보내지 않는다 — 사람마다 첫 `login_completed`가 곧 가입」이라고 적고 있다.
