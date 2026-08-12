# PRO-22 웹 에러 로딩 표면 정비

> **무엇을 바꾸는가**: 깨지면 빈 화면이 나온다 → 에러·로딩 경계가 받아낸다

- 닿는 곳: web
- 계약 변경: 없음. orval을 `useSuspenseQuery`·`usePrefetch`까지 생성하도록 재생성할 뿐 계약과 호출 경로는 그대로다.
- 관련 ADR: 없음

## 왜 지금

route 레벨 `error.tsx`, `global-error.tsx`, `not-found.tsx`는 이미 있는데 컴포넌트·데이터 경계의
Suspense와 ErrorBoundary가 없다. orval 훅을 부르는 컴포넌트 약 20개가 로딩과 실패를 각자 그린다.
skeleton 인프라는 있는데 적용이 들쭉날쭉하다. `app/w/[workspaceId]/loading.tsx`는 `return null`이었고
`app/w/loading.tsx`는 세그먼트에 page가 없어 뜰 일이 없는 죽은 파일이었다. 그 빈 페이지에 붙은
`loading.tsx` 때문에 노트에서 허브로 돌아올 때 이미 떠 있는 사이드바 위로 셸 스켈레톤이 다시 덮인다.
매치 안 되는 모든 URL은 루트 레이아웃을 거쳐 렌더된다. 루트 레이아웃이 `getCurrentUserForSsr()`을
부르므로 봇이 두드리는 경로마다 실서버 API 호출이 나가고 그 렌더가 실패하면 404 자리에 플랫폼 예외 화면이 뜬다.

## 시나리오

데이터 위젯이 뜨는 동안 위젯 모양의 skeleton이 보이고 쿼리가 실패하면 화면이 비는 대신 그 자리에
`다시 시도`가 인라인으로 선다. 노트에서 허브로 돌아올 때 셸 스켈레톤이 다시 덮이지 않는다.
없는 주소로 들어가면 루트 레이아웃을 거치지 않은 우리 404가 나온다.

## 하는 것

- orval을 suspense 훅까지 생성하도록 재생성하고 `QueryErrorResetBoundary` + `ErrorBoundary` + `Suspense`를 공용 `<DataBoundary>` 하나로 묶어 약 20개 컴포넌트를 그 위로 옮긴다 (APP-191).
- 로딩 표준을 정한다 — 페이지와 리스트, 데이터 위젯은 skeleton, 버튼·mutation 같은 짧은 액션은 인라인 spinner. 주 데이터 실패는 인라인, mutation 실패는 토스트다 (APP-191).
- 셸(사이드바·툴바)은 layout에서 프리페치 + `HydrationBoundary`로 즉시 그리고 개별 위젯만 경계로 감싼다. 화면이 통째로 비지 않게 한다 (APP-191).
- 죽은 `loading.tsx` 둘을 지우고 `WorkspaceRouteSkeleton`을 현재 기하(사이드바 255, 워크스페이스 줄 56, 상단바 64, 행 52)로 다시 그린다 (APP-215).
- `globalNotFound`를 켜고 자체 `<html>`·`<body>`를 갖는 `app/global-not-found.tsx`를 둔다. `app/not-found.tsx`는 `notFound()`를 부르는 세그먼트용으로 남긴다 (APP-224).

## 안 하는 것

- mutation 실패 처리 방식을 바꾸지 않는다. `query-client.ts`의 토스트 정책과 `meta.suppressErrorToast` 규칙은 그대로 둔다.
- `usePrefetch`를 전면 적용하지 않는다. 이미 프리페치하는 두 곳 외에는 화면 체감에 맞춰 골라 쓴다.
- `global-not-found`에 폰트를 통째로 들고 오지 않는다. 봇이 가장 많이 두드리는 페이지라 전역 스타일을 가볍게 둔다.
- `error.tsx`와 loading 3종의 캔버스 프레임은 그리지 않고 Backlog로 남겼다 (APP-246). MSW 목이 성공만 주고 로딩은 순간적이라 밟을 수단부터 만들어야 하고 추측으로 그리면 다음 감사를 속인다.

## 다 됐다고 판단하는 기준

- 로딩 시 skeleton이, 쿼리 실패 시 `InlineRetry`가 뜨고 `다시 시도`가 `resetErrorBoundary`로 재요청한다 — MSW 목으로 검증한다.
- 노트에서 허브로 이동할 때 스켈레톤이 뜨지 않고 새로고침으로 셸이 처음 뜰 때의 스켈레톤은 실제 화면과 기하가 같다.
- 매치 안 되는 경로가 404 + 우리 화면이고 그 렌더가 API를 부르지 않는다.
- 기존 402개 테스트가 무회귀이고 `pnpm test:run && lint && format:check && build && test:e2e`가 통과한다.

## 이슈

- APP-191
- APP-215
- APP-224
