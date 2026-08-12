# PRO-5 서비스 간 API 계약 수립

> **무엇을 바꾸는가**: 서비스마다 말이 다르다 → OpenAPI·AsyncAPI 계약 하나로 수렴한다

- 닿는 곳: ai · server · web
- 계약 변경: 있음 (계약 자체가 산출물이다. 루트 `asyncapi.yml` 신설, `openapi3.yml`에 `AppError`·`AppErrorDetail`·`AppErrorResponse` 추출, heymoa-ai `/internal/v1`의 `ErrorResponse{code,message}`)
- 관련 ADR: success-and-failure-response-schemas-split · openapi-from-restdocs · asyncapi-for-websocket · contract-first-docs · orval-generated-api-only · unify-note-user-type

## 왜 지금

세 레포가 동시에 움직이는데 인터페이스가 각자 코드에만 있어 한쪽이 먼저 만들면 나머지 둘이 추측으로 따라간다.
컨트롤러와 DTO에 붙은 springdoc/Swagger 어노테이션은 코드가 바뀌어도 조용히 낡고 테스트가 지켜주지 않는다.
heymoa-ai의 내부 API에는 커스텀 예외 0개, exception handler 0개라 검증 실패가 계약이 요구하는 400 + `ErrorResponse` 대신 FastAPI 기본 422 + `{"detail":[...]}`로 나간다.
`./gradlew openapi3` 산출물에는 클라이언트 생성기를 망가뜨리는 스키마가 남아 있다. 맨 `type: object` 31곳과 경로+해시로 지어진 스키마 이름 1개다. 피해는 heymoa-web의 orval 생성물에서 실제로 확인됐다.

## 시나리오

개발자는 상대 서비스의 코드를 읽는 대신 docs 레포의 `openapi3.yml`·`asyncapi.yml`을 먼저 보고 경계를 안다.
heymoa-web은 계약에서 orval로 타입과 클라이언트를 생성해 쓰고 손으로 쓴 타입을 두지 않는다.
계약과 어긋난 구현은 CI의 계약 대조 테스트에서 잡힌다.

## 흐름

heymoa-server는 Spring REST Docs + `restdocs-api-spec`의 `DocsTest`가 계약을 검증하면서 `openapi3.yml`을 생성한다.
WebSocket 구간은 생성물이 아니라 루트 `asyncapi.yml`을 원본으로 두고 presentation DTO 직렬화와 함께 검증한다.
docs 레포가 계약 원본을 들고, heymoa-web은 그 미러에서 orval로 코드를 생성한다.
heymoa-ai는 같은 계약에 자기 FastAPI 스키마와 에러 응답을 맞춘다.

## 하는 것

- OpenAPI Swagger 보강과 WebSocket AsyncAPI 도입, 서비스 간 통신 계약 문서 확립 (APP-38, APP-39, APP-66)
- heymoa-ai 내부 API의 에러 계약 — `/internal/v1` 라우터 팩토리, `ErrorResponse{code,message}`, 검증 실패를 400으로 변환, 에러 코드 상수 한 파일, `operationId`와 필드 description 보강 (APP-98, APP-99, APP-101)
- 응답 DTO의 도메인 enum 노출 정책을 저장소 전반에 결정 (APP-126)
- `openapi3.yml` 품질 교정 — `AppError` 컴포넌트 추출, 「항상 null」 필드를 `nullable` + `enum: [null]`로 표기, 누락된 `requestSchema` 이름 선언 (APP-146)과 heymoa-web 미러 갱신과 orval 재생성 (APP-147)
- 계약 파일명 갱신과 정합 테스트 복구(APP-171), 빈 전사 400의 `minItems` 정합(APP-234), CI에서 통째로 skip되던 계약 대조 테스트 복구(APP-277)

## 안 하는 것

- `nullable: false` 제거와 root `tags: []` 채우기 — diff가 수백 줄 늘어 이번 변경이 묻힌다. 별도 이슈 (APP-146)
- heymoa-web 미러 갱신과 orval 재생성은 APP-146에서 떼어 APP-147로 분리했다 — 머지 워크플로우가 다르고 생성 타입 30개 이상을 바꾸는 파괴적 변경이다
- SSE 구간의 `messageId`는 heymoa-ai가 발급하고 server 계약에 근거가 없어 그대로 뒀다 (APP-146)
- `INVALID_TRANSCRIPT` 에러 코드와 예외 계층 — 분기가 둘뿐이라 YAGNI다 (APP-98)
- web 계약 사본의 `/internal` 수동 삭제를 태그 필터로 대체하는 것은 Canceled됐다 (APP-306)
- 스칼라 배열 필드의 요소 타입·크기 제약을 계약에 못 박는 것은 Backlog로 남겼다 (APP-342)

## 다 됐다고 판단하는 기준

- heymoa-ai의 검증 실패가 계약대로 400 + `ErrorResponse{code,message}`로 나가고 진행 중 중복 요청이 분석을 두 번 돌리지 않는다.
- `openapi3.yml`에 맨 `type: object`가 남지 않고, 「항상 null」 필드가 생성 타입에서 `null`로 떨어진다.
- 경로+해시로 지어진 스키마 이름이 사라지고 선언된 이름이 쓰인다.
- 계약 대조 테스트가 CI에서 skip 없이 실제로 돈다.

## 이슈

- APP-38
- APP-39
- APP-66
- APP-98
- APP-99
- APP-101
- APP-126
- APP-146
- APP-147
- APP-171
- APP-234
- APP-277
