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

---

## Linear 원문 보존 (2026-10-16)

갱신: 2026-10-16

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1034/제품-분석posthog이-없어-가입에서-첫-요약까지-이탈-지점을-모른다)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Done`, 우선순위 `Medium`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

```markdown
## 현상

사용자가 가입한 뒤 워크스페이스·프로젝트를 만들고 첫 회의를 녹음해 요약을 확인하기까지 어느 단계에서 멈추는지 볼 수단이 없습니다(온보딩 이슈 <issue id="77805086-0e9e-4363-b87b-588f2df368c0" href="https://linear.app/minswon/issue/APP-1023/처음-가입한-사용자가-첫-회의를-녹음해-요약을-받기까지-안내받지-못한다">APP-1023</issue> 의 완료 기준인 「가입 → 첫 녹음 → 첫 요약 확인 전환」을 잴 지표가 없음).

## 하는 일 (초안, 설계로 확정)

* PostHog(클라우드 또는 셀프호스트 선택) 도입: 이벤트 설계 먼저 — 가입, 워크스페이스·프로젝트 생성, 노트 생성, 녹음 시작·종료, 요약 열람, 검토 확정, 할 일 완료, 외부 에이전트 연결, 데스크톱 앱 연결.
* 식별: 사용자 id(TSID)만 식별자로 보내고 이메일·이름·회의 제목·전사·채팅 같은 **사용자가 쓴 글은 속성에 싣지 않는다**(`logging` 규칙과 같은 기준).
* 동의·옵트아웃: 쿠키 안내와 끄는 방법, 로컬·lab·목 환경에서는 꺼 둔다.
* 퍼널과 유지(retention) 대시보드 하나, 실패 이벤트(녹음 시작 실패·권한 거부)도 수집.

## 하지 않는 것

* 서버 이벤트 수집(필요해지면 별도), 세션 리플레이(개인정보 검토 뒤 별도 결정).

## 결정할 것

* 클라우드 vs 셀프호스트, 프록시(광고 차단 우회 여부), 이벤트 이름 규약, 데이터 보존 기간.

## 완료 기준

* 새 계정으로 가입 → 첫 요약 확인까지 이벤트가 퍼널로 보이고, 속성에 사용자가 쓴 글이 없음을 확인했다.

## 정한 것

* **이벤트**: `login_started`, `login_completed`(사람마다 처음 = 가입), `workspace_created`, `project_created`, `meeting_created`, `recording_started`, `recording_failed`(`reason`, 예: `NotAllowedError`), `meeting_ended`, `summary_viewed`, `summary_confirmed`, `invite_sent`, `invite_accepted`, `task_created`, `chat_message_sent`, `integration_connected`, `agent_connected`, `desktop_download_clicked`, `help_opened`, `onboarding_dismissed`, `onboarding_reopened`. 서버 변경 요청에서 나는 이벤트는 `lib/query/query-client.ts`의 `MutationCache.onSuccess` 한 곳에서 operationId 표로 냅니다.
* **속성**은 id·종류·개수만 싣습니다(`workspace_id`, `reason`, `provider`). 모든 이벤트에 `client`(web/desktop)를 붙입니다.
* **식별**은 userId만 쓰고, 로그아웃·세션 만료 때 초기화합니다.
* autocapture·세션 녹화·히트맵·dead click·설문은 끕니다. 전송 직전에 주소의 쿼리·해시를 지웁니다(초대 토큰, OAuth state).
* PostHog Cloud **US**, 프록시는 일단 두지 않습니다(광고 차단만큼 덜 잡히면 `/ingest` 프록시 추가).
* **거부 방법**: 내 계정 설정 「이용 통계 보내기」(브라우저별 localStorage `heymoa:analytics-opt-out`). 개인정보 처리방침 5·7절에 PostHog를 반영합니다.
* 수집은 기존 게이트대로 운영(`VERCEL_ENV=production`)에서만 켭니다.

## 남은 것

