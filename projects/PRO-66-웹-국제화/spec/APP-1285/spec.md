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
- 이 spec은 프로젝트 문서의 결정 두 개를 바꾼다. `architecture.md` 5절의 "계정도 쿠키도 없으면 한국어"를 브라우저 언어로 바꾸고, 1절의 "`Accept-Language`로 이동시키지 않는다"에 랜딩 홈 하나를 예외로 둔다. 영어권 방문자가 언어 선택을 찾지 않고도 첫 화면부터 영어로 보게 하려는 것이다. 프로젝트 문서 반영은 이 이슈를 마무리할 때 한다.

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
