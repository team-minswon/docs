# 아키텍처 변경 제안 — 웹 국제화

- 갱신: 2026-11-09
- 관련 정본: `architecture/`(web 라우팅 구조는 정본 문서가 없음), `heymoa-web/node_modules/next/dist/docs/01-app/02-guides/internationalization.md`
- 영향받는 서비스: `heymoa-web`(마케팅 면, 제품 면, `proxy.ts`, `next.config.ts`), `heymoa-web/apps/desktop`, `heymoa-server`(언어 설정, 인증 완료 화면, API 오류 문구)
- 근거 확인일: 2026-10-21, `heymoa-web`·`heymoa-server` `dev`, Next 16.3.8

이 문서는 PRD가 프로젝트 문서로 미룬 설계 결정을 확정합니다. 언어 설정 API와 데스크톱 언어 전달의 모양은 [`contract.md`](contract.md), 영어 마케팅 면 공개 순서는 [`rollout.md`](rollout.md)에 있습니다.

## 현재 책임

```mermaid
flowchart LR
    REQ["브라우저 요청"] --> PROXY["proxy.ts<br/>토큰 갱신만<br/>(투기적 요청은 matcher.missing으로 제외)"]
    PROXY --> ROOT["app/layout.tsx<br/>루트 하나 · html lang=ko 고정"]
    ROOT --> MKT["(main) · (static)<br/>랜딩 · 다운로드 · 가이드 · 약관"]
    ROOT --> PRD["w/** · settings/** · invite · oauth/**"]
    API["heymoa-server"] -->|"error.message (한국어)"| PRD
    DESK["apps/desktop main"] -->|"한국어 고정 트레이·대화상자·온보딩"| USER["사용자"]
```

- 루트 레이아웃 하나가 모든 면을 감싸고 `lang="ko"`를 고정합니다.
- 문구는 컴포넌트 안의 한국어 문자열입니다. 제품 면에만 한글이 든 줄이 약 2,000줄, 195개 파일입니다(주석 제외 grep 근사).
- `proxy.ts`는 액세스 토큰이 만료됐을 때 SSR 전에 갱신합니다. matcher의 `missing`이 prefetch·prerender 같은 투기적 요청에서 proxy 전체를 건너뜁니다.

## 바뀐 책임

```mermaid
flowchart LR
    REQ["브라우저 요청"] --> REDIR["next.config redirects<br/>/ko/** → /**"]
    REDIR --> PROXY["proxy.ts<br/>토큰 갱신만 (변경 없음)"]
    PROXY --> RW["next.config rewrites (afterFiles)<br/>마케팅 경로 → /ko/**"]
    RW --> LANG["app/[lang]/layout.tsx<br/>마케팅 루트 · lang=ko|en"]
    RW --> PROD["제품 루트 레이아웃<br/>w/** · settings/** · invite · oauth/** · auth/**"]
    LANG -->|"lang 이 ko·en 이 아님"| G404["global-not-found<br/>쿠키 언어"]
    LANG -->|"/en/없는-주소"| L404["app/[lang]/not-found<br/>(catch-all 이 notFound 호출)"]
    PROD -->|"언어 = 계정 설정 → 쿠키 → ko"| T["next-intl getRequestConfig"]
    LANG -->|"언어 = root param lang"| T
    PROD -->|"Accept-Language: 선택 언어"| API["heymoa-server<br/>언어별 error.message"]
    PROD -->|"reportLanguage(lang)"| DESK["apps/desktop main<br/>preferences.json"]
```

### 1. 라우팅 — 한국어 무접두, 영어 `/en`

