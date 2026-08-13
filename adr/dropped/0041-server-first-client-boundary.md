- 날짜: 2026-07-17 (근거: APP-52 완료일 — `frontend-architecture.md`가 APP-52 산출물)
- 상태: 유효
- 영역: web
- 관련 이슈: APP-52, APP-191

## 요약

Next.js App Router의 서버 렌더링을 기본으로 두고, Client Component는 브라우저 상호작용이 필요한
최소 경계만 만든다. 경계 기준이 없으면 hydration 오류가 날 때마다 경계를 한 칸씩 뒤로 밀게 되고,
그 밀기가 몇 번 반복되면 결국 앱 전체가 클라이언트가 되기 때문이다.

## 맥락

App Router에서 어디까지 서버가 그리고 어디부터 브라우저가 그릴지 기준이 없었다. `ssr: false`와
`suppressHydrationWarning`은 그 자리에서 증상을 없애주기 때문에, 기준이 없으면 항상 그쪽이 이긴다.
APP-52 시점의 실제 증상 목록에는 SSR과 클라이언트의 버튼 disabled 상태가 달라 생기는 hydration
mismatch, 공통 shell 재마운트, skeleton과 실제 콘텐츠의 이중 슬라이드가 함께 올라와 있었다.

## 결정

`app/**/page.tsx`는 Server Component로 두고 params 해석·server prefetch·redirect·metadata만 한다.
서버가 HttpOnly 쿠키로 Orval query options를 prefetch하고 `dehydrate` → `HydrationBoundary`로 첫
스냅샷을 브라우저에 넘긴다. 상호작용·WebSocket·마이크·viewport 판별만 Client Component에 둔다.

**`ssr: false`로 feature 전체를 감싸 hydration 문제를 숨기지 않는다.** 브라우저 전용 SDK 하나처럼
더 작은 경계가 불가피할 때만 쓴다. 여러 하위 route가 공유하는 셸(사이드바·툴바·배경 목록)은
route `layout.tsx`가 소유한다.

## 대안

- 워크스페이스 앱 전체를 CSR로: 같은 날 실제로 한 번 채택했다가 되돌아왔다.
- `suppressHydrationWarning`·컴포넌트별 `mounted` 플래그: 증상만 가리고, 한 번 쓰면 같은
  패턴이 여러 컴포넌트로 번진다. 원인 해결이 아닌 escape hatch로만 남겼다.

## 감수한 것

- 첫 화면에 필요한 쿼리는 page마다 손으로 prefetch·dehydrate를 배선해야 한다. 자동으로 따라오는
  것이 아니라 규칙을 아는 사람이 매번 붙여야 하는 절차다.
- 경계가 한 겹으로 통일되지 않았다. APP-191에서 조회 위젯 9개를 `useSuspenseQuery` + DataBoundary로
  옮겼지만, 폴링(`refetchInterval`)·조건부(`enabled`)·404를 정상 UI로 다루는 쿼리 11개는 전환 금지로
  남겼다. 두 규칙이 같은 코드베이스에 공존한다.
- 서버가 그리는 만큼 URL 상태 변경이 서버 왕복이 된다. `page.tsx`가 `searchParams`를 읽으면 Next는
  쿼리 변경을 진짜 내비게이션으로 취급하므로, 노트 탭을 `router.replace`로 쓰던 동안 탭 클릭마다
  `_rsc=` 왕복이 돌고 서버 prefetch와 노트·전사·챗 쿼리가 다시 나갔다. 같은 화면 안의 상태는
  `history.pushState`로 내려야 한다는 규칙이 뒤늦게 붙었다.
- 도피구를 막은 대가로 hydration을 실제로 맞춰야 한다. 렌더 중 `Math.random()`·`Date.now()`·브라우저
  locale 금지, 날짜는 서비스 timezone 고정, media query는 `useSyncExternalStore`의 고정 server
  snapshot. 규칙이 문서 한 절만큼 늘었다.

## 이후

harness v001의 `architecture` 규칙이 "hydration 불일치를 가리려고 기능 전체의 SSR을 끄지 않는다"로
판정 가능하게 재기술됐고, `ssr: false`·`suppressHydrationWarning`은 이유를 주석에 남겨야 쓰는 최후
수단이 됐다. APP-191 시점 실측에서 두 안티패턴 사용은 0건이었다.
