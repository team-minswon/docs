# 제품 면 언어 결정과 계정 언어 연동

> 처음 온 사람은 브라우저 언어로 랜딩 홈과 제품 면을 보고 그 값이 가입 뒤 계정의 초기값이 된다. 그 뒤 설정에서 고른 언어가 계정에 저장되고, 제품 면 화면과 서버 오류 문구가 그 언어로 나오며, 그 뒤 새로 시작하는 회의와 채팅에서는 AI도 그 언어로 답한다.

- 이슈: [APP-1285](https://linear.app/minswon/issue/APP-1285) — 부모 없음, 후속 [APP-1286](https://linear.app/minswon/issue/APP-1286) · [APP-1287](https://linear.app/minswon/issue/APP-1287)
- 프로젝트: [PRO-66 웹 국제화](../../prd.md)
- 영향받는 서비스: heymoa-web
- 계약 변경: 없음. 이미 배포된 계정 언어 필드와 `PATCH /v1/users/me`를 처음으로 소비한다
- 근거 계약·ADR: `contracts/specs/openapi3-server.yml`의 `GET /v1/auth/session`·`GET`/`PATCH /v1/users/me`(`language`), `contracts/server-web.md`의 오류 봉투, 프로젝트 문서 [`docs/contract.md`](../../docs/contract.md)의 「제품 면 언어 결정과 저장」 순서
- 읽은 문서: docs `origin/main @ 455639d`

## 문제

마케팅 면(랜딩, 다운로드, 사용 가이드, 약관)은 주소로 언어를 정하고 영어판이 있다. 제품 면(`/w/**`, 설정 대화상자, `/invite`, `/oauth/**`, `/auth/callback`)은 언어를 정하는 규칙이 없다. 제품 루트 레이아웃(`app/(product)/layout.tsx`)이 `AppShell`에 `locale="ko"`를 고정으로 넘기고, `i18n/request.ts`는 `lang()`이 비어 있으면 무조건 ko를 쓴다.

server와 AI는 이미 언어를 받을 준비가 돼 있다. 둘이 언어를 읽는 자리는 다음과 같다.

| 무엇이 | 무엇을 읽나 | 언제 |
|---|---|---|
| server 오류 문구(`error.message`, `details[].message`) | 요청의 `Accept-Language` (`ApiLocaleResolver`) | 요청마다 |
| 회의 분석·실시간 분석 언어 | `users.language`를 `notes.language`에 한 번 기록 | 회의를 처음 시작할 때 (APP-1299) |
| 채팅 답변 언어 | `users.language`를 `agent_chats.language`에 한 번 기록 | 대화의 첫 메시지 때 (APP-1299) |

web 쪽에는 이 길이 하나도 닿지 않는다.

- 계정 언어를 바꾸는 화면이 없다. 생성 훅 `updateCurrentUser`(`lib/api/generated/users/users.ts`)를 부르는 곳이 없어 모든 계정의 `language`가 NULL이다. 그래서 AI는 모든 새 회의를 한국어로 처리한다.
- `apiFetch`(`lib/api/fetcher.ts`), `getEventStream`(`lib/api/sse.ts`), SSR 세션 조회(`lib/auth/server.ts`)가 `Accept-Language`를 붙이지 않는다. 브라우저는 자기 기본값을 보내므로, 영어 브라우저를 쓰는 한국어 사용자는 지금도 영어 오류를 받을 수 있다(짐작. 브라우저 `fetch`가 `Accept-Language`를 자동으로 싣는 동작에 근거하고, 재현은 하지 않았다).
- 로그아웃은 언어와 상관없이 `/`로 간다(`components/auth/auth-provider.tsx`).
- 랜딩 푸터의 언어 선택(`components/heymoa/landing/language-switcher.tsx`)은 `heymoa-lang` 쿠키만 쓰고, 로그인 상태여도 계정을 바꾸지 않는다.
- 날짜는 `formatAppDate`(`lib/format/date.ts`)의 기본 locale `ko-KR`을 따른다. 호출부 대부분이 locale을 넘기지 않고, `"ko-KR"`을 직접 쓴 곳도 따로 있다. 건수는 `rg -n 'formatAppDate\(|"ko-KR"' app components lib -g '!*.test.*'`로 센다.

## 설계

### 언어를 정하는 순서

```mermaid
flowchart TD
    REQ["제품 면 요청"] --> SSR["getCurrentUserForSsr()<br/>(Accept-Language = 쿠키 언어 → ko)"]
    SSR -->|"user.language 있음"| ACC["계정 언어"]
    SSR -->|"user.language = null 또는 비로그인"| CK{"heymoa-lang 쿠키"}
    CK -->|"ko·en"| COOKIE["쿠키 언어"]
    CK -->|"없음·잘못된 값"| AL{"요청 Accept-Language"}
    AL -->|"ko 가 목록에 있음"| KO["ko"]
    AL -->|"ko 없음, en 있음"| EN["en"]
    AL -->|"둘 다 없음·헤더 없음"| KO
    ACC --> RC["getRequestConfig locale"]
    COOKIE --> RC
    KO --> RC
    EN --> RC
    RC --> SHELL["AppShell locale<br/>html lang · NextIntlClientProvider"]
```

- 제품 루트 레이아웃은 고정값 대신 위 순서로 정한 언어를 `AppShell`에 넘긴다. 같은 판정을 `i18n/request.ts`의 제품 루트 분기도 쓴다. 판정 함수는 `lib/i18n/current.ts` 한 곳에 두고 두 자리가 같이 부른다. 그래야 서버 컴포넌트의 `getTranslations`와 클라이언트의 `useTranslations`가 같은 언어를 본다.
- 계정 값은 요청마다 이미 부르는 `getCurrentUserForSsr()`(React `cache`)의 결과에서 읽는다. API 호출이 늘지 않는다.
- 계정 값과 쿠키가 다르면 계정이 이긴다. 쿠키는 계정 값이 없을 때와 로그인 전에만 화면 언어를 정한다.
- 계정도 쿠키도 없으면 브라우저 언어가 초기 기본값이다. 요청의 `Accept-Language` 목록에 `ko`가 하나라도 있으면(순위와 무관) ko, `ko`가 없고 `en`이 있으면 en, 둘 다 없거나 헤더가 없으면 ko다. 한국어를 함께 쓰는 사람은 영어 OS를 써도 한국어로 남긴다. 이 제품은 한국어와 영어가 섞인 개발 회의가 우선이고, OS를 영어로 쓰는 한국어 사용자가 이 경우에 해당한다.
- 판정은 SSR이 요청 헤더로 한다. 렌더 중 `navigator.languages`를 읽지 않는다.
- 같은 판정을 가입 전 첫 입구에도 쓴다. 대상은 랜딩 홈(`/`) 하나다. `heymoa-lang` 쿠키가 없고 판정 결과가 en이면 `/en`으로 임시 이동(307)시킨다. 쿠키를 쓰지 않으므로, 한 번 이동했다고 고른 것으로 치지 않는다.
- 이동은 `next.config.ts`의 `redirects`에 둔다. 조건은 `has`(헤더 `accept-language`)와 `missing`(쿠키 `heymoa-lang`)으로 건다. 랜딩 홈은 정적 페이지(`app/[lang]/page.tsx`의 `dynamic = "force-static"`)라 요청 헤더를 읽을 수 없다. config redirect는 정적 응답과 CDN 캐시보다 먼저 판정된다. 헤더 조건은 판정 함수와 같은 규칙을 정규식으로 옮긴 것이다. 두 표현이 갈리지 않도록 같은 표본 헤더로 둘을 대조하는 테스트를 둔다.
- 랜딩 홈 말고 다른 마케팅 주소(`/help/...`, `/download`, `/terms` 등)는 이동시키지 않는다. 공유되거나 검색에서 들어온 주소는 링크를 준 사람이 고른 언어판이고, 가이드 본문 중간으로 들어온 사람을 다른 문서로 보내면 읽던 자리를 잃는다.
- 검색 로봇은 대개 `Accept-Language`를 보내지 않아 한국어 홈을 받는다. 홈의 hreflang·canonical·sitemap은 그대로라 영어판 색인에는 영향이 없다. 이동은 `proxy.ts`에 두지 않는다(프로젝트 문서 `architecture.md` 2절, proxy는 언어를 다루지 않는다). 홈을 요청마다 그리는 페이지로 되돌리는 방법도 쓰지 않는다. 정적으로 굳혀 Vercel 함수 CPU를 줄인 APP-1418을 되돌리게 되기 때문이다.
- 초기 기본값은 언제든 바꿀 수 있다. 가입 전에는 랜딩 푸터의 언어 선택이 쿠키를 쓰고, 그 뒤로는 홈도 이동시키지 않는다. 가입 뒤에는 설정의 「언어 · Language」 탭에서 바꾼다.
- 이 spec은 프로젝트 문서의 결정 두 개를 바꾼다. `architecture.md` 5절의 "계정도 쿠키도 없으면 한국어"를 브라우저 언어로 바꾸고, 1절의 "`Accept-Language`로 이동시키지 않는다"에 랜딩 홈 하나를 예외로 둔다. 영어권 방문자가 언어 선택을 찾지 않고도 첫 화면부터 영어로 보게 하려는 것이다. 프로젝트 문서에는 이 이슈를 마무리하며 반영했다.

### 계정과 쿠키 맞추기

로그인한 화면이 처음 뜬 뒤 클라이언트에서 한 번 맞춘다. 자리는 `AuthProvider`가 사용자를 확정한 직후다.

| 계정 | 쿠키 | 하는 일 |
|---|---|---|
| 값 있음 | 다르거나 없음 | 쿠키를 계정 값으로 덮어쓴다. 로그아웃 뒤 랜딩도 같은 언어로 뜬다 |
| null | 있음 | `updateCurrentUser({ language: 쿠키 })`로 계정에 한 번 옮긴다. 화면은 이미 쿠키 언어로 그려져 있어 새로고침하지 않는다 |
| null | 없음 | 화면에 쓴 초기 기본값(브라우저 언어 판정 결과)을 계정에 한 번 저장하고 쿠키도 같은 값으로 쓴다. 그 뒤로는 계정 값이 정본이라, 브라우저 언어가 바뀌어도 화면과 AI 언어는 따라가지 않는다 |

- 초기 기본값을 계정에 넣는 이유는 AI 언어 때문이다. server는 계정 값으로 회의와 채팅 언어를 고정한다. 화면만 영어이고 계정이 null이면, 영어권 사용자의 첫 회의 요약이 한국어로 만들어진다.

- 옮기기가 실패해도 화면은 쿠키 언어 그대로다. 같은 문서에서 다시 시도하지 않고 다음 전체 로드 때 다시 시도한다. 실패 토스트는 띄우지 않는다(`meta: { suppressErrorToast: true }`). 사용자가 한 행동이 아니라서다.
- 계정 값이 있는 계정을 쿠키로 덮어쓰지 않는다. 다른 기기에서 고른 값을 로그인 전 선택이 지우지 않게 하려는 것이다.

### 설정에서 언어 바꾸기

- 설정 대화상자(`components/settings/settings-dialog.tsx`)의 「계정」 묶음에서 「내 계정」 다음에 「언어」 탭을 더한다. 탭 이름은 화면 언어와 상관없이 두 언어를 같이 적는다(「언어 · Language」). 언어를 바꾸려는 사람은 아직 읽지 못하는 언어의 화면을 보고 있기 때문이다. 선택지 이름은 `LOCALE_NAMES`처럼 각 언어 자신의 이름으로 쓴다.
- 이 탭은 초기 기본값이 틀렸을 때 덮어쓰는 자리다. 「내 계정」 화면 안에 두지 않는 이유는 그 화면에 계정 삭제가 함께 있고, 탭 목록에 이름이 없으면 한국어를 읽지 못하는 사람이 찾을 수 없어서다.
- 고르면 `updateCurrentUser`로 계정에 저장하고, 성공하면 쿠키를 쓴 뒤 `window.location.reload()`로 문서를 새로 연다. 새 문서는 SSR부터 새 언어로 그려지고, 이후 요청은 새 `Accept-Language`로 나간다.
- 저장하는 동안 선택 컨트롤에 공용 `Button`의 `loading`과 같은 방식으로 pending을 보이고, 다른 선택지를 비활성화한다. 실패하면 새로고침하지 않는다. 오류는 전역 mutation 토스트가 보여 준다.
- 녹음이 살아 있으면(`isRecordingLive`, `components/transcription/recording-provider.tsx`) 선택을 비활성화하고 인라인 안내를 둔다. 새로고침은 녹음 세션을 끊는다. 녹음 중인 회의의 언어는 시작할 때 이미 고정돼 있어서(APP-1299), 녹음 중에 바꿔도 AI 쪽에서 달라지는 것이 없다.
- 선택 아래에 화면 언어와 AI 결과물 언어가 따로 간다는 안내를 한 줄 둔다. 새로 시작하는 회의와 채팅부터 AI가 그 언어로 답하고, 이전 회의의 요약과 진행 중인 대화는 시작할 때의 언어로 남는다.

### 랜딩 푸터 선택

`LanguageSwitcher`가 로그인 상태면 쿠키와 함께 계정도 바꾼다. 푸터 링크는 지금처럼 다른 언어판으로 가는 전체 로드이므로 저장을 기다리지 않고 `keepalive` 요청으로 보낸다. 실패하면 계정은 옛 값으로 남고, 다음에 제품 면에 들어갈 때 계정 값이 쿠키를 다시 덮어쓴다. 이 경우는 「실패와 되돌리기」에서 받아들인다.

### 서버에 언어 알리기

- `apiFetch`, `getEventStream`, `getCurrentUserForSsr`가 `Accept-Language`에 현재 화면 언어를 싣는다. 브라우저에서는 `<html lang>`이 정본이다. SSR은 위 판정이 끝나기 전에 세션을 불러야 하므로 쿠키 언어 → ko를 싣는다.
- 실시간 전사 WebSocket(`lib/transcription/socket.ts`)은 바꾸지 않는다. STOMP 오류는 코드만 오고 web이 번역한다(프로젝트 문서 `architecture.md` 7절).

### 로그아웃과 날짜

- 로그아웃 뒤 목적지는 현재 언어의 랜딩(`localePath(locale, "/")`)이다. 쿠키는 지우지 않는다.
- `formatAppDate` 호출부와 `"ko-KR"` 직접 사용처는 현재 화면 언어의 표시 locale(ko → `ko-KR`, en → `en-US`)을 넘긴다. 시간대와 날짜 경계는 `APP_TIME_ZONE` 그대로다. 오전·오후 치환은 지금처럼 ko에서만 한다.
- 클라이언트 컴포넌트는 next-intl의 `useLocale()`, 서버 컴포넌트는 `getLocale()`로 언어를 읽는다. 렌더 중 `navigator.language`를 읽지 않는다. 첫 SSR과 hydration이 같은 언어를 써야 한다.

### 공용 셸 문구

제품 루트 `not-found`, 오류 경계, 토스트 fallback, 워크스페이스 내비게이션 문구를 언어 파일로 옮긴다. 화면별 문구는 APP-1286이다. web 규칙 `harness/.../rules/error-loading.md`에 "서버 문구는 요청 언어(`Accept-Language`)로 온다"를 더한다.

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| 언어를 바꾼 뒤 `router.refresh()` | 서버 컴포넌트만 다시 그린다. TanStack Query 캐시에 받아 둔 옛 언어 오류 문구와 이미 열린 SSE 연결의 `Accept-Language`가 그대로 남아, 데이터를 다시 받을 때까지 두 언어가 섞인다. 녹음이 끊기지 않는다는 이점은 있지만, 녹음 중인 회의의 AI 언어는 이미 고정돼 있어 사용자가 얻는 것이 없다 |
| 언어 변경 즉시 쿠키만 쓰고 계정 저장은 백그라운드 | 저장이 실패하면 다음 로드에서 계정 값이 쿠키를 덮어써 고른 언어가 되돌아간다. 사용자는 왜 돌아갔는지 알 수 없다. 저장 성공을 확인한 뒤 새로고침하는 편이 결과가 하나다 |
| AI 결과물도 화면 언어를 따라 다시 생성 | AI 언어는 회의·채팅 시작 때 고정하기로 APP-1299에서 정했다. 다시 생성하면 비용이 들고, 같은 회의를 본 다른 참석자의 결과도 바뀐다 |
| 브라우저 `Accept-Language`를 그대로 두기 | 화면은 한국어인데 오류 문구가 영어로 나오는 경우가 생긴다. 화면 언어와 오류 언어가 같아야 한다 |
| 랜딩 홈에서 이동 대신 「English로 보기」 안내 띠 | 이동이 없어 검색과 공유 링크에 가장 안전하다. 그러나 영어권 방문자가 첫 화면을 한국어로 보고 띠를 찾아 눌러야 해서, 첫 화면부터 영어로 보여 주려는 목표를 채우지 못한다 |
| 모든 마케팅 주소를 브라우저 언어로 이동 | 공유·검색으로 받은 주소가 다른 문서로 바뀐다. 가이드 본문 중간으로 들어온 사람이 읽던 자리를 잃고, 같은 주소가 사람마다 다른 문서가 되어 검색 지침(언어 감지 이동 지양)과도 어긋난다 |
| 초기 기본값 없이 계정·쿠키가 없으면 ko (프로젝트 문서의 원래 결정) | 영어권 사용자는 한국어 화면에서 언어 설정을 찾아야 한다. 탭 이름을 두 언어로 적어도 첫 화면은 읽을 수 없다 |
| 브라우저 언어만으로 정하고 설정 선택을 두지 않음 | 감지가 틀렸을 때 고칠 길이 없다. 공용 PC, 회사가 지급한 영어 OS, 브라우저 언어를 바꿀 수 없는 데스크톱 앱이 그런 경우다. AI 결과물은 한 번 만들어지면 언어가 바뀌지 않는다 |
| 브라우저 1순위 언어로 판정(`ko`가 2순위여도 en) | OS를 영어로 쓰는 한국어 사용자가 본인도 모르게 영어 화면과 영어 회의 요약을 받는다. 한국어가 목록에 있으면 ko로 두는 편이 이 제품의 주 사용자에게 안전하다 |
| 감지한 값을 화면에만 쓰고 계정에는 저장하지 않음 | 영어 화면인데 계정이 null이라 AI가 한국어로 요약한다. 화면과 AI 결과물의 언어가 처음부터 갈린다 |
| 계정 언어를 SSR에서 옮기기(쿠키 → 계정) | 서버 컴포넌트 렌더 중에 쓰기 요청을 보내게 된다. prefetch·재시도에서 여러 번 나갈 수 있고, 실패를 사용자에게 알릴 자리가 없다 |

## 범위 밖

- 대시보드 화면별 문구 번역과 윤문: APP-1286
- 데스크톱 앱의 `reportLanguage` 호출과 앱 문구: APP-1287
- 이메일·Slack 알림 영어판: PRD에서 이번 프로젝트 밖으로 정했다
- 다른 탭·기기에 언어 변경을 실시간으로 반영하기: 다음 전체 로드 때 반영된다(프로젝트 문서 `architecture.md` 5절)
- 실시간 전사 WebSocket의 언어 헤더: STOMP 오류는 web이 코드로 번역한다

## 실패와 되돌리기

| 실패 | 감지 | 영향 | 복구 |
|---|---|---|---|
| 설정에서 `PATCH` 실패 | 전역 mutation 토스트, 새로고침하지 않음 | 화면과 계정 모두 옛 언어 그대로 | 사용자가 다시 고른다 |
| 로그인 뒤 계정 옮기기 실패 | 토스트 없음. 다음 로드에서 다시 시도 | 화면은 쿠키 언어로 맞고, AI는 계정이 null이라 한국어 | 다음 전체 로드에서 자동으로 다시 시도 |
| 푸터 선택의 `keepalive` 저장 실패 | 감지하지 않음 | 제품 면에 들어가면 옛 계정 값으로 돌아간다 | 설정에서 다시 고른다. 푸터에서 언어를 바꾸는 로그인 사용자가 드물다고 보고 받아들인다 |
| SSR과 클라이언트의 언어가 다름 | 개발 모드 hydration 경고, e2e의 콘솔 검사 | 화면이 한 번 다시 그려지거나 문구가 섞인다 | 판정 함수를 한 곳에 두어 막는다 |
| web만 먼저 배포됨(구 server) | `PATCH` 404 토스트 | 계정 저장이 안 되고 화면 언어는 쿠키로 동작 | server를 배포한다. server의 APP-1283은 이미 `dev`에 있다 |

- 초기 기본값이 틀린 경우: 한국어가 목록에 없는 브라우저를 쓰는 한국어 사용자는 영어로 시작하고, 계정에도 en이 저장된다. 설정의 「언어 · Language」 탭에서 바꾸기 전에 시작한 회의는 영어로 요약된다. 탭 이름을 두 언어로 적어 찾기 쉽게 하고, 이 위험은 받아들인다.
- 못 되돌리는 지점: 계정 `language`가 한 번 en으로 저장되면, 그 뒤 시작한 회의와 채팅의 AI 결과물은 영어로 만들어지고 저장된다. web을 되돌려도 이미 만든 결과물의 언어는 바뀌지 않는다. 언어를 직접 고른 사람에게만 일어나는 일이라 받아들인다.
- web 되돌림: 계정 값은 남지만 web이 읽지 않아 화면은 ko로 돌아간다. AI는 계정 값을 계속 읽으므로, 되돌린 뒤에도 영어를 고른 계정의 새 회의는 영어로 만들어진다. 이 어긋남을 없애려면 server에서 해당 계정의 `language`를 NULL로 되돌려야 한다.

## 열린 질문

- [ ] 녹음 중 잠금을 데스크톱 앱 회의 창의 녹음(별도 세션)에도 적용해야 하나. 메인 웹 창의 `RecordingProvider`가 그 녹음을 아는지 plan에서 코드로 확인한다
- [ ] `keepalive` 요청이 `apiFetch`의 401 → refresh → 재시도 경로를 탈 수 있나. 못 타면 푸터에서는 만료된 세션의 저장이 조용히 실패한다. plan에서 `lib/api/fetcher.ts`로 확인한다

## 성공 기준

- [ ] 쿠키 en·계정 null 사용자가 로그인하면 계정이 en이 되고, 쿠키가 없는 다른 브라우저로 로그인해도 제품 면이 en으로 SSR된다(e2e, mock)
- [ ] 계정 ko·쿠키 en이면 제품 면은 ko이고, 쿠키가 ko로 바뀐다(e2e, mock)
- [ ] 계정 null·쿠키 없음에서 `Accept-Language: en-US,en`이면 제품 면이 en으로 SSR되고 계정에 en이 한 번 저장된다. `en-US,en;q=0.9,ko;q=0.8`이면 ko다(판정 함수는 vitest, 첫 로그인 저장은 e2e mock)
- [ ] 쿠키 없이 `Accept-Language: en-US,en`으로 `/`를 열면 `/en`으로 307 이동한다. `ko`가 목록에 있거나 쿠키가 있으면(값과 무관) 이동하지 않는다. `/help/...`·`/download`는 `Accept-Language`와 상관없이 이동하지 않는다(e2e)
- [ ] 푸터에서 한국어를 고른 뒤에는 영어 브라우저로 `/`를 열어도 한국어 홈이 뜬다(e2e)
- [ ] 설정에서 English를 고르면 `PATCH /v1/users/me`가 `language: "en"`으로 한 번 나가고, 성공 뒤 문서가 새로 열려 `<html lang="en">`이 된다(e2e, mock)
- [ ] 녹음 중에는 언어 선택이 비활성이고 안내 문구가 보인다(vitest)
- [ ] 영어 화면에서 `apiFetch`·`getEventStream` 요청의 `Accept-Language`가 `en`이다(vitest)
- [ ] 영어 화면에서 존재하지 않는 노트를 열면 실제 server(로컬)의 오류 문구가 영어로 보인다(수동, 로컬 server)
- [ ] 영어 로그아웃은 `/en`, 한국어 로그아웃은 `/`로 가고, 다음 방문에서도 고른 언어가 유지된다(e2e)
- [ ] 영어 화면의 날짜가 `en-US` 형식이고, 날짜 경계는 서울 기준 그대로다(vitest, 서울 자정 전후 시각)
- [ ] 제품 면 첫 로드에서 hydration 경고가 없다(e2e 콘솔)
- [ ] `pnpm test:run && pnpm lint && pnpm typecheck && pnpm build && pnpm test:e2e`가 통과한다

---

## Linear 원문 보존 (2026-11-11)

갱신: 2026-11-11

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1285/제품-면-언어-결정과-계정-언어-연동)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