- 마케팅 면(랜딩, 다운로드, 사용 가이드와 검색 색인, 약관, 개인정보처리방침)을 `app/[lang]/` 아래로 옮깁니다. `app/[lang]/layout.tsx`가 마케팅 루트 레이아웃이고 `<html lang>`을 root param에서 정합니다.
- 제품 면(`w/**`, `settings/**`, `invite`, `oauth/**`, `auth/callback`, 목 화면)은 별도 루트 레이아웃 아래에 둡니다. 주소는 지금 그대로이고 언어 접두사가 없습니다.
- 두 루트 사이 이동은 전체 페이지 로드가 됩니다(Next `layout.md`의 다중 루트 레이아웃 설명). 랜딩→대시보드, 로그아웃→랜딩이 여기에 해당하며, 지금도 로그아웃은 `window.location.replace`로 전체 로드합니다.
- 제품 면 안의 사이트 페이지 링크(사용 가이드·도움말·개인정보, `SitePageLink`·`openSitePage`)는 브라우저에서 새 탭으로 엽니다. 새 데스크톱 앱은 선택 bridge `openSitePage`로 같은 사이트의 허용된 공개 경로만 외부 브라우저로 열어 녹음을 유지합니다. 임의 팝업·제품 경로의 외부 열기를 허용하지 않습니다.
- 구버전 데스크톱에는 bridge가 없으므로 기존 같은 창 이동을 유지합니다. 녹음 중에는 이동 전에 `beforeunload` 거부를 확인하고, 거부되면 「녹음을 마친 뒤 다시 눌러 달라」는 토스트에 주소를 보여 줍니다. 설치된 구버전에서도 기존 녹음 보호가 동작합니다.
- 한국어 주소는 `next.config.ts`의 `afterFiles` rewrite로 `/ko/...`에 내부 연결합니다. `beforeFiles`는 `public/` 파일보다 먼저 돌아 `/help/**` 이미지·영상까지 페이지로 넘겼으므로 쓰지 않습니다(APP-1279 회귀 수정). `afterFiles`는 public 파일 다음, 동적 라우트 앞에서 돕니다. 대상은 **마케팅 경로 목록 하나**에서 만듭니다. 이 목록은 랜딩 크롬을 고르는 `lib/routes/app-route.ts`의 `isLandingChromeRoute`와 sitemap도 함께 씁니다. 지금 같은 목록이 이 함수와 `app/sitemap.ts`에 따로 있어 갈라질 수 있습니다.
- `/ko`와 `/ko/...`로 직접 들어오면 `next.config.ts` redirect로 접두사 없는 주소로 영구 이동합니다. 같은 문서가 두 주소를 갖지 않게 합니다. 공유 이미지(`.../opengraph-image`)는 이 이동에서 뺍니다. 파일 규칙(`opengraph-image.tsx`)이 내는 한국어 페이지의 `og:image`는 rewrite 뒤 주소(`/ko/...`)라, 옮기면 크롤러가 이미지마다 이동을 한 번 더 탑니다.
- 공유 이미지 주소는 언어판마다 alt를 다르게 달면서 바뀌었습니다. 다운로드 페이지는 metadata의 `openGraph.images`에 주소를 직접 적어 `/download/opengraph-image`·`/en/download/opengraph-image`를 냅니다(`app/[lang]/download/page.tsx`). 가이드 공유 카드는 `generateImageMetadata`로 이미지 id `card`를 붙이므로(`lib/help/og.tsx`) 주소 끝에 `/card`가 붙고, 분리 전에 공유된 가이드 `og:image` 주소는 더 이상 맞지 않습니다.
- 첫 세그먼트가 `ko`·`en`이 아니고 제품 경로도 아니면 전역 404가 됩니다. 루트 레이아웃에서 `notFound()`를 부르면 그 위에 경계가 없어 Next 기본 404가 뜨므로(16.3.8 실측), 마케팅 루트 레이아웃은 `generateStaticParams`로 `ko`·`en`만 내고 `dynamicParams = false`로 나머지를 라우팅 단계의 404로 돌립니다. 그 404를 `app/global-not-found.tsx`가 그립니다. 다만 랜딩(`/[lang]`)은 SSR 사용자 조회로 요청 때 그리는 페이지가 되어 `dynamicParams = false`가 걸리지 않으므로, `app/[lang]/page.tsx`가 `lang`이 언어가 아니면 `notFound()`를 직접 부릅니다(운영 빌드에서 `/nope`이 500이던 회귀). 이 경로의 404 HTML은 Next 오류 셸이라 서버 응답에 본문이 없고 클라이언트가 그립니다. 상태 코드는 404입니다.
- `/en/w/...`처럼 영어 접두사 아래 제품 경로는 존재하지 않는 주소로 보고 영어 404를 냅니다. 제품 면에는 접두사가 없다는 PRD 결정을 따릅니다.
- `Accept-Language`로 이동시키는 곳은 랜딩 홈(`/`) 하나입니다(APP-1285). `heymoa-lang` 쿠키가 없고 브라우저 언어 판정이 en이면 `/en`으로 임시 이동(307)합니다. 홈은 정적 페이지라 `next.config.ts`의 redirect가 `has`(헤더)·`missing`(쿠키) 조건으로 맡고, 조건은 `lib/i18n/marketing-routes.ts`가 판정 함수와 같은 규칙으로 만듭니다. 다른 마케팅 주소는 이동시키지 않아, 공유·검색으로 받은 주소는 누구에게나 같은 문서입니다. 검색 로봇은 대개 헤더를 보내지 않아 한국어 홈을 받습니다.
- 기존 redirect(`/help/desktop` → `/help/start/desktop`)는 그대로 두고, 영어판에 같은 대응(`/en/help/desktop` → `/en/help/start/desktop`)을 더합니다.

