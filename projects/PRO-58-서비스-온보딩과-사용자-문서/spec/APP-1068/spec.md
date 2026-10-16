# PostHog 프로젝트 키와 처리방침 문안을 한 커밋으로 넣어 수집을 켠다

- 이슈: [APP-1068](https://linear.app/minswon/issue/APP-1068) — 관련 [APP-1034](https://linear.app/minswon/issue/APP-1034)(이벤트 · 거부 토글, [spec](../APP-1034/spec.md)) · [APP-1037](https://linear.app/minswon/issue/APP-1037)(GA 역할) · [APP-1069](https://linear.app/minswon/issue/APP-1069)(사람이 운영에서 확인) · [APP-1071](https://linear.app/minswon/issue/APP-1071)(서버 이벤트, [spec](../APP-1071/spec.md))
- 프로젝트: [PRO-58 서비스 온보딩과 사용자 문서](../../prd.md) — PostHog 프로젝트 설정과 이벤트 목록은 [분석 이벤트 · UTM · 검색 노출](../../docs/analytics-and-search.md) 1 · 3절
- 영향받는 서비스: heymoa-web. 코드 밖에서 PostHog 프로젝트 설정
- 계약 변경: 없음
- 읽은 코드: heymoa-web `ad42643` · `origin/dev @ 3934e2f`

## 무엇이 문제인가

APP-1034가 넣은 이벤트 이름 표, 「이용 통계 보내기」 거부 토글, 주소 쿼리 제거는 운영(dev · main `f621d89`)에 들어가 있었다. 그런데 PostHog 프로젝트가 없어 `components/analytics/site-analytics.tsx`의 `POSTHOG_PROJECT_KEY`가 빈 문자열이었고, 그래서 PostHog가 초기화되지 않아 아무 이벤트도 수집되지 않았다. 볼 수 없던 것은 둘이다.

- 가입 → 첫 녹음 → 첫 요약 깔때기
- 유입 경로별 실제 가입 수. APP-1037의 역할 나누기로 가입 완료와 첫 UTM은 PostHog로만 간다.

키만 넣을 수도 없었다. 개인정보 처리방침(당시 시행일 2026-09-04) 5 · 7조는 분석 도구로 Google과 Vercel만 적고 있어서, 키를 넣는 순간 처리방침에 없는 사업자로 보내게 된다. 7조에 적어야 할 PostHog의 이전 국가 · 보관 기간은 프로젝트 리전과 요금제가 정해져야 쓸 수 있었다.

처리방침 10조는 「변경 사항과 시행일을 서비스 화면에 미리 알린다」, 「이용자에게 불리한 변경은 시행일로부터 최소 30일 전에 알린다」고 약속한다.

## 이렇게 만든다

### PostHog 프로젝트 (사람이 만든다)

- Cloud US, 무료 요금제다. 무료 요금제는 월 100만 이벤트 상한에 보관 1년이다. 코드가 이미 `us.i.posthog.com`으로 보내게 되어 있다.
- 프로젝트 설정에서 「Discard client IP data」를 켠다. 처리방침의 「IP는 국가 · 도시 추정에만 쓰고 저장하지 않음」은 이 설정이 켜져 있어야 사실이다.
- autocapture · heatmaps · web vitals · Session Replay를 프로젝트 설정에서도 끈다. 코드(`initAnalytics`)에서 이미 끄지만 양쪽에서 막아 둔다.
- 설정값과 각각의 이유는 이벤트 문서 1절 「PostHog 프로젝트 설정」에 있다.

### 키

- `POSTHOG_PROJECT_KEY`에 `phc_…` 프로젝트 키를 넣는다. 브라우저에 그대로 실리는 공개 키라 비밀이 아니고, GA 측정 ID처럼 소스에 둔다.
- 키 위 주석에 처리방침이 이 프로젝트를 전제로 적혀 있다는 것을 남긴다(US · 무료 요금제 · IP 버림). 리전 · 요금제 · IP 설정을 바꾸면 7조와 시행일을 같은 커밋에서 고친다.
- **키와 처리방침 문안은 한 커밋으로 넣는다.** 키가 먼저 운영에 나가는 순간이 없게 하려는 것이다.

### 처리방침 (`app/(static)/privacy/page.tsx`)

- **5조 「쿠키와 접속 분석」**
  - 도구 목록에 PostHog를 더한다.
  - PostHog로 보내는 항목을 적는다. 회원 식별자, 워크스페이스 식별자, 사용한 기능과 그 시각, 방문한 화면의 주소(쿼리 제외), 기기 · 브라우저 정보다. 이메일 · 이름은 보내지 않는다고 적는다.
  - 화면 녹화와 클릭 자동 수집은 쓰지 않는다고 적는다.
  - 거부 방법을 적는다. 내 계정 설정에서 「이용 통계 보내기」를 끄면 그 브라우저에서는 PostHog로 보내지 않고, 기능 이용 기록도 GA로 보내지 않는다. 꺼도 서비스 이용에 제한이 없다.
- **7조 「처리 위탁과 국외 이전」**
  - 이용 통계 분석 사업자와 국외 처리 사업자 목록에 PostHog를 더한다.
  - PostHog 국외 이전 문단을 새로 둔다. 이전받는 자는 PostHog Inc.(privacy@posthog.com), 이전 국가는 미국, 보관은 1년이다. 이전 항목은 5조의 항목에 접속 IP를 더한 것이고, IP는 국가 · 도시 추정에만 쓰고 저장하지 않는다. 5조의 방법으로 거부할 수 있다.
- **시행일을 2026년 10월 12일로 바꾸고 바로 시행한다.** 10조의 30일 전 고지 대신 사용자가 즉시 시행을 골랐다.
- **맨 위에 「변경 안내」를 둔다.** 문서 틀 `LegalDocument`(`app/(static)/legal-document.tsx`)에 선택 속성 `notice`를 더했고, 값이 있으면 제목 · 설명 아래에 굵은 「변경 안내」와 함께 그린다. 처리방침은 「이용 통계 분석에 PostHog를 더했고, 무엇을 보내고 어떻게 거부하는지는 5조와 7조에 있다」고 적는다. 같은 틀을 쓰는 이용약관 · 도움말은 값을 주지 않아 그대로다.
- 설정 화면의 「이용 통계 보내기」 주석을 「처리방침 5조에 거부 방법으로 적혀 있다」로 고친다. 문구를 바꾸면 5조도 같이 고친다.

### 시험

`app/(static)/legal-pages.test.tsx`가 처리방침에 「이전받는 자는 PostHog Inc.」가 보이는지, 본문 어디에도 채우지 않은 자리표시 `【`가 없는지 확인한다.

## 무엇을 포기했나

| 대안 | 왜 안 골랐나 |
|---|---|
| 10조대로 미리 알리고, 30일 뒤에 시행한다 | 10조를 검토한 뒤 사용자가 그날 바로 시행하기로 했다. 대신 처리방침 맨 위에 변경 안내를 둔다 |
| 키를 먼저 넣고 처리방침은 나중에 고친다 | 그 사이에 처리방침에 없는 사업자로 보내게 된다 |
| APP-1034 때 처리방침 문안부터 넣는다 | 7조의 PostHog 연락처 · 보관 기간이 비어 운영 `/privacy`에 자리표시가 보인다. 수집하지 않는 도구를 먼저 적지 않는다 |
| autocapture · 히트맵 · 세션 녹화를 켠다 | 처리방침이 회의 내용을 분석 도구로 보내지 않는다고 약속한다 |
| `/ingest` 프록시를 같이 둔다 | 광고 차단기 때문에 덜 잡힌다는 근거가 생기면 따로 한다 |

## 범위 밖

- 서버 이벤트, 그리고 처리방침 5조의 「서버에서 처리된 기록은 이 설정과 별개로 보낸다」 한 줄. [APP-1071](../APP-1071/spec.md)이 맡는다.
- APP-1034에서 남은 이벤트. 할 일 완료는 APP-1072가 더했다. 데스크톱 앱 연결은 웹 이벤트가 없다.
- 유지(retention) 대시보드. PostHog가 만든 기본 insight만 있다.
- 7조의 다른 국외 사업자(Soniox · pyannote.ai · OpenAI · Vercel · Google) 안내. 7조 끝 문단은 그 사업자들의 소재 국가 · 보유 기간 · 거부 방법을 「현재 확인 중」이라고 적은 채로 남아 있다. 자리표시 `【`가 아니라 시험에 걸리지 않는다.

## 어떻게 실패하나

| 상황 | 영향 | 감지 · 복구 |
|---|---|---|
| PostHog 프로젝트의 리전 · 요금제 · IP 설정이 바뀐다 | 처리방침 7조가 사실과 달라진다 | 코드로 감지하지 못한다. 키 위 주석이 유일한 경고다. 7조와 시행일을 고친 커밋을 낸다 |
| 무료 요금제 상한(월 100만 이벤트)에 닿는다 | 상한을 넘었을 때 PostHog가 어떻게 처리하는지는 미확인이다 | PostHog 사용량 화면으로 본다 |
| 키를 거둬야 한다 | `POSTHOG_PROJECT_KEY`를 비우면 PostHog만 꺼지고 GA · Vercel은 그대로다 | 이미 보낸 이벤트는 PostHog에 1년 남는다. 지우려면 PostHog에 삭제를 요청한다 |
| 퍼널 1단계 `login_completed`가 로그인할 때마다 난다 | 지금 퍼널은 「가입한 사람」이 아니라 「그 기간에 로그인한 사람」에서 출발한다 | 아래 열린 질문대로 1단계를 바꾼다 |

처리방침은 이미 시행됐다. 되돌려도 시행 사실과 그동안 보낸 이벤트는 남는다.

## 열린 질문

- [ ] 퍼널 1단계를 서버 이벤트 `user_signed_up`(APP-1071)으로 바꾼다. 그 이벤트가 운영 PostHog에 들어온 것을 「Activity」에서 `$lib = heymoa-server`로 확인한 뒤에 바꾸고, 기간은 서버 배포일 이후로 둔다. 배포 전에 가입한 사람에게는 이 이벤트가 없다.
- [ ] lab 배포가 `VERCEL_ENV=production` 조건에 걸리는지 미확인이다. 걸리면 lab 방문이 운영 지표에 섞인다.
- [ ] 7조 끝 「현재 확인 중」 문단을 언제 채울지. 이 이슈의 범위 밖이고 담당 이슈는 미확인이다.

## 다 됐다고 판단하는 기준

- [ ] 운영 `/privacy` 맨 위에 변경 안내가 있고, 시행일이 2026년 10월 12일로 보인다.
- [ ] 5 · 7조에 PostHog로 보내는 항목, 거부 방법, PostHog Inc. · privacy@posthog.com · 미국 · 1년이 적혀 있고, 본문에 `【`가 없다.
- [ ] PostHog 프로젝트 설정에서 「Discard client IP data」가 켜져 있다.
- [ ] 운영 이벤트가 PostHog 「Activity」에 들어오고, 로그인 뒤 사람이 userId(TSID)로 묶이며, 주소 속성에 쿼리가 없다.
- [ ] 저장된 퍼널 「가입 → 첫 녹음 → 첫 요약」이 단계별 숫자를 보인다.

## 구현 기록

- `ad42643`으로 dev · main에 들어갔다. 게이트 5종을 통과했고 codex 리뷰에서 지적이 없었다(리뷰 횟수는 코멘트에 없다).
- 운영 확인(이슈 코멘트, APP-1069)
  - `/privacy`에 개정 안내와 시행일이 나온다.
  - PostHog 「Activity」에 `$pageview` · `$pageleave` · `login_started` · `login_completed` · `$identify` · `onboarding_*` · `recording_started` · `summary_confirmed`가 들어왔다.
  - 로그인 뒤 사람이 userId로 묶이고, 주소에는 쿼리가 실리지 않았다(`/auth/callback`).
- 퍼널 insight 「가입 → 첫 녹음 → 첫 요약」(`login_completed` → `recording_started` → `summary_confirmed`)을 PostHog에 저장했고, 시험 계정 2명으로 단계별 숫자가 나오는 것을 확인했다.
- 이슈 본문과 달라진 것: 이슈는 시행일을 정하는 일만 적었다. 10조의 「미리 알린다」 · 「불리한 변경은 30일 전」을 검토한 뒤 사용자가 즉시 시행을 골랐고, 그래서 `notice`를 더했다.
- 뒤에 달라진 것: APP-1071 `2959477`이 처리방침 5조에 서버 처리 기록 한 줄을 더하고 같은 시험에 그 문장을 확인하는 줄을 더했다. 시행일과 변경 안내 문구는 그대로다.

---

## Linear 원문 보존 (2026-10-16)

갱신: 2026-10-16

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1068/posthog-키가-비어-있어-제품-분석-이벤트가-하나도-수집되지-않는다)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Done`, 우선순위 `Medium`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

```markdown
## 현상