I01(<issue id="95840958-865a-49e4-a562-0400a4fbe852" label="APP-1279" href="https://linear.app/minswon/issue/APP-1279/웹-국제화-기반과-마케팅-루트-분리" />) 뒤 제품 면은 별도 루트지만 언어를 정하는 규칙이 없습니다. 계정 언어(I05)를 읽고 쓰는 곳, 서버에 언어를 알리는 헤더, 언어를 따르는 날짜·숫자 형식이 필요합니다. 이 이슈가 끝나면 제품 면이 계정 → 쿠키 → ko 순서로 언어를 정하고, 사용자가 설정에서 언어를 바꿀 수 있습니다. 화면 문구 번역은 I08입니다.

## 하는 것

- [ ] 제품 루트의 `getRequestConfig`가 SSR 사용자(`getCurrentUserForSsr`)의 `language` → `heymoa-lang` 쿠키 → ko로 언어를 정합니다
- [ ] 계정 값이 없고 쿠키가 있으면 로그인 뒤 한 번 계정에 옮기고, 계정 값이 있으면 쿠키를 계정 값으로 맞춥니다
- [ ] 설정 화면에 언어 선택을 두고, 랜딩 푸터 선택도 로그인 상태면 계정을 함께 바꿉니다
- [ ] 로그아웃 뒤 현재 언어의 랜딩(`/` 또는 `/en`)으로 이동합니다
- [ ] `apiFetch`, SSE, SSR fetch가 현재 화면 언어를 `Accept-Language`로 보냅니다
- [ ] `formatAppDate` 호출부와 `"ko-KR"` 직접 사용처가 현재 언어를 따르게 합니다. 시간대는 그대로입니다
- [ ] 제품 루트 `not-found`와 공용 셸(내비게이션, 토스트 fallback, 오류 경계) 문구를 언어 파일로 옮깁니다
- [ ] web 규칙 `error-loading.md`에 서버 문구가 요청 언어로 온다는 점을 더합니다