### 2. `proxy.ts`와 언어 처리를 합치지 않습니다

언어 경로 해석을 `proxy.ts`가 아니라 `next.config.ts`의 redirects·rewrites에 둡니다. `proxy.ts`와 matcher는 **바꾸지 않습니다**.

| 요구 | 이 구조에서 지켜지는 이유 |
|---|---|
| 언어 rewrite는 prefetch를 포함한 모든 요청에 같게 적용 | config rewrite는 proxy matcher와 무관하게 라우팅 단계에서 적용되고, 클라이언트 라우터에도 적용됩니다(`rewrites.md`). prefetch와 실제 이동이 같은 경로로 해석됩니다 |
| 토큰 갱신과 쿠키 변경만 투기적 요청에서 제외 | 지금의 matcher `missing`이 그대로 이 일을 합니다. `next-router-prefetch` 같은 내부 헤더는 RSC 요청에서 `request.headers`에서 지워지므로(`proxy.md` "RSC requests and rewrites") 함수 안에서 헤더를 보고 가르는 방식은 쓰지 않습니다 |
| 갱신한 쿠키를 SSR과 브라우저에 전달 | proxy가 새 응답을 만들지 않으므로 `NextResponse.next({ request })`와 원본 `Set-Cookie` 전달이 지금 그대로입니다 |
| 실행 순서 | Next 실행 순서는 config redirects → proxy → `beforeFiles` rewrites → 파일 시스템(public 포함) → `afterFiles` rewrites → 동적 라우트입니다(`proxy.md` "Execution order"). 마케팅 rewrite는 `afterFiles`라 public 파일을 가로채지 않습니다. proxy는 rewrite 전 주소(`/help/...`)를 보고, matcher도 그 주소로 판정합니다 |

`proxy.test.ts`는 수정 없이 통과해야 합니다. 정상·만료·일시 실패·폐기 토큰·mock 다섯 경우를 일반 요청과 prefetch 요청으로 각각 여는 e2e를 I01에서 한 번 추가합니다.

### 3. 문구 라이브러리 — `next-intl` 채택, 라우팅 기능은 쓰지 않음

`next-intl`(2026-10-21 기준 4.14.9)을 메시지와 형식(날짜·숫자) 처리에만 씁니다.

| 확인한 것 | 결과 |
|---|---|
| Next 16 지원 | peerDependencies가 `next ^16.0.0`을 포함합니다(`npm view next-intl peerDependencies`) |
| `proxy.ts` | 공식 문서가 `proxy.ts`에서 `createMiddleware`를 쓰는 설정을 안내합니다. **이 프로젝트는 쓰지 않습니다.** 인증 proxy와 합치면 위 2절의 위험이 생기기 때문입니다 |
| root params | 공식 문서가 `getRequestConfig`에서 `next/root-params`로 locale을 읽는 방식을 안내합니다. 마케팅 루트는 `lang()`, 제품 루트는 `lang()`이 `undefined`이므로 계정·쿠키로 정합니다 |
| 라우팅 없이 사용 | 쿠키로 locale을 정하는 설정을 공식 문서가 안내합니다. 제품 면이 이 경우입니다 |

