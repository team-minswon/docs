- 날짜: 2026-07-11 (근거: 문서 본문 §3.2·§13.2 명시. 2026-07-15 문서 §10에서 재확인)
- 상태: 유효
- 영역: contract · web
- 관련 이슈: 「번호 이전 시기」

## 요약

AsyncAPI는 계약 원본으로만 쓰고 코드 제너레이터를 붙이지 않는다. WebSocket client와 MSW handler는
명세를 보고 직접 쓰고 명세와 구현의 일치는 계약 테스트가 본다. orval과 나란히 돌릴 만큼 AsyncAPI
생성 도구가 성숙하지 않았고, 이중 파이프라인 비용이 얻는 것보다 크다고 봤다.

## 맥락

REST는 이미 `openapi3.yml` → orval로 TypeScript 모델, TanStack Query client, MSW handler, Faker가
자동 생성된다. WebSocket에 같은 자동화를 붙이려면 생성 규약도 갱신 주기도 다른 제너레이터를 하나 더
물려야 한다. 게다가 AsyncAPI 검증은 실제 서버 검증이 아니라 문서와 example의 유효성 검사일 뿐이라,
생성물이 있어도 구현 일치의 보증은 어차피 되지 않는다. 그 몫은 client/mock test와 이후 서버 계약
테스트에 남아 있었다.

## 결정

AsyncAPI에서 코드를 생성하지 않는다. WebSocket client와 MSW handler는 명세를 보고 **직접 쓴다.**
`asyncapi.yml`은 계약 원본이고, 명세와 구현의 일치는 계약 테스트가 본다.
「새로운 WebSocket code generator를 추가하지 않는다」는 2026-07-15에도 비범위로 다시 적혔다.

## 대안

- AsyncAPI 코드 생성기 도입: 도구 성숙도와 orval과의 이중 파이프라인 비용이 생긴다.

## 감수한 것

- WebSocket client와 MSW handler가 손으로 쓴 코드라, 명세를 고칠 때마다 사람이 따라가야 한다.
- 런타임 검증을 수기 `lib/transcription/protocol.ts`(Zod)가 떠맡아 같은 타입 정의가 `asyncapi.yml`과
  `protocol.ts` 두 곳에 산다.
- 드리프트를 막는 책임이 도구에서 우리가 유지하는 계약 테스트로 넘어왔다. 대조 항목에 없는 것은
  어긋나도 아무도 모른다.

## 이후

수기 `protocol.ts`가 런타임 검증의 자리가 됐고 그 드리프트는 계약 테스트가 막는 구조가 됐다
(「OpenAPI와 AsyncAPI는 외부 파일 `$ref`를 공유하지 않고, 대신 계약 테스트가 두 문서를 대조한다」).