## 안 하는 것

* 대시보드 화면별 문구 번역: I08
* 데스크톱 bridge 호출: I09

## 완료 기준

- [ ] 쿠키 en·계정 NULL 사용자가 로그인하면 계정이 en이 되고, 다른 브라우저(쿠키 없음)로 로그인해도 제품 면이 en으로 SSR됩니다(e2e, mock)
- [ ] 계정 ko·쿠키 en이면 제품 면은 ko이고 쿠키가 ko로 바뀝니다
- [ ] 첫 SSR과 hydration의 언어가 같아 hydration 경고가 없습니다
- [ ] 영어 로그아웃은 `/en`, 한국어 로그아웃은 `/`로 이동하고 다음 방문에서도 고른 언어가 유지됩니다
- [ ] 영어 화면에서 API 요청의 `Accept-Language`가 `en`입니다(단위 테스트)
- [ ] 영어 화면의 날짜가 영어 형식이고 날짜 경계는 서울 기준 그대로입니다(단위 테스트)
- [ ] `pnpm verify`, `pnpm test:run`, `pnpm test:e2e`가 통과합니다

## 위험과 열린 질문

* 언어를 바꾼 뒤 클라이언트 메시지를 새로 받는 방식(`router.refresh` 또는 전체 로드)은 spec에서 정합니다
* 착수 조건: 마일스톤 1 배포 뒤 사람이 `/en`, 푸터 언어 전환, 영어 404, 한국어 기존 주소를 화면으로 확인했어야 합니다(issue-map 착수 조건)