- 공식 가이드의 dictionary 방식을 택하지 않은 이유: 그 예시는 서버 컴포넌트 전용이고, 제품 면 문구 대부분은 클라이언트 컴포넌트에 있습니다. 클라이언트 전달, 영어 복수형, 문장 속 링크·강조, 키 타입 검사를 직접 만들어야 합니다.
- `next/root-params`는 클라이언트 컴포넌트·Server Action·Route Handler에서 쓸 수 없습니다(`next-root-params.md`). 클라이언트는 `NextIntlClientProvider`로 받고, 가이드 검색 색인 같은 Route Handler는 `[lang]` 동적 세그먼트의 `params`로 언어를 받습니다.
- 언어 파일은 `heymoa-web/messages/<ko|en>/<이름공간>.json`입니다. 한국어가 기준이고 키 타입도 한국어 파일에서 만듭니다. APP-1277(로그인 동의 체크박스)도 이 파일을 씁니다.
- 이름공간은 공통 문구(`common`) 하나와 마케팅 면별 파일(랜딩, 다운로드, 약관, 가이드)로 나눕니다. 목록의 정본은 `i18n/messages.ts`이고, 이름공간을 더하면 한국어·영어 두 표에 같이 더합니다.
- 영어 키가 빠지면 **한국어 원문**이 보이게 영어 메시지 아래에 한국어 메시지를 깔아 합칩니다. 빈칸이나 키 이름이 보이지 않게 합니다.
- 단계마다 영어 키가 모두 있어야 하는 이름공간 목록을 테스트에 둡니다. 목록에 든 이름공간에서 영어 키가 빠지면 `pnpm test:run`이 실패합니다. 이슈가 진행될 때마다 목록에 이름공간을 더합니다.
- 클라이언트로 보내는 메시지는 그 루트가 쓰는 이름공간으로 한정합니다. 마케팅 페이지가 대시보드 문구를 내려받지 않게 합니다. 두 루트가 같이 쓰는 `components/layout/app-shell.tsx`가 `clientNamespaces`로 받은 것만 `NextIntlClientProvider`에 넘기고, 넘길 목록은 마케팅 루트(`app/[lang]/layout.tsx`)가 정하고, 제품 루트(`app/(product)/layout.tsx`)는 `app-shell.tsx`의 기본값을 씁니다. 다운로드·약관처럼 서버 컴포넌트에서만 읽는 이름공간은 보내지 않습니다. 제품 루트 안에서 가이드 문구가 필요한 페이지(`help-samples`)는 그 페이지가 따로 Provider를 둡니다.

### 4. 404 두 벌

| 경우 | 그리는 파일 | 언어를 정하는 것 |
|---|---|---|
| `/en/없는-주소` | `app/[lang]/[...rest]/page.tsx`가 `notFound()` → `app/[lang]/not-found.tsx` | root param `lang` |
| 존재하는 마케팅 라우트의 `notFound()`(없는 가이드 주제 등) | `app/[lang]/not-found.tsx` | root param `lang` |
| 존재하는 제품 라우트의 `notFound()` | 제품 루트의 `not-found.tsx` | 계정 설정 → 쿠키 → ko |
| 어떤 라우트에도 맞지 않음(첫 세그먼트가 언어도 제품 경로도 아님) | `app/global-not-found.tsx` | 언어 쿠키 → ko |

- `global-not-found`는 레이아웃과 `params`를 받지 못합니다(`not-found.md`). 대신 언어 쿠키만 읽습니다. 지금 이 파일이 피하고 있는 서버 API 호출(`getCurrentUserForSsr`)은 계속 하지 않습니다.
- `/en` 아래의 없는 주소는 catch-all이 잡으므로 전역 404에 오지 않습니다. PRD의 "`/en` 아래는 영어 404"는 이 경로로 지켜집니다.
- 세그먼트의 `notFound()`(위 표의 첫째·둘째 줄)는 운영 빌드에서 HTTP 404이지만, 404 본문은 서버 HTML이 아니라 스트리밍된 RSC 데이터로 와서 클라이언트에서 그려집니다. 목 모드 dev 서버는 SSR 사용자 조회가 응답을 먼저 흘려 200을 내므로 e2e는 이 경우의 상태 코드를 보지 않고, 운영 빌드에서 curl로 확인합니다.
- 확인 기준: 직접 진입과 앱 안 이동 모두에서 본문 언어, `<html lang>`, 홈 링크 주소(`/` 또는 `/en`), HTTP 404.
- 오류 화면도 같은 기준입니다. `app/[lang]/error.tsx`는 주소의 `[lang]`으로, 제품 루트의 `error.tsx`는 한국어로 그립니다. `app/global-error.tsx`는 레이아웃이 없어 브라우저에서 주소(`/en/...`)를 먼저 보고 없으면 `heymoa-lang` 쿠키를 봅니다(서버에서 그릴 때는 한국어). 문구는 `messages/<ko|en>/common.json`의 `error`·`globalError`에 있습니다.

### 5. 언어를 정하는 순서와 저장

| 면 | 순서 | 저장 위치 |
|---|---|---|
| 마케팅 | 주소(`/en` 이면 en, 없으면 ko) | 저장하지 않음 |
| 제품 | 계정 `language` → 쿠키 `heymoa-lang` → 브라우저 언어(`Accept-Language`에 ko가 있으면 ko, 없고 en이 있으면 en, 그 밖은 ko) | 계정은 `users.language`, 브라우저는 쿠키 |
| 데스크톱 앱 고유 화면 | 앱 `preferences.json` → 기존 웹 언어 쿠키(앱 설정이 없는 업그레이드) → OS 언어(ko 이면 ko, 그 밖은 en) | `userData/preferences.json` |