* `할 일 완료`·`데스크톱 앱 연결` 이벤트, 퍼널·유지 대시보드
* PostHog 프로젝트 생성 → 「Discard client IP data」 켜기 → 처리방침 7절의 PostHog 연락처·이벤트 보관 기간 채우기와 시행일 → 키 투입
* lab 배포가 `VERCEL_ENV=production` 조건에 걸리는지 확인
```

## 댓글 원문

### 댓글 74763f11-5318-4355-b0dc-0daf9ec55aa6

```json
{
  "id": "74763f11-5318-4355-b0dc-0daf9ec55aa6",
  "attachments": [],
  "createdAt": "2026-10-12T04:04:20.216Z",
  "updatedAt": "2026-10-12T04:04:20.176Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "9fc83db1-4485-4e07-8473-a56682c5e20e",
    "name": "한지원"
  },
  "onBehalfOf": null
}
```

```markdown
머지: [f621d89](https://github.com/team-minswon/heymoa-web/commit/f621d890f7d372936e36cdadb1c6bc0b9d3b4d2a)(PRO-58 통합, dev·main) · 이슈 커밋 [ea22c19](https://github.com/team-minswon/heymoa-web/commit/ea22c194bcb47031858f607def987ca521dd3266)

**된 것**
- `lib/analytics/track.ts`에 이벤트 이름 표를 두었습니다(APP-1023의 `onboarding_completed`까지 21개).
- 서버 변경 요청에서 나는 이벤트는 mutation operationId → 이벤트 표 한 곳에서 냅니다(`MutationCache.onSuccess`).
- PostHog 설정과 전송 처리
  - autocapture·세션 녹화·히트맵·dead click·설문과 `/flags` 요청을 껐습니다.
  - 전송 직전에 주소의 쿼리·해시를 지웁니다(초대 토큰, OAuth state).
  - 초기화 전에 난 이벤트는 20개까지 쌓았다가 보냅니다.
- 식별은 userId만 쓰고, 로그아웃·세션 만료 때 초기화합니다.
- 내 계정 설정에 「이용 통계 보내기」 토글을 두었습니다.
  - 끄면 PostHog를 아예 초기화하지 않고, GA로 가는 기능 이벤트도 막습니다.
  - 저장소가 막힌 브라우저에서도 그 문서 동안은 지켜집니다.
- GA에는 유입 이벤트 둘만 보냅니다(APP-1037).
- vitest(`track`·`track-init`), 게이트 5종, codex 6회를 통과했습니다.

**안 된 것**
- **`POSTHOG_PROJECT_KEY`가 비어 있어 아직 아무것도 수집하지 않습니다.** 키를 넣는 순서는 이렇습니다.
  1. PostHog 프로젝트를 만듭니다.
  2. Discard client IP data를 켭니다.
  3. 처리방침 5·7절 PostHog 문안을 완성합니다(연락처·이벤트 보관 기간·시행일).
  4. 키와 그 문안을 한 커밋으로 넣습니다.
- 그래서 완료 기준의 「퍼널로 보인다」는 키를 넣은 뒤에 확인합니다.
- 할 일 완료·데스크톱 앱 연결 이벤트와 퍼널·유지 대시보드는 하지 않았습니다.
- lab 배포가 `VERCEL_ENV=production` 조건에 걸리는지도 아직 확인하지 않았습니다.

**설계와 달라진 것**
- 「정한 것」의 처리방침 5·7절 반영은 이번 머지에서 뺐습니다. 수집하지 않는 도구를 처리방침에 먼저 적지 않으려고, 키와 같이 넣습니다.
- 거부 상태의 원본은 SDK의 opt_out이 아니라 우리 키(`heymoa:analytics-opt-out`) 하나입니다. `reset()`이 SDK의 동의 상태를 지우기 때문입니다.
```

### 댓글 abd2a3a1-1900-4f35-9b31-ce9742ef8c90

```json
{
  "id": "abd2a3a1-1900-4f35-9b31-ce9742ef8c90",
  "attachments": [],
  "createdAt": "2026-10-09T08:21:57.253Z",
  "updatedAt": "2026-10-09T08:21:57.235Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "9fc83db1-4485-4e07-8473-a56682c5e20e",
    "name": "한지원"
  },
  "onBehalfOf": null
}
```

```markdown
codex 리뷰 6회 끝에 PRO-58 프로젝트 브랜치에 넣었습니다(`ea22c19`, dev 반영은 프로젝트를 마칠 때 한 번에).

리뷰가 짚은 것은 모두 **PostHog 키를 넣었을 때** 생기는 개인정보 경계였고, 지금은 키가 비어 있어 실제로 나간 것은 없습니다. 착수 때 안과 달라진 점이 있어 남깁니다.

- **초기화 전 이벤트**: 첫 화면의 effect가 PostHog 초기화보다 먼저 돌아 `integration_connected`·`summary_viewed`가 버려졌습니다 → 20개까지 모아 켤 때 보냅니다.
- **주소의 토큰**: 이름 목록(`$current_url` 등)으로 쿼리를 지우면 SDK가 붙이는 `$session_entry_url`·`$session_entry_referrer`에 초대 토큰·OAuth state가 남았습니다(P1) → 이름이 아니라 값이 절대 주소인 모든 속성에서 지웁니다.
- **거부의 원본을 하나로**: 처음에는 SDK의 동의 저장(`opt_out_capturing`)과 우리 키를 같이 썼는데, 로그아웃 `reset()`이 SDK 동의를 지우고 저장 공간이 꽉 차면 저장도 안 돼 둘이 어긋났습니다. 기능 플래그 요청(`/flags`)은 `before_send`를 거치지 않아 거부한 사람의 userId도 나갔습니다. → 거부의 원본은 localStorage `heymoa:analytics-opt-out` 하나이고, 거부한 브라우저에서는 PostHog를 켜지 않으며, 켜진 뒤 거부하면 `before_send`가 버립니다. 기능 플래그는 쓰지 않아 끕니다(`advanced_disable_flags`). 저장하지 못한 선택은 그 문서 동안 메모리로 지킵니다.