---

* 선행: <issue id="e0cae22b-916d-419f-9245-32b8931701d2" label="APP-1280" href="https://linear.app/minswon/issue/APP-1280/%EB%9E%9C%EB%94%A9-%EC%98%81%EC%96%B4%ED%8C%90%EA%B3%BC-%ED%95%9C%EA%B5%AD%EC%96%B4-%EB%AC%B8%EA%B5%AC-%EC%A0%95%EB%A6%AC" />(사람 확인 포함), <issue id="90fb8591-c090-47f5-a9db-58ff7199d524" label="APP-1283" href="https://linear.app/minswon/issue/APP-1283/%EC%82%AC%EC%9A%A9%EC%9E%90-%EC%96%B8%EC%96%B4-%EC%84%A4%EC%A0%95%EA%B3%BC-%EB%8D%B0%EC%8A%A4%ED%81%AC%ED%86%B1-%EC%9D%B8%EC%A6%9D-%EC%99%84%EB%A3%8C-%ED%99%94%EB%A9%B4-%ED%98%84%EC%A7%80%ED%99%94" />
* 후속: <issue id="3628f9ce-832e-46b7-8105-c32e08151ffc" label="APP-1286" href="https://linear.app/minswon/issue/APP-1286/대시보드-문구-영어판과-문구-정리" />, <issue id="93a3bc50-02e5-426e-b951-7a5235d9b710" label="APP-1287" href="https://linear.app/minswon/issue/APP-1287/데스크톱-앱-언어-선택과-앱-문구-영어판" />
* 우선순위: 3 Medium — 초안·PRD에 이슈별 긴급도 근거가 없어 기본값으로 둡니다
* PRD: docs `projects/PRO-66-웹-국제화/prd.md`
* 프로젝트 문서: docs `projects/PRO-66-웹-국제화/docs/architecture.md`(5·7·9절), `projects/PRO-66-웹-국제화/docs/contract.md`