- 쿠키 이름은 `heymoa-lang`, 값은 `ko`·`en`, 경로 `/`, 1년 유지, 호스트 전용(`Domain` 없음)입니다. 서버가 읽지 않으므로 인증 쿠키처럼 `.heymoa.app`로 넓히지 않습니다. 기존 `heymoa-help-demo` 쿠키와 같은 이름 꼴입니다.
- 쿠키는 **사용자가 직접 고를 때만** 씁니다(마케팅 푸터, 제품 설정). `/en` 방문만으로는 쓰지 않습니다.
- 로그인 상태에서 직접 고르면 쿠키와 계정을 함께 바꿉니다.
- 계정 `language`가 비어 있는 사용자가 로그인했고 쿠키가 있으면, web이 한 번 계정에 옮깁니다. 쿠키도 없으면 화면에 쓴 브라우저 언어 판정 결과를 계정과 쿠키에 한 번 저장합니다. 서버가 계정 값으로 회의·채팅의 AI 언어를 고정하므로, 화면만 영어이고 계정이 비어 있는 상태를 남기지 않습니다(APP-1285). 계정 값이 있으면 쿠키보다 계정이 이깁니다. 이때 web은 쿠키를 계정 값으로 덮어써 로그아웃 뒤에도 같은 언어가 남게 합니다.
- 제품 면 SSR은 이미 요청마다 부르는 `getCurrentUserForSsr()`(React `cache`) 결과의 `language`를 씁니다. 추가 API 호출이 없습니다. 첫 SSR과 hydration이 같은 언어를 씁니다.
- 로그아웃 뒤 이동 주소는 현재 언어의 랜딩(`/` 또는 `/en`)입니다(`components/auth/auth-provider.tsx`).
- 다른 탭·기기 반영은 다음 전체 페이지 로드 때입니다. 실시간 동기화는 하지 않습니다.

### 6. 데스크톱 앱

- 온보딩 창은 메인 웹 창보다 먼저, 별도 세션(`heymoa-onboarding`)에서 로컬 HTML로 뜹니다. 위 우선순위로 초기 언어를 정하고 창 안에서 한국어·영어를 바꿔 저장할 수 있습니다. 새 설치에 저장 값이 전혀 없으면 OS 언어입니다.
- 트레이, 대화상자, 온보딩, 회의 창, 캡처 화면의 문구는 main process가 가진 언어로 그립니다. 앱 문구는 `apps/desktop` 안의 언어 파일에 둡니다(web의 `messages/`와 따로). Electron 쪽에는 `next-intl`을 들이지 않습니다.
- 메인 웹 창을 처음 열기 전에 온보딩을 거쳤으면 `persist:heymoa`의 `heymoa-lang` 쿠키를 최종 선택 언어로 갱신합니다. 온보딩을 건너뛴 업그레이드는 기존 쿠키를 보존하고 없을 때만 심습니다.
- 마케팅·제품·메일의 공용 AppShell이 화면 언어를 선택 bridge로 main에 알립니다. 로그인 뒤에는 계정 언어가 우선합니다. main은 `preferences.json`에 저장하고 메뉴·트레이·열린 창 문구를 바꿉니다. 저장은 직렬화·원자적 교체로 처리합니다. 계약은 [`contract.md`](contract.md)에 있습니다.
- 앱 메뉴와 macOS 권한 설명 리소스도 ko·en을 제공합니다. OS 권한 창 자체는 OS 언어를 따릅니다. Windows 설치 프로그램은 한국어·영어 선택을 제공합니다.
- 구버전 앱은 새 bridge 함수가 없으므로 web이 호출하지 않고, 앱 고유 화면은 한국어 그대로입니다. 깨지지 않는 것이 목표입니다.
- 브라우저 인증 완료 화면은 서버가 그리므로, 앱이 로그인 시작 요청에 언어를 실어 보냅니다. 인증 URL(`authorizeUrl`)에 파라미터를 붙이지 않는 이유는 구버전 앱의 `auth-policy.ts`가 `ticket` 하나 외의 파라미터가 있으면 로그인을 거절하기 때문입니다.

### 7. API 오류 문구 — 서버가 언어별로 보냅니다

**결정: 서버가 요청 언어에 맞는 `error.message`를 보냅니다.** web은 지금처럼 서버 문구를 먼저 보여 줍니다.

