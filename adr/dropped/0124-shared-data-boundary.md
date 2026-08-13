- 날짜: 2026-07-26 (근거: APP-191 완료일)
- 상태: 유효
- 영역: web
- 관련 이슈: APP-191, APP-224

## 요약

조회 위젯을 공용 `<DataBoundary>`(Suspense + ErrorBoundary) 하나로 감싸 로딩은 skeleton, 실패는 인라인
재시도로 통일한다. route 레벨 경계만 있어서 위젯 하나가 실패하면 화면이 통째로 날아갔고, 약 20개 컴포넌트의
로딩·실패 처리가 제각각이었다.

## 맥락

`error.tsx`·`not-found.tsx` 같은 route 레벨 경계는 있었고 품질도 좋았다. 없는 것은 컴포넌트/데이터 경계의
Suspense·ErrorBoundary였다. Orval 생성 훅(`useQuery`)을 부르는 컴포넌트가 약 20개인데 로딩·실패 처리가
제각각이었고 `loading.tsx`가 `return null`인 곳도 있었다. skeleton 인프라는 있는데 적용이 들쭉날쭉했다.
mutation 실패는 토스트로 처리하는 경계가 이미 정립돼 있어서, 정할 것은 조회 실패 쪽이었다.

## 결정

orval에 `useSuspenseQuery` 생성을 켜고(`override.query.useSuspenseQuery`), `components/ui/data-boundary.tsx`가
`QueryErrorResetBoundary` + `react-error-boundary` + `Suspense`를 묶는다. 로딩은 skeleton fallback, 실패는
`InlineRetry`다. 약 20개 컴포넌트를 이 경계로 전환한다. 주 데이터 실패는 인라인, mutation 실패는 토스트라는
경계를 유지한다.

**예외 기준은 목록이 아니라 성질이다.** suspense와 맞지 않는 조회(폴링 `refetchInterval`, 조건부 `enabled`,
404를 빈 상태로 그리는 것처럼 실패를 정상 UI로 다루는 것)는 `useQuery`를 유지한다.

셸(사이드바·툴바 등 chrome)은 layout에서 프리페치 + `HydrationBoundary`로 즉시 렌더하고, 개별 데이터 위젯만
경계로 감싼다.

## 대안

- 컴포넌트마다 `isLoading`/`isError` 분기 — 20곳이 각자 다른 모양이 된다.
- route 레벨 경계만 유지 — 위젯 하나가 실패해도 화면 전체가 날아간다.
- 셸 전체를 Suspense 하나로 묶기 — 위젯 하나 때문에 화면이 통째로 비어 보인다.

## 감수한 것

- **Suspense 폭포가 생길 수 있다.** 서로 의존 없는 위젯이 각자 경계를 가지면 순차 로딩으로 보일 수 있고,
  이것을 막는 것은 코드가 아니라 규칙이다. 병렬 데이터는 형제 경계로 나누고 공통 데이터는 상위 프리페치로
  끌어올린다는 관례를 사람이 지켜야 한다.
- 훅이 두 벌이 된다. orval이 `useQuery`와 `useSuspenseQuery`를 함께 생성하고, 예외 기준을 성질로
  정했으니 어느 쪽을 쓸지는 컴포넌트마다 판단으로 남는다. 목록이면 늙고, 성질이면 매번 판단한다.
- `react-error-boundary` 의존성이 하나 는다.
- 약 20개를 한 번에 전환해 리뷰 단위가 커진다. 위젯군별로 커밋을 쪼개는 것으로 완화하지만, 셸과 위젯의 경계를
  어디로 볼지는 컴포넌트마다 달라서 파일별로 따로 확정해야 했다.
- 실패 표시가 위젯 안으로 들어가면서, 화면에 여러 위젯이 동시에 실패하면 인라인 재시도 버튼이 여러 개 뜬다.

## 이후

로딩·오류 배치 규칙이 harness 규칙(`rules/error-loading.md`)으로 따로 문서화됐고, 같은 주에
`global-not-found`(APP-224)가 404를 루트 레이아웃·SSR API 밖으로 뺐다.