Source: PRO-66-I07 · docs `projects/PRO-66-웹-국제화/docs/issues/PRO-66-I07-product-language.md` @ `16c09a6d`
```

### Linear 댓글 원문

#### 댓글 4c83b312-2a17-4455-9d12-476600301595

```json
{
  "id": "4c83b312-2a17-4455-9d12-476600301595",
  "attachments": [],
  "createdAt": "2026-11-06T18:38:58.911Z",
  "updatedAt": "2026-11-06T18:38:58.841Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "3977c146-6f60-4340-89c5-9d1331c41711",
    "name": "이민형"
  },
  "onBehalfOf": null
}
```

```markdown
완료했습니다. 2026-11-07에 운영까지 나갔습니다.

머지
- web: `d4efa498` [APP-1285] 제품 면 언어 결정과 계정 언어 연동 → `pro-66/웹-국제화` → `dev` → `main`(`1b67f3ba`, Vercel 운영 배포 성공)
- docs: [#319](https://github.com/team-minswon/docs/pull/319) (`064c40c`)

**된 것**
- 제품 면은 계정 → `heymoa-lang` 쿠키 → 브라우저 언어 → ko 순서로 언어를 정합니다. 쿠키가 없는 첫 로그인에서는 판정한 값을 계정에 한 번 저장합니다(e2e, mock)
- 설정 › 계정 › 「언어 · Language」 탭에서 언어를 바꿉니다. 저장되면 쿠키를 쓰고 전체 새로고침합니다. 녹음 중에는 바꿀 수 없습니다
- `apiFetch`·SSE·SSR 세션 조회가 화면 언어를 `Accept-Language`로 보냅니다(단위 테스트). web 규칙 `error-loading.md`에도 적었습니다
- 로그아웃하면 언어에 맞는 랜딩(`/` 또는 `/en`)으로 갑니다. 랜딩 홈의 첫 방문 이동은 `next.config.ts` redirect가 맡습니다
- 날짜는 `en-US` 형식이고 시간대는 서울 그대로입니다(`lib/format/date.test.ts`)
- 운영 확인: `/en`이 `<html lang="en">`으로 SSR되고 `/`·`/en/help`·`/en/terms`가 200입니다

**안 된 것**
- 날짜에 한국어 낱말을 붙이는 순수 함수는 APP-1286에서 처리했습니다(③ 댓글 참고)
- 실시간 WebSocket에는 언어 헤더를 붙이지 않았습니다. spec에서 일부러 뺀 범위입니다
- 운영에서 실제 계정으로 언어를 바꾸는 흐름은 사람이 아직 확인하지 않았습니다

**설계와 달라진 것**
- 날짜 locale을 두 이슈로 나눴습니다(③ 댓글). 랜딩 홈 이동을 페이지에서 redirect로 옮겼고, spec에도 반영했습니다
```

#### 댓글 c50f7f5c-7540-4c7d-a1d7-f2806a0c2bad

```json
{
  "id": "c50f7f5c-7540-4c7d-a1d7-f2806a0c2bad",
  "attachments": [],
  "createdAt": "2026-11-04T10:14:32.259Z",
  "updatedAt": "2026-11-04T10:14:32.188Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "3977c146-6f60-4340-89c5-9d1331c41711",
    "name": "이민형"
  },
  "onBehalfOf": null
}
```

```markdown
설계와 다르게 간 곳이 하나 있습니다(③). 날짜 표시 locale은 **컴포넌트가 직접 부르는 자리만** 화면 언어로 바꾸고, 날짜를 한국어 문장으로 조립하는 순수 함수들은 APP-1286으로 넘겼습니다.