| 근거 | 내용 |
|---|---|
| 코드만으로 원인을 구분할 수 없음 | `AppErrorType` 약 86개 중 여러 원인이 `BAD_REQUEST`·`NOT_FOUND`·`INTERNAL_SERVER_ERROR`로 합쳐집니다. Spring 예외는 상태 코드를 유지해도 코드가 일반값입니다. web이 코드로 번역하면 이 문구들의 구체성이 사라집니다 |
| 검증 오류 | `details[].message`가 `ValidationMessages.properties`와 DTO의 인라인 `message`에서 오는 한국어입니다. 필드별 코드가 없어 web이 번역할 수 없습니다 |
| 정본이 한 곳 | 문구가 이미 서버 enum 한 곳에 있습니다. web이 다시 만들면 서버가 바뀔 때마다 갈라진다는 것이 `lib/api/error-message.ts`와 web 규칙 `error-loading.md`의 현재 정책입니다 |
| 영어 누락 차단 | `AppErrorType`에 영어 문구 인자를 더하면 빠진 항목이 컴파일 오류가 됩니다 |

- 서버는 `Accept-Language`에서 `ko`·`en` 중 먼저 맞는 것을 고르고, 없으면 ko입니다. 계정 설정을 조회하지 않습니다(오류 경로에 DB 조회를 더하지 않음).
- web의 API 클라이언트(`apiFetch`, SSE, SSR fetch)는 브라우저 기본값 대신 현재 화면 언어를 `Accept-Language`로 보냅니다. CORS 단순 헤더이므로 preflight가 늘지 않습니다.
- web이 코드로 자체 문구를 고르는 곳(`CONFLICT_MESSAGE`, 녹음 오류, 초대 만료 등)과 fallback 문구는 web 언어 파일로 옮깁니다.
- 실시간(STOMP) 오류는 지금처럼 코드만 오고 web이 번역합니다.
- MCP 도구가 외부 에이전트에 보내는 한국어 문구와 Slack 알림은 이번 범위가 아닙니다. 회의록 공유 메일의 언어별 제목·첨부 파일명과 신규 워크스페이스 이름은 [`contract.md`](contract.md)의 생성 문구 규칙을 따릅니다.

### 8. 검색 공개

- 영어판은 설정 없이 검색에 공개됩니다(2026-10-21 결정, APP-1291). 환경 변수나 플래그가 없고, `LOCALES`에 있는 언어판은 모두 색인 대상입니다. 언어판을 더하는 것이 곧 공개이므로, 번역이 덜 된 언어판은 `LOCALES`에 올리지 않습니다.
- 페이지 metadata는 한 함수(`localizedMetadata`)에서 만듭니다. 모든 언어판: canonical은 자기 주소, hreflang에 `LOCALES` 전부(ko·en 상호), `x-default`는 한국어 주소. 페이지가 `robots`를 내지 않으므로 noindex가 없습니다.
- 운영이 아닌 배포는 지금처럼 전부 noindex입니다(`lib/site.ts`의 `isProductionSite`). 루트 레이아웃이 걸며, 페이지 metadata가 덮지 않습니다.
- `app/sitemap.ts`는 마케팅 경로 목록과 가이드 주제 목록을 `LOCALES` 전부에 대해 싣고, 항목마다 `alternates.languages`를 답니다. 목록에 있는데 sitemap에 없는 주소가 있으면 테스트가 실패합니다(`app/robots.test.ts`가 sitemap 주소를 고정 목록이 아니라 원본 목록 × `LOCALES`로 대조).
- 마일스톤 1은 `PUBLISHED_LOCALES`(기본 `ko`)로 영어판을 noindex·sitemap 제외로 배포했고, APP-1291이 그 환경 변수를 걷어냈습니다.

### 9. 날짜·숫자

- 표시 locale은 화면 언어를 따릅니다(ko → `ko-KR`, en → `en-US`).
- 시간대와 날짜 경계는 지금처럼 `Asia/Seoul`입니다(`lib/format/date.ts`의 `APP_TIME_ZONE`). 오전·오후 치환은 ko에서만 합니다.
- `formatAppDate`가 이미 `locale` 인자를 받으므로, 호출부가 현재 언어를 넘기게 바꿉니다. `"ko-KR"`을 직접 쓴 곳(`toLocaleString`, 회의 창 `toLocaleTimeString`)도 같은 규칙을 따릅니다.
- 기록 길이·발언 시간·분석 소요 시간은 한 시간 이상이면 시간과 남은 분을 함께 표시합니다(영어 `1h 18min`, 한국어 `1시간 18분`). 정시는 분을 생략하고, 화면·복사본·회의록 문서에 같은 기준을 적용합니다. 저장된 시간값과 기존 버림·반올림 기준은 바꾸지 않습니다.
- 초 단위 시계는 한 시간 이상이면 `h:mm:ss`를 씁니다. 웹은 `lib/transcription/presentation.ts`의 `formatOffset`, 앱은 `apps/desktop/src/i18n.ts`의 `formatElapsed`를 재사용합니다. 데스크톱 타임라인 시각은 한 줄을 유지할 너비를 확보합니다.

