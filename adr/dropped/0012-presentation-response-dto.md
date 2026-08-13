- 날짜: 2026-07-11 (근거: 문서 파일명 날짜)
- 상태: 유효
- 영역: contract · server
- 관련 이슈: (번호 이전 시기)

## 요약

application의 `Result`·`Projection`과 domain 모델을 API로 직접 노출하지 않는다. 외부 계약은
presentation 계층의 `*Response` DTO가 소유하고 Controller가 application 결과를 그것으로 명시적으로
변환한다. 당시 Controller가 내부 모델을 그대로 반환하고 있어서 내부 리팩터링과 계약 변경이 구분되지
않았고, OpenAPI 어노테이션을 어디에 다는지도 이 경계 없이는 정할 수 없었다.

## 맥락

`AuthV1Controller`·`UserV1Controller`가 application의 `RefreshTokensResult`와
`CurrentUserInfoProjection`을 그대로 API 응답으로 반환하고 있었다. 즉 내부 모델을 고치면 외부 계약이
같이 움직인다. 여기에 문서를 붙이려면 `@Schema`를 달 자리가 필요한데, 내부 모델에 달면
application/domain이 springdoc에 의존하게 되어 계층 의존성이 뒤집힌다. 문서화를 시작하는 것 자체가 이
경계를 먼저 정할 것을 강제했다.

## 결정

API 요청·응답 DTO는 presentation 계층에 두고 외부 응답은 `*Response`로 명명한다. Controller가
application 결과를 presentation 응답 DTO로 명시적으로 변환한다. `RefreshTokensResponse`,
`LogoutResponse`, `CurrentUserInfoResponse`를 이 규칙으로 새로 만든다.

문서화 기술 의존성도 같은 선을 따른다. OpenAPI 어노테이션은 presentation의 Controller와 API DTO에만
쓰고 application/domain은 springdoc·Swagger에 의존하지 않는다. 이 규칙들을 `AGENTS.md` 아키텍처 규칙에
기록한다.

문서 전용 API interface나 커스텀 조합 어노테이션은 만들지 않는다. 실제 반복과 유지보수 문제가
확인되는 시점에만 추출을 검토한다.

## 대안

- application 결과를 그대로 반환(당시 현행): 내부 모델이 곧 외부 계약이 된다.
- 문서 전용 API interface + 커스텀 조합 어노테이션으로 문서 코드 분리: 반복이 확인되기 전에는 만들지
  않기로 배제.
- application/domain에 `@Schema`를 달아 한 번에 문서화: 계층 의존성이 뒤집히므로 배제.

## 감수한 것

- Controller마다 변환 코드가 하나씩 는다. 필드를 그대로 옮기는 매핑이 대부분이라 보람 없이 반복된다.
- 매핑 자체는 별도 단위 테스트를 두지 않고 API 계약 테스트에서 함께 검증하기로 해서 매핑 실수는 계약
  테스트가 있는 endpoint에서만 잡힌다.
- 같은 데이터를 나타내는 타입이 계층마다 하나씩 생긴다. `CurrentUserInfoProjection`은 Querydsl
  `@QueryProjection` 사정으로 application에 남고, `CurrentUserInfoResponse`가 그 옆에 나란히 산다.

## 이후

사흘 뒤 Swagger 자체는 걷어냈지만 이 규칙은 남았다. 제거 설계가 「`AGENTS.md`의 OpenAPI/Swagger
규칙을 제거하고, Swagger와 무관한 API DTO 계층 및 명명 규칙만 유지한다」고 못박았다. 문서화 테스트
가이드의 금지 조항 「application/domain 모델을 외부 schema로 직접 노출하지 않는다」도 여기서 이어진다.