<issue id="e8955ce0-7bdf-4b95-b581-28abbef75f3f" href="https://linear.app/minswon/issue/APP-1034/제품-분석posthog이-없어-가입에서-첫-요약까지-이탈-지점을-모른다">APP-1034</issue>에서 넣은 것들은 운영(dev·main `f621d89`)에 들어가 있습니다.

* 이벤트 이름 표
* 「이용 통계 보내기」 거부 토글
* 주소 쿼리 제거

그런데 `components/analytics/site-analytics.tsx`의 `POSTHOG_PROJECT_KEY`가 빈 문자열이라 PostHog를 초기화하지 않습니다. 그래서 아래 둘을 볼 곳이 없습니다.

* 가입 → 첫 녹음 → 첫 요약 깔때기
* 유입 경로별 실제 가입 수(<issue id="6163ed6c-2785-45a8-a3ab-7b31dcdb4f83" href="https://linear.app/minswon/issue/APP-1037/유입-분석-도구ga-등를-쓸지-정해지지-않아-사용자-유입을-모른다">APP-1037</issue>: 가입 완료는 PostHog로만 보냄)

## 하는 일

1. (사람) PostHog Cloud **US** 프로젝트를 팀 계정으로 만들고, 프로젝트 설정에서 「Discard client IP data」를 켭니다. 코드가 US 주소로 보내게 되어 있습니다.
2. (사람) 요금제의 이벤트 보관 기간과 처리방침 시행일을 정합니다.
3. 개인정보 처리방침 5·7절에 PostHog를 적습니다.
   * 수집 항목
   * 국외 이전(미국)
   * 거부 방법(내 계정 설정 「이용 통계 보내기」)
   * PostHog 연락처
   * 보관 기간
   * 시행일