### 10. 가이드·약관 영어판

- 영어 가이드 본문은 `content/help/en/<그룹>/<slug>.md`에 둡니다. 그룹·slug·섹션 id는 한국어판과 같아서, 접두사만 바꾸면 같은 주제의 같은 위치로 갑니다.
- 검색 색인은 언어판마다 한 벌입니다. `app/[lang]/help/search-index.json/route.ts`가 `/help/search-index.json`과 `/en/help/search-index.json`을 빌드 때 만들고, 결과 주소도 그 언어판입니다. 클라이언트(`lib/help/use-help-index.ts`)는 언어를 캐시 키로 두어 다른 언어판 결과가 섞이지 않게 합니다.
- 대시보드 영어판이 나오기 전이라 영어 가이드는 버튼과 화면 이름을 영어로 옮겨 적고, 가이드 허브 첫 화면에 "앱은 아직 한국어"라는 안내 한 줄(`help` 이름공간의 `hub.uiNote`)을 둡니다. 이미지와 영상은 한국어 화면을 그대로 씁니다. 대시보드 영어판이 나오면 이 안내와 본문 속 이름을 실제 화면에 맞춥니다.
- PostHog 가이드 이벤트는 이름을 바꾸지 않고 `language` 속성(주소의 언어판)을 더합니다. 같은 주제는 언어판이 달라도 같은 slug·group으로 셉니다. 이벤트 모양의 정본은 `lib/analytics/track.ts`입니다.
- 약관·개인정보처리방침 영어판은 참고용 번역입니다. 영어판 머리에 "한국어본이 우선한다"는 고지와 같은 주소의 한국어본 링크를 두고, 한국어본에는 두지 않습니다(`app/[lang]/legal-document.tsx`). 한국어 본문은 바꾸지 않았고, 영어 번역은 법률 검토를 받지 않았습니다.
- 조 번호와 앵커(`#section-N`, 별도 id를 준 조)는 언어판이 같습니다. 계정 설정과 도움말이 거는 링크(`/privacy#section-5` 등)가 언어와 상관없이 같은 조를 가리키며, `app/[lang]/legal-pages.test.tsx`가 이것을 확인합니다.

## 문구 기준

문구를 언어 파일로 옮길 때 한국어 원문을 아래 기준으로 다시 씁니다. 영어도 같은 원칙(한 화면 한 어조, 나열 대신 문장)을 따릅니다.

| 면 | 평서문 | 근거(2026-10-21, 주석 제외 줄 단위 grep 근사) |
|---|---|---|
| 제품 면, 랜딩, 다운로드, 약관·개인정보 | 합니다체 | 제품 `components/**`(랜딩 제외) 해요체 184줄 : 합니다체 419줄. 약관·다운로드 21 : 93. 랜딩 77 : 97 |
| 사용 가이드 본문(`content/help/`) | 해요체 | 742 : 11 |

- 제품 면에서 해요체로 쓰인 줄은 대부분 요청("이메일을 입력해 주세요.")과 질문("연결을 끊을까요?")입니다. 요청·질문은 이 꼴을 그대로 허용하고, 평서문만 합니다체로 맞춥니다. 한 문장 안에서는 섞지 않습니다.
- 가운뎃점(`·`)으로 명사를 잇는 나열과, 한두 줄 안내를 글머리표로 쪼갠 것은 문장으로 바꿉니다. 메뉴·표 제목처럼 원래 짧은 이름표는 예외입니다.
- 영어판은 번역투를 피하고 화면에 맞는 짧은 문장으로 씁니다. 약관·개인정보처리방침 영어판의 고지 방식은 10절에 있습니다.

## 전역 줄바꿈

- `app/globals.css`의 `@layer base`에서 `body`에 `word-break: keep-all`과 `overflow-wrap: break-word`를 겁니다. 한국어는 낱말 단위로 줄을 바꾸고, 공백 없이 긴 문자열(URL 등)은 넘치지 않고 꺾입니다. 영어 줄바꿈에는 영향이 없습니다.
- 이후 컴포넌트의 `break-keep`(48개 파일, 108곳)은 지웁니다. 코드 블록처럼 다른 규칙이 필요한 곳만 그 자리에서 덮어씁니다.
- 데스크톱 앱 렌더러 CSS(`apps/desktop/renderer/*.css`)에도 같은 규칙을 둡니다.