검증: 단위 2232 · lint · typecheck · build · e2e 94 통과.
```

### 댓글 7827b793-30ce-4800-b42e-2d7a3658b254

```json
{
  "id": "7827b793-30ce-4800-b42e-2d7a3658b254",
  "attachments": [],
  "createdAt": "2026-10-09T07:50:18.763Z",
  "updatedAt": "2026-10-09T07:50:18.723Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "9fc83db1-4485-4e07-8473-a56682c5e20e",
    "name": "한지원"
  },
  "onBehalfOf": null
}
```

```markdown
착수합니다. 브랜치 `feature/app-1034-제품-분석posthog이-없어-가입에서-첫-요약까지-이탈`을 PRO-58 프로젝트 브랜치에서 따고 거기로 돌아갑니다.

- **이번 커밋**: `posthog-js` 추가, `lib/analytics/track.ts`(이벤트 이름 표 · `MutationCache.onSuccess` 한 곳 · 주소 쿼리 제거 · 거부 플래그), 로그인·녹음·요약·연동·다운로드·도움말 이벤트, 로그아웃 때 초기화, 내 계정 설정 「이용 통계 보내기」 토글. APP-1037 결정대로 GA에는 `login_started`·`desktop_download_clicked`만 보냅니다.
- **PostHog는 꺼진 채로 들어갑니다.** 프로젝트 키 자리(`components/analytics/site-analytics.tsx`)가 비어 있어 PostHog로는 아무것도 나가지 않습니다.
- **처리방침 5·7절 PostHog 문안은 이번 커밋에서 뺍니다.** 7절에 PostHog 연락처·보관 기간이 비어 있어 지금 넣으면 운영 `/privacy`에 자리표시가 그대로 보입니다. PostHog 프로젝트를 만든 뒤 키·처리방침 문안·시행일을 한 커밋으로 넣고, 그때 「Discard client IP data」도 켭니다.
- 남은 이벤트(`할 일 완료`·`데스크톱 앱 연결`)와 퍼널·유지 대시보드는 이번 커밋에 넣지 않습니다.
```

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1034",
  "uuid": "e8955ce0-7bdf-4b95-b581-28abbef75f3f",
  "title": "제품 분석(PostHog)이 없어 가입에서 첫 요약까지 이탈 지점을 모른다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1034/제품-분석posthog이-없어-가입에서-첫-요약까지-이탈-지점을-모른다",
  "gitBranchName": "feature/app-1034-제품-분석posthog이-없어-가입에서-첫-요약까지-이탈",
  "createdAt": "2026-10-09T05:41:24.113Z",
  "updatedAt": "2026-10-12T05:59:19.243Z",
  "archivedAt": null,
  "completedAt": "2026-10-12T04:04:32.288Z",
  "startedAt": "2026-10-09T07:50:17.335Z",
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [
    "heymoa-web"
  ],
  "attachments": [],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "1a84957b-42f3-41b0-a825-cb56849ce7b3",
        "name": "Backlog",
        "type": "backlog"
      },
      "startedAt": "2026-10-09T05:41:24.113Z",
      "endedAt": "2026-10-09T07:50:17.362Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-09T07:50:17.362Z",
      "endedAt": "2026-10-12T04:04:32.305Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-12T04:04:32.305Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "한지원",
  "assigneeId": "9fc83db1-4485-4e07-8473-a56682c5e20e",
  "project": "[PRO-58] 서비스 온보딩과 사용자 문서",
  "projectId": "47278488-4a39-48a7-83e3-f376bd2852fa",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "f09e9835-8f5f-4b1f-8fce-05bfd7f1139c",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1037",
        "title": "유입 분석 도구(GA 등)를 쓸지 정해지지 않아 사용자 유입을 모른다"
      },
      {
        "id": "APP-1023",
        "title": "첫 가입 사용자가 첫 요약까지 가는 길을 안내받지 못한다"
      },
      {
        "id": "APP-1072",
        "title": "화자 지정·결과 수정·외부 실행 승인·할 일 완료 같은 핵심 행동이 분석 이벤트에 없다"
      },
      {
        "id": "APP-1070",
        "title": "분석 이벤트·UTM·검색용 공개 페이지가 팀 문서에 정리돼 있지 않다"
      },
      {
        "id": "APP-1068",
        "title": "PostHog 키가 비어 있어 제품 분석 이벤트가 하나도 수집되지 않는다"
      },
      {
        "id": "APP-1024",
        "title": "사용자가 읽을 도움말 문서가 없다"
      }
    ],
    "duplicateOf": null
  }
}
```
