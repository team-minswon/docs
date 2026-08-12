- 날짜: 2026-07-17 (근거: Linear 문서 「Next.js Workspace Hydration 오류 해결」 생성일)
- 상태: 뒤집힘
- 영역: web
- 관련 이슈: APP-52

## 요약

`/w/**` 워크스페이스 앱을 `dynamic(..., { ssr: false })`로 감싸 CSR로 돌린다. hydration 불일치가
반복되는데 이 화면은 SEO가 필요 없고 녹음·WebSocket·마이크 같은 브라우저 런타임 상태에 강하게
의존하며, 당시 서버 prefetch도 하고 있지 않아 SSR로 얻는 것이 없었다. `/`는 SSR, `/terms`·`/privacy`는
정적 생성을 유지한다.

## 맥락

워크스페이스 화면에서 hydration 불일치가 반복됐다. SSR과 클라이언트의 button disabled 상태가 갈리는
자리가 있었고, 인증 확인 상태·로딩 상태처럼 서버가 알 수 없는 값이 첫 렌더에 섞였다.

제약은 셋이었다. 이 화면은 로그인 뒤에만 보이므로 SEO 요구가 없다. 화면의 핵심 상태(녹음 여부, STOMP
연결, 마이크 권한)가 전부 브라우저에만 있다. 그리고 당시 서버 prefetch를 하고 있지 않아서 SSR이
내려보내는 것은 빈 껍데기였다.

## 결정

`/w/**`를 `dynamic(..., { ssr: false })`로 감싸 CSR로 전환한다. `/`는 SSR, `/terms`·`/privacy`는 정적
생성을 유지한다.

## 대안

- React Query prefetch + `dehydrate`/`HydrationBoundary`: 당시 기각. 서버 prefetch를 하고 있지
  않아서 이 경로를 쓰려면 데이터 전달 배선부터 새로 깔아야 했다.
- `suppressHydrationWarning` / 컴포넌트별 `mounted` 플래그: 우회 코드가 여러 컴포넌트로 확산된다.
  불일치가 난 자리마다 한 줄씩 붙는 형태라 어디까지 퍼졌는지 셀 수 없게 된다.

## 감수한 것

- 기각한 대안의 문을 스스로 닫았다. SSR을 끄면 서버 prefetch와 `HydrationBoundary`가 들어올 자리가
  아예 없어진다. 같은 APP-52의 작업 범위에 「서버 prefetch와 HydrationBoundary를 이용해 초기 데이터
  전달」이 이미 적혀 있었으니, 한 이슈 안에서 두 방향이 반대로 걸어간 셈이다.
- 원인을 고치지 않고 실행 지점을 옮겨 숨겼다. 어떤 값이 서버와 클라이언트에서 갈렸는지는 끝까지
  밝히지 않았다. 나중에 `docs/frontend-architecture.md`가 이것을 그대로 적었다.
  "`suppressHydrationWarning`과 `ssr: false`는 원인 해결이 아닌 escape hatch다."
- 경계가 feature 전체다. 브라우저 전용 의존은 녹음·STOMP 쪽 일부인데 `/w/**`
  아래 전부가 CSR이 된다. 서버가 그려도 되는 부분(노트 목록·워크스페이스 설정)까지 함께 내려갔다.

## 이후

**뒤집혔다.** 같은 해에 방향이 반대로 정리됐다. `docs/frontend-architecture.md`가 "`ssr: false`로 전체
feature를 감싸 hydration 문제를 숨기지 않는다. 브라우저 전용 SDK 하나처럼 더 작은 경계가 불가피할 때만
사용한다"를 명문화했고, 2026-07-26의 harness v001 규칙이 그 문장을 판정 기준으로 옮겼다.

되돌린 것은 규칙 문장이 아니라 전제였다. 서버 prefetch + `HydrationBoundary`가
`app/w/[workspaceId]/layout.tsx`와 노트 상세에 실제로 들어가면서 "서버가 내려보낼 게 없다"는 이 결정의
근거가 사라졌다.