## 경계와 불변식

| 경계 | 책임 주체 | 반드시 지킬 것 |
|---|---|---|
| 한국어 기존 주소 | `next.config.ts` rewrites·redirects | 기존 sitemap 주소의 상태 코드와 기존 redirect 목적지가 바뀌지 않습니다 |
| `proxy.ts` | 인증 | 언어 처리를 하지 않습니다. 투기적 요청에서 토큰 갱신·쿠키 변경을 하지 않습니다. `proxy.test.ts`가 수정 없이 통과합니다 |
| 마케팅 경로 목록 | `heymoa-web` 한 모듈 | rewrites, 랜딩 크롬 판정, sitemap이 같은 목록을 씁니다 |
| 영어 누락 | 언어 파일 테스트 | 단계별 대상 이름공간에서 영어 키가 빠지면 CI가 실패하고, 실행 중 누락은 한국어로 보입니다 |
| 언어 저장 | web | 사용자가 직접 고를 때만 쿠키·계정을 씁니다 |
| 서버 오류 문구 | `heymoa-server` | 지원하지 않는 `Accept-Language`는 ko. 모든 `AppErrorType`에 영어 문구가 있습니다 |
| 구버전 데스크톱 | `apps/desktop`, web | 새 bridge 함수가 없으면 web은 호출하지 않고, 앱은 한국어로 동작합니다 |

## 선택한 이유

| 대안 | 선택하지 않은 이유 |
|---|---|
| `proxy.ts`에서 언어 rewrite(`NextResponse.rewrite`)를 인증과 합성 | prefetch에서도 rewrite해야 하는데 내부 prefetch 헤더가 `request.headers`에서 지워져 함수 안에서 투기적 요청을 가릴 수 없습니다. matcher를 둘로 나눌 수 없고, rewrite 응답을 새로 만들면 갱신 쿠키 전달을 잃을 수 있습니다 |
| `next-intl` 라우팅(`createMiddleware`, `localePrefix: "as-needed"`) | 위와 같은 합성 문제가 생기고, 쿠키 저장·언어 감지를 끄는 설정을 따로 관리해야 합니다 |
| 모든 라우트를 `app/[lang]` 아래 하나의 루트로 | 제품 주소에 접두사를 붙이지 않는다는 PRD 결정과 맞지 않습니다 |
| 공식 가이드 dictionary 방식 | 3절 참고 |
| web이 오류 코드로 번역 | 7절 참고. 일반 코드로 합쳐진 오류와 검증 오류 문구를 번역할 수 없습니다 |
| 공개 플래그(환경 변수 `PUBLISHED_LOCALES` 또는 코드 상수) | 환경 변수는 전환마다 재배포가, 코드 상수는 PR과 CI 실행이 필요합니다(GitHub Actions·Vercel 한도가 거의 남지 않았습니다). 값을 켜지 않으면 번역해 둔 영어판이 조용히 noindex로 남습니다. 2026-10-21 사용자가 설정 없이 자동 공개로 결정했습니다(APP-1291) |
| 해요체로 전부 통일 | 제품 면 다수가 합니다체라 바꿀 문장이 두 배 넘게 많아집니다 |

## 영향과 정본 반영

- 영향받는 테스트: `proxy.test.ts`(변경 없음), `app/robots.test.ts`(sitemap 대조 방식), `app/[lang]/legal-pages.test.tsx`·`app/[lang]/help/help-pages.test.tsx`(경로 이동), e2e 전부(제품 루트 분리 후 회귀).
- 운영 빌드 확인: e2e는 목 모드 dev 서버라 없는 주소도 200이고 랜딩의 렌더 방식도 운영과 다릅니다. 그래서 기존 sitemap 주소의 상태 코드, 없는 주소의 404, 가이드 정적 파일의 content-type은 `pnpm build` 뒤 `scripts/check-route-status.mjs`로 봅니다. 사용법과 확인 대상 주소는 그 파일 머리에 있습니다. API 주소(`NEXT_PUBLIC_API_BASE_URL`)를 넣고 빌드해야 운영과 같습니다.
- 배포 단위: web(Vercel), desktop(새 빌드 배포), server. 순서는 [`rollout.md`](rollout.md).
- [ ] 합의 뒤 `architecture/`에 web 다중 루트 구조와 언어 결정 순서를 반영합니다(정본 문서 위치는 I01 spec에서 확인).
- [ ] `heymoa-web` 규칙 `error-loading.md`에 "서버 문구는 요청 언어로 온다"를 더합니다(I07).