- 바꾼 곳: 컴포넌트 17곳(`formatAppDate` 호출, 글자 수 `toLocaleString`, 알림 시각). 새 훅 `useDisplayLocale()`이 next-intl 언어를 `ko-KR`·`en-US`로 바꿔 넘깁니다
- 넘긴 곳: `lib/notification/notification-list.ts`의 `dayLabel`(「오늘」「어제」「10월 14일(수)」), `lib/workspace/note-groups.ts`, `lib/notes/minutes/model.ts`, `lib/notes/note-header-meta.ts`(「참석자 N명」), `lib/notes/copy-markdown.ts`, `lib/projects/agenda-map.ts`, 공유 메일 본문의 날짜(`share-mail-dialog.tsx`)
- 이유: 이 함수들은 날짜 옆에 한국어 낱말을 직접 붙입니다. locale만 먼저 바꾸면 「October 14(수)」처럼 두 언어가 한 문자열에 섞입니다. 문구 번역과 같은 커밋에서 바꾸는 편이 중간 상태가 없습니다

spec의 "영어 화면의 날짜가 `en-US` 형식이고 날짜 경계는 서울 기준"은 `lib/format/date.test.ts`(서울 23:30 = UTC 14:30 표본)로 확인했습니다.
```

#### 댓글 d9a9092d-cf59-4bfa-83a3-afc84dac4686

```json
{
  "id": "d9a9092d-cf59-4bfa-83a3-afc84dac4686",
  "attachments": [],
  "createdAt": "2026-11-04T09:46:38.512Z",
  "updatedAt": "2026-11-04T09:46:38.454Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "3977c146-6f60-4340-89c5-9d1331c41711",
    "name": "이민형"
  },
  "onBehalfOf": null
}
```

```markdown
착수했습니다. 브랜치 `feature/app-1285/product-language` ← `pro-66/웹-국제화`(이번에 `dev`에서 새로 땄습니다). plan은 `docs/issues/APP-1285-product-language/plan.md` @ `43a5fbf3`입니다.

