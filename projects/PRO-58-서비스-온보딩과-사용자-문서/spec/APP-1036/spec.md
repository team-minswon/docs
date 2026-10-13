# 공개 페이지를 sitemap에 올리고 로그인 뒤 화면을 페이지 noindex로 막는다

- 이슈: [APP-1036](https://linear.app/minswon/issue/APP-1036) — 관련 [APP-642](https://linear.app/minswon/issue/APP-642)(비운영 배포 noindex 원칙) · [APP-1024](https://linear.app/minswon/issue/APP-1024)(`/help`) · [APP-1026](https://linear.app/minswon/issue/APP-1026)(`/help/desktop`)
- 프로젝트: [PRO-58 서비스 온보딩과 사용자 문서](../../prd.md) — 검색에 연 페이지 · 막은 페이지 · Search Console 상태는 [분석 이벤트 · UTM · 검색 노출](../../docs/analytics-and-search.md) 2절
- 영향받는 서비스: heymoa-web. 코드 밖 운영 작업: Google Search Console, Cloudflare DNS, Google Analytics 4
- 계약 변경: 없음
- 읽은 코드: heymoa-web `493f9bd` · `origin/dev @ 3934e2f`

## 무엇이 문제인가

- **sitemap이 공개 페이지를 다 싣지 않았다.** `app/sitemap.ts`에는 랜딩 · `/terms` · `/privacy` 세 개뿐이었다. 데스크톱 다운로드 `/download`(APP-895)와 도움말 `/help`(APP-1024)는 서버가 그린 공개 페이지인데 목록에 없었다.
- **로그인 뒤 화면이 운영에서 색인 허용으로 나갔다.** `/w/**`(워크스페이스 · 회의 · 노트), `/oauth/**`(외부 AI 앱 인가), `/invite`(초대)는 따로 지시가 없어 루트 레이아웃의 `robotsDirective`(운영에서 `index, follow`)를 그대로 받았다. 로그인하지 않으면 내용은 안 보이지만 주소는 검색에 잡힐 수 있고, `/invite`와 `/oauth/**`는 주소에 토큰 · 인가 값이 실린다.
- 이 경로들이 색인되지 않는지 확인하는 테스트가 없었다.
- **색인 상태를 보지 않았다.** Search Console 도메인 속성 `heymoa.app`의 소유 확인(Cloudflare DNS TXT)은 이미 돼 있었다. 누가 언제 등록했는지는 미확인이다. sitemap을 제출하지 않았고 GA4와도 연결하지 않았다.

## 이렇게 만든다

### 공개 페이지 목록

- `app/sitemap.ts`가 공개 페이지를 `siteConfig.url` 기준 주소로 싣는다. 이 이슈에서 `/download` · `/help`를 더했고, `/help/desktop`은 APP-1026이 더했다. 지금 목록은 분석 문서 2절에 있다.
- 단위 테스트 「공개 페이지를 운영 주소로 싣는다」(`app/robots.test.ts`)가 목록과 순서를 지킨다.
- `/download` · `/help` · `/help/desktop` · `/terms` · `/privacy`는 `force-static`이라 서버가 미리 그린 HTML로 나간다. 각 페이지의 title · description · canonical은 그 페이지를 만든 이슈가 이미 두어서 이 이슈는 손대지 않았다. 랜딩에는 `force-static`이 없다. 다만 cookies · headers 같은 요청 시점 값을 읽지 않는다.

### 로그인 뒤 화면은 페이지 noindex

- `lib/site.ts`에 `noindexDirective`(`index: false, follow: false`, googleBot도 같음)를 두었다. 그 위에 `privateRouteMetadata`를 만들었다. 비운영 배포의 `robotsDirective`도 같은 `noindexDirective`를 쓴다.
- 세 자리가 `metadata`로 `privateRouteMetadata`를 내보낸다: `app/w/[workspaceId]/layout.tsx`, `app/oauth/layout.tsx`, `app/invite/page.tsx`. 하위 세그먼트의 `robots`가 루트 레이아웃 값을 덮으므로 그 아래 모든 화면이 `noindex, nofollow`가 된다.
- **크롤링은 막지 않는다.** `app/robots.ts`는 `Allow: /`이고, 이 세 경로를 `Disallow`에 넣지 않는다. 크롤러가 페이지를 가져와야 noindex를 읽기 때문이다. APP-642가 비운영 배포에 세운 원칙과 같다. 코드 주석에도 이 이유를 적었다.
- `Disallow`는 예전 그대로 `/auth/callback` · `/settings` 둘만 남았다.

### 운영이 아닌 배포

APP-642(`e05ff05`)의 동작을 그대로 쓴다. `NEXT_PUBLIC_SITE_URL`이 `https://heymoa.app`이 아니면(lab 등) 모든 페이지가 `noindex`다. sitemap · robots.txt도 그 배포 자신의 주소를 가리킨다. 끝 슬래시는 떼고 비교한다. 비교가 어긋나면 운영 전체가 noindex로 빠지기 때문이다. `app/robots.test.ts`의 「색인 지시」 네 건이 이 동작을 지킨다.

### 검사

`e2e/noindex.spec.ts`가 브라우저 이동 없이 요청으로 서버 HTML을 받는다. 그 HTML에서 `<meta name="robots">` 값을 읽는다.

- 막을 경로: `/w/<id>`, `/w/<id>/tasks`, `/invite?token=…`, `/oauth/consent`. 값에 `noindex`가 있어야 한다.
- 열 경로: `/`, `/help`, `/help/desktop`, `/download`. 값이 정확히 `index, follow`여야 한다. 실수로 루트에 noindex를 걸면 운영 전체가 빠지므로 이 방향도 같이 본다.

### Search Console (사람 작업, 코드 밖)

도메인 속성 `heymoa.app`에 `https://heymoa.app/sitemap.xml`을 제출했다. Search Console을 GA4 속성과도 연결했다. 소유 확인은 기존 DNS TXT를 그대로 쓴다. 지금 상태와 보는 방법은 분석 문서 2절에 있다.

## 무엇을 포기했나

| 대안 | 왜 안 골랐나 |
|---|---|
| robots.txt `Disallow`로 `/w/` · `/oauth/` · `/invite`를 막는다 (이슈 초안이 이렇게 적었고, 커밋 전 첫 구현도 이 줄을 넣었다) | `Disallow`는 크롤링만 막는다. 크롤러가 noindex를 못 읽으니 이미 알려진 주소가 색인에 남는다. 당시 운영의 `/w/**`는 `index, follow`였으므로 `Disallow`만 얹으면 내용 없는 주소가 색인에 남을 수 있었다 |
| `Disallow`와 noindex를 같이 건다 | 위와 같은 이유로 noindex가 읽히지 않는다 |
| e2e에서 `page.goto`로 이동해 메타를 읽는다 | dev 서버가 처음 보는 라우트를 컴파일하면서 이동이 `ERR_ABORTED`로 끊긴 적이 있다. 크롤러가 읽는 것도 서버 HTML이라 요청으로 받아도 같은 것을 본다 |
| JSON-LD `SoftwareApplication`을 지금 넣는다 | 가격 정보가 없어 리치 결과 대상이 아니다 |
| `hreflang`을 둔다 | 페이지가 한국어 하나뿐이다. `<html lang="ko">`는 이미 있다 |

## 범위 밖

- 기능별 소개 정적 페이지. 이슈 초안의 「기능별 설명」이다. PRD가 JSON-LD · `hreflang`과 함께 검색 노출의 다음 단계로 남겼다. 아직 이슈가 없다.
- 로그인 뒤 화면을 서버에서 렌더링하는 것. noindex로 막으므로 필요하지 않다.
- 광고 · SEM.

## 어떻게 실패하나

- **새 비공개 경로가 noindex를 받지 못한다.** `/w/[workspaceId]` · `/oauth` · `/invite` 밖에 로그인 뒤 경로를 새로 만들면 루트의 `index, follow`를 받는다. e2e는 정해 둔 경로만 보므로 이것을 잡지 못한다. 코드 리뷰에서 걸러야 한다.
- **공개 페이지를 sitemap에 빼먹는다.** 단위 테스트는 적힌 목록만 지킨다. 새 페이지가 빠진 것은 잡지 못한다. 페이지가 사라지지는 않고 Google이 늦게 찾을 뿐이다.
- **이미 색인된 비공개 주소.** noindex는 Google이 그 주소를 다시 가져가야 반영된다. 이전에 `/w/**` 주소가 색인된 적이 있는지는 미확인이다. 남은 것이 있으면 Search Console 「URL 검사」로 다시 읽게 한다.
- **운영 `NEXT_PUBLIC_SITE_URL`을 틀리게 준다.** 운영 전체가 noindex가 된다. 끝 슬래시는 단위 테스트가 지킨다. 다른 철자는 지키지 못한다.
- 되돌리기: 코드만 바뀌고 데이터는 없다. 커밋을 되돌리면 된다.

## 열린 질문

- [ ] Search Console이 sitemap을 읽었고 공개 페이지가 색인됐는가. 제출 직후 상태는 「가져올 수 없음」이었고 이후는 미확인이다. 「Sitemaps」와 「색인 생성 → 페이지」로 확인한다.
- [ ] `/auth/callback` · `/settings`를 noindex로 옮길지. 지금은 `Disallow`만 있고 페이지에 noindex 메타가 없다. 운영 `/settings/integrations`도 `index, follow`로 나간다. 같은 원칙이면 이 둘도 크롤링을 열고 noindex를 거는 편이 맞다. 아직 정하지 않았다.
- [ ] 소유 확인 TXT 레코드를 누가 관리하는가. 미확인이다. 이 레코드를 지우면 Search Console 접근을 잃는다.

## 다 됐다고 판단하는 기준

- [x] 운영 `https://heymoa.app/sitemap.xml`에 공개 페이지 여섯 개가 있다.
- [x] 운영 `/w/<id>` · `/invite`의 서버 HTML이 `noindex, nofollow`이고 `/help`는 `index, follow`다. robots.txt는 `Allow: /`이며 `Disallow`는 `/auth/callback` · `/settings`뿐이다.
- [x] `e2e/noindex.spec.ts`와 `app/robots.test.ts`가 통과한다.
- [x] Search Console에 sitemap을 제출했고 GA4와 연결했다.
- [ ] Search Console에서 공개 페이지가 색인된 것을 확인했다. 이슈 완료 기준의 마지막 항목이다.

## 구현 기록

- 커밋: heymoa-web `493f9bd`. PRO-58 프로젝트 브랜치 `pro-58/서비스-온보딩과-사용자-문서`에 쌓았고, 통합 머지 `f621d89`로 dev · main에 들어갔다.
- 검증: 게이트 다섯 가지(단위 · lint · 타입 · 빌드 · e2e)를 통과했다. 새 noindex e2e 두 건도 포함이다. codex 리뷰는 1회였고 지적이 없었다.
- 이슈 본문과 달라진 것: 초안의 「`/w/**` disallow」는 하지 않았다. 초안의 기능별 소개 페이지 · JSON-LD · `hreflang`도 하지 않았다. 페이지별 metadata는 이미 있어 손대지 않았다.
- 구현 중 되돌린 것: 커밋 전 미리보기 단계에서 robots.txt에 세 경로의 `Disallow`를 넣었다. 레포 원칙(APP-642)과 어긋나는 것을 찾아 빼고, 페이지 noindex로 바꿨다.
- 후속: APP-1026(`986cbaa`)이 sitemap과 e2e 공개 목록에 `/help/desktop`을 더했다. sitemap 제출과 GA4 연결은 머지 뒤 사람이 했다.
- 운영 확인: `origin/dev @ 3934e2f` 시점에 운영 sitemap.xml · robots.txt · 메타 태그를 직접 받아 위 기준과 맞는 것을 봤다.
