- 날짜: 2026-07-12 (근거: 문서 파일명 날짜, 본문 §8)
- 상태: 유효
- 영역: contract
- 관련 이슈: 「번호 이전 시기」

## 요약

OpenAPI와 AsyncAPI는 외부 파일 `$ref`를 공유하지 않는다. 같은 타입을 양쪽에 중복해 적고, 대신 계약
테스트가 두 문서와 수기 `protocol.ts`를 항목별로 대조한다. orval과 AsyncAPI 도구가 외부 참조를 각자
다르게 다뤄서, 중복을 줄이는 것보다 도구 호환성을 단순하게 유지하는 쪽을 골랐다.

## 맥락

REST와 WebSocket 계약이 같은 타입(TSID, `TranscriptionSessionStatus`, `AppErrorType`,
`TranscriptSegment`)을 쓴다. 그런데 두 문서를 읽는 도구가 orval과 AsyncAPI CLI로 갈려 있고 둘의 외부
참조 해석이 같다는 보장이 없다. 한쪽에서 되는 `$ref`가 다른 쪽에서 깨지면 계약 파이프라인 전체가
멈춘다. 게다가 WebSocket 런타임 검증용 수기 `protocol.ts`가 따로 있어서, `$ref`를 나눠도 세 번째 정의는
어차피 남는다.

## 결정

두 계약은 **외부 파일 `$ref`를 공유하지 않는다.** 도구 호환성을 단순하게 유지한다. 대신 계약 테스트가
다음을 비교한다 — TSID 정규식, `TranscriptionSessionStatus` enum, 공통 `AppErrorType` enum,
`TranscriptSegment` 필드와 제약, AsyncAPI example과 수기 `protocol.ts` Zod parser, 모든 operationId의
존재·고유성, YAML 중복 key.

수기 `protocol.ts`는 WebSocket 런타임 검증을 위해 남기되, **명세와 달라지면 테스트가 실패해야 한다.**

## 대안

- 공통 스키마 파일을 `$ref`로 나눈다. 도구 두 벌의 참조 해석 차이를 떠안는다.
- 중복을 그냥 둔다. 드리프트를 아무도 못 본다.

## 감수한 것

- 같은 타입이 세 곳(`openapi3.yml`·`asyncapi.yml`·`protocol.ts`)에 따로 적혀 있다. 하나를 고치면 나머지
  둘을 손으로 따라가야 한다.
- 어긋남을 잡는 것이 도구가 아니라 우리가 유지하는 계약 테스트다. 대조 항목에 없는 것은 어긋나도
  아무도 모른다. 새 공통 타입이 생기면 대조 목록에 추가하는 일이 사람 몫으로 남는다.
- 대조 코드가 두 문서의 구조에 묶여 있어, 계약 구조를 바꾸면 테스트도 함께 고쳐야 한다.

## 이후

중복을 허용하고 그 중복이 어긋나는 것만 기계가 잡는 구조가 됐다. 대조 항목 목록 자체가 「무엇이 두
문서에 걸쳐 있는지」의 색인이 된다.