착수 전에 spec을 한 번 고쳤습니다(`3329ebb`). 랜딩 홈이 `force-static`(APP-1418)이라 페이지에서 헤더를 읽을 수 없어서, 첫 방문의 `/` → `/en` 이동을 `next.config.ts` redirects의 `has`/`missing` 조건으로 옮겼습니다.

진행 순서는 브라우저 언어 판정 함수 → 제품 루트 언어 결정 → `Accept-Language` 전송 → 목의 `PATCH /v1/users/me` → 로그인 뒤 계정·쿠키 맞추기 → 설정의 언어 탭 → 랜딩 홈 이동·푸터 → 로그아웃 → 날짜 → 셸 문구 → e2e이고, 단계마다 커밋합니다.

참고로 이 환경에서는 GitHub SSH 키가 거절되어, push는 `gh` 인증 HTTPS로 하고 있습니다.
```

#### 댓글 238c3527-4e9c-4128-950c-d5f5aeda3aba

```json
{
  "id": "238c3527-4e9c-4128-950c-d5f5aeda3aba",
  "attachments": [],
  "createdAt": "2026-11-04T09:39:40.496Z",
  "updatedAt": "2026-11-04T09:39:40.404Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "3977c146-6f60-4340-89c5-9d1331c41711",
    "name": "이민형"
  },
  "onBehalfOf": null
}
```

```markdown
설계를 확정했습니다. spec: docs 브랜치 `docs/app-1285/product-language` @ `6241052` (`projects/PRO-66-웹-국제화/spec/APP-1285/spec.md`)

**정한 것**
- 언어 순서는 계정 → `heymoa-lang` 쿠키 → 브라우저 언어 → ko입니다. 브라우저 언어는 `Accept-Language` 목록에 `ko`가 하나라도 있으면 ko, 없고 `en`이 있으면 en으로 봅니다
- 처음 온 사람은 그 판정으로 랜딩 홈(`/` → `/en`, 307)과 로그인·가입 화면을 봅니다. 계정이 null이면 첫 로그인 때 그 값을 계정 초기값으로 한 번 저장합니다. 그래야 AI 회의 요약과 채팅도 같은 언어로 시작합니다
- 가입 뒤에는 설정 › 계정 › 「언어 · Language」 탭에서 바꿉니다. `PATCH /v1/users/me`가 성공하면 쿠키를 쓰고 전체 새로고침합니다. 녹음 중에는 선택을 막고, 「새 회의·채팅부터 적용」 안내를 둡니다
- `apiFetch`·SSE·SSR 세션 조회에 `Accept-Language`를 싣습니다. 로그아웃은 언어별 랜딩으로 가고, 날짜는 `en-US` 형식에 서울 시간대를 그대로 씁니다

**일부러 안 한 것**
- 랜딩 홈 말고 다른 마케팅 주소의 자동 이동(공유·검색 주소 보존), `router.refresh` 전환, 실시간 WebSocket 헤더, 화면별 문구(APP-1286), 데스크톱(APP-1287)