4. 키와 처리방침 문안을 **한 커밋**으로 넣습니다. 키만 먼저 넣으면 처리방침에 적지 않은 사업자로 보내게 됩니다.
5. 운영에서 확인합니다.
   * 새 계정으로 가입부터 첫 요약 확인까지 이벤트가 PostHog에 들어오는지
   * 속성에 사용자가 쓴 글(제목·전사·이메일)이 없는지

## 같이 볼 것 (<issue id="e8955ce0-7bdf-4b95-b581-28abbef75f3f" href="https://linear.app/minswon/issue/APP-1034/제품-분석posthog이-없어-가입에서-첫-요약까지-이탈-지점을-모른다">APP-1034</issue>에서 남은 것)

* `할 일 완료`·`데스크톱 앱 연결` 이벤트
* 퍼널·유지 대시보드
* lab 배포가 `VERCEL_ENV=production` 조건에 걸리는지

## 하지 않는 것

* autocapture·세션 녹화·히트맵 켜기. 처리방침이 「회의 내용은 분석 도구로 보내지 않는다」고 약속합니다.
* `/ingest` 프록시. 광고 차단으로 덜 잡힌다는 근거가 생기면 따로 합니다.

## 완료 기준

* 운영에서 새 계정의 가입 → 첫 요약 확인이 PostHog 퍼널로 보인다.
* 처리방침에 PostHog가 적혀 있고 빈 자리(【】)가 없다.
```

## 댓글 원문

### 댓글 86a9b4cb-fe73-4fc2-9ea3-4e9379dbec45

```json
{
  "id": "86a9b4cb-fe73-4fc2-9ea3-4e9379dbec45",
  "attachments": [],
  "createdAt": "2026-10-12T05:27:28.042Z",
  "updatedAt": "2026-10-12T05:38:41.566Z",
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
머지: [ad42643](https://github.com/team-minswon/heymoa-web/commit/ad42643)(dev·main)

**된 것**
- PostHog 키를 `site-analytics.tsx`에 넣었습니다. 프로젝트는 Cloud US, 무료 요금제(보관 1년)이고 「Discard client IP data」를 켰습니다. 온보딩에서 autocapture·heatmaps·web vitals·Session Replay도 모두 껐습니다.
- 개인정보 처리방침을 고쳤습니다(시행일 2026-10-12).
  - 5조: PostHog로 보내는 항목과 「이용 통계 보내기」 거부 방법
  - 7조: 국외 이전(PostHog Inc., privacy@posthog.com, 미국, 1년)
  - 맨 위에 「변경 안내」를 둡니다. 문서 틀(`legal-document.tsx`)에 `notice`를 더했습니다.
- 처리방침에 빈 자리(【】)가 남지 않는지 vitest가 지킵니다. 게이트 5종을 통과했고 codex 리뷰에서 지적이 없었습니다.
- 운영 확인(10/12)
  - `/privacy`에 개정 안내와 시행일이 나옵니다.
  - PostHog Activity에 `$pageview`·`$pageleave`·`login_started`·`login_completed`·`$identify`·`onboarding_*`·`recording_started`·`summary_confirmed`가 들어왔습니다.
  - 로그인 뒤 사람은 userId(TSID)로 묶입니다.
  - 주소에는 쿼리가 실리지 않습니다(`/auth/callback`).
- 퍼널 insight 「가입 → 첫 녹음 → 첫 요약」(`login_completed` → `recording_started` → `summary_confirmed`)을 PostHog에 저장했습니다(10/12). 시험 계정 2명으로 단계별 숫자가 나오는 것까지 확인했습니다.

**안 된 것**
- `할 일 완료`·`데스크톱 앱 연결` 이벤트는 하지 않았습니다.
- 유지(retention)는 PostHog가 만든 기본 insight만 있고, 따로 맞춘 대시보드는 없습니다.
- lab 배포가 `VERCEL_ENV=production` 조건에 걸리는지 아직 확인하지 않았습니다. 걸리면 lab 방문이 운영 지표에 섞입니다.

**설계와 달라진 것**
- 이슈에는 시행일을 정하는 일만 적었는데, 처리방침 10절의 「미리 알린다」·「불리한 변경은 30일 전」 약속을 검토한 뒤 사람이 「오늘 바로 시행」을 골랐습니다. 대신 처리방침 맨 위에 개정 안내를 둡니다.
```

### 댓글 19d8caff-4b6a-4d48-b467-1f8bc4c48f21

```json
{
  "id": "19d8caff-4b6a-4d48-b467-1f8bc4c48f21",
  "attachments": [],
  "createdAt": "2026-10-12T05:18:07.411Z",
  "updatedAt": "2026-10-12T05:18:07.354Z",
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
착수합니다. PostHog Cloud US 프로젝트(무료 요금제, 보관 1년)가 만들어졌습니다.

1. `site-analytics.tsx`에 프로젝트 키를 넣습니다.
2. 같은 커밋에서 개인정보 처리방침 5·7절에 PostHog를 적습니다.
   - 7절의 이전받는 자는 PostHog Inc.(privacy@posthog.com)이고, 보관 기간은 1년입니다.
   - 시행일은 2026-10-12입니다.
   - 처리방침 맨 위에 개정 안내를 둡니다.
3. 처리방침에 빈 자리(【】)가 남지 않게 테스트로 막고, 게이트 5종과 codex 리뷰를 거쳐 dev·main에 올립니다.
4. 운영에서 첫 이벤트가 PostHog에 들어오는지 확인합니다.
```

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1068",
  "uuid": "957f5bc8-9dbc-4a49-9344-5780e060285f",
  "title": "PostHog 키가 비어 있어 제품 분석 이벤트가 하나도 수집되지 않는다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1068/posthog-키가-비어-있어-제품-분석-이벤트가-하나도-수집되지-않는다",
  "gitBranchName": "feature/app-1068-posthog-키가-비어-있어-제품-분석-이벤트가-하나도",
  "createdAt": "2026-10-12T05:07:58.186Z",
  "updatedAt": "2026-10-12T05:52:59.174Z",
  "archivedAt": null,
  "completedAt": "2026-10-12T05:27:29.239Z",
  "startedAt": "2026-10-12T05:18:06.030Z",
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
      "startedAt": "2026-10-12T05:07:58.186Z",
      "endedAt": "2026-10-12T05:18:06.045Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-12T05:18:06.045Z",
      "endedAt": "2026-10-12T05:27:29.256Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-12T05:27:29.256Z",
      "endedAt": null
    }
  ],
  "createdBy": "한지원",
  "createdById": "9fc83db1-4485-4e07-8473-a56682c5e20e",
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
        "id": "APP-1069",
        "title": "온보딩·도움말·데스크톱 가이드를 사람이 직접 따라가 확인하지 않았다"
      },
      {
        "id": "APP-1034",
        "title": "제품 분석(PostHog)이 없어 가입에서 첫 요약까지 이탈 지점을 모른다"
      },
      {
        "id": "APP-1037",
        "title": "유입 분석 도구(GA 등)를 쓸지 정해지지 않아 사용자 유입을 모른다"
      },
      {
        "id": "APP-1071",
        "title": "서버만 아는 사건(분석 완료·화자 분리·녹음 끊김·가입)이 PostHog에 없다"
      },
      {
        "id": "APP-1070",
        "title": "분석 이벤트·UTM·검색용 공개 페이지가 팀 문서에 정리돼 있지 않다"
      }
    ],
    "duplicateOf": null
  }
}
```