**프로젝트 문서와 달라진 것(③)**
- `architecture.md` 5절의 "계정·쿠키가 없으면 ko"를 브라우저 언어로 바꿨습니다. 1절의 "`Accept-Language`로 이동하지 않음"에는 랜딩 홈 하나를 예외로 뒀습니다. 영어권 방문자가 언어 설정을 찾지 않고도 첫 화면부터 영어로 보게 하려는 것이고, 2026-11-04 사용자 결정입니다. 프로젝트 문서 반영은 마무리할 때 합니다
```

#### 댓글 6dadefc1-0c75-4f95-ba16-8b73550aea9b

```json
{
  "id": "6dadefc1-0c75-4f95-ba16-8b73550aea9b",
  "attachments": [],
  "createdAt": "2026-11-04T09:31:25.182Z",
  "updatedAt": "2026-11-04T09:31:25.102Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "3977c146-6f60-4340-89c5-9d1331c41711",
    "name": "이민형"
  },
  "onBehalfOf": null
}
```

```markdown
보류를 해제하고 다시 시작합니다(2026-11-04 사용자 결정). 담당은 이민형으로 옮겼습니다.

선행 조건은 모두 풀렸습니다. server의 계정 언어·`PATCH /v1/users/me`·`Accept-Language` 오류 문구(APP-1283·1284)가 `dev`에 있고, web 계약 미러와 생성 훅(`updateCurrentUser`)에도 `language`가 반영돼 있습니다. AI는 server가 `users.language`로 고정한 회의·채팅 언어를 받습니다(APP-1298·1299).

순서는 spec → plan → 구현입니다. 언어를 바꾼 뒤에는 전체 새로고침으로 화면을 다시 그리는 쪽을 spec에 제안합니다. AI 언어는 회의·채팅을 시작할 때 고정되므로, 녹음 중에는 언어 선택을 막아도 잃는 것이 없습니다.
```

#### 댓글 ce08399f-12c6-4ae7-90c2-ec449d994b1e

```json
{
  "id": "ce08399f-12c6-4ae7-90c2-ec449d994b1e",
  "attachments": [],
  "createdAt": "2026-10-21T12:44:30.380Z",
  "updatedAt": "2026-10-21T12:44:30.314Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "710679e1-4518-4a46-b9c3-db2a9006bf78",
    "name": "김민수"
  },
  "onBehalfOf": null
}
```

```markdown
보류(2026-10-21 사용자 결정): 마일스톤 3(대시보드·데스크톱·서버)은 당분간 진행하지 않습니다. 먼저 기반·랜딩·다운로드·약관·가이드 영어판(APP-1279~1282)까지만 진행합니다. 서버 쪽 구현(APP-1283·1284)은 로컬 브랜치 `feature/app-1276-consent`에 커밋만 된 채 push하지 않고 둡니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1285",
  "uuid": "9840eae5-b7c7-46aa-8985-b6672fc1db4c",
  "title": "제품 면 언어 결정과 계정 언어 연동",
  "projectMilestone": {
    "id": "677b37bd-2c33-4e6c-91a3-5fad333a196f",
    "name": "3 · 대시보드·데스크톱·서버"
  },
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1285/제품-면-언어-결정과-계정-언어-연동",
  "gitBranchName": "feature/app-1285-제품-면-언어-결정과-계정-언어-연동",
  "createdAt": "2026-10-21T11:24:43.402Z",
  "updatedAt": "2026-11-06T18:38:58.841Z",
  "archivedAt": null,
  "completedAt": "2026-11-06T18:37:25.724Z",
  "startedAt": "2026-11-04T09:41:36.556Z",
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [
    "heymoa-web",
    "Feature"
  ],
  "attachments": [
    {
      "id": "94073f4a-0627-42e1-926a-eaae89b2c96f",
      "title": "[APP-1285] 제품 면 언어 결정과 계정 언어 연동",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/319"
    }
  ],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "1a84957b-42f3-41b0-a825-cb56849ce7b3",
        "name": "Backlog",
        "type": "backlog"
      },
      "startedAt": "2026-10-21T11:24:43.402Z",
      "endedAt": "2026-11-04T09:31:13.848Z"
    },
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-11-04T09:31:13.848Z",
      "endedAt": "2026-11-04T09:41:36.573Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-11-04T09:41:36.573Z",
      "endedAt": "2026-11-06T18:37:25.739Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-06T18:37:25.739Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "이민형",
  "assigneeId": "3977c146-6f60-4340-89c5-9d1331c41711",
  "project": "[PRO-66] 웹 국제화(한국어·영어)",
  "projectId": "94d17c06-84c4-46a3-bd66-4574ae54d52a",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "29983a57-4c58-47fe-89c7-1dca0fe11742",
  "relations": {
    "blocks": [
      {
        "id": "APP-1287",
        "title": "데스크톱 앱 언어 선택과 앱 문구 영어판"
      },
      {
        "id": "APP-1286",
        "title": "대시보드 문구 영어판과 문구 정리"
      }
    ],
    "blockedBy": [
      {
        "id": "APP-1283",
        "title": "사용자 언어 설정과 데스크톱 인증 완료 화면 현지화"
      },
      {
        "id": "APP-1280",
        "title": "랜딩 영어판과 한국어 문구 정리"
      }
    ],
    "relatedTo": [
      {
        "id": "APP-1418",
        "title": "마케팅 면을 정적으로 굳히고 proxy 를 제품 면에만 걸어 Vercel Fluid Active CPU 줄이기"
      },
      {
        "id": "APP-1298",
        "title": "요청 언어에 맞춘 프롬프트 선택 — 채팅 · 회의 분석 · 실시간 · 프로젝트 분석"
      },
      {
        "id": "APP-1279",
        "title": "웹 국제화 기반과 마케팅 루트 분리"
      },
      {
        "id": "APP-1291",
        "title": "영어판이 PUBLISHED_LOCALES 를 켜기 전까지 noindex 이고 sitemap·hreflang 에서 빠진다"
      },
      {
        "id": "APP-1284",
        "title": "요청 언어에 맞춘 API 오류 문구"
      }
    ],
    "duplicateOf": null
  }
}
```
