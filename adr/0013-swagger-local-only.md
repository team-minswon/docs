- 날짜: 2026-07-11 (근거: 문서 파일명 날짜)
- 상태: 뒤집힘
- 영역: contract · server
- 관련 이슈: (번호 이전 시기)

## 요약

Swagger UI와 OpenAPI endpoint를 local에서만 켜고 production에서는 접근 제어가 아니라 **endpoint
미등록**으로 막는다. 인증은 Swagger UI가 흉내내지 않고 실제 로그인으로 생긴 HttpOnly 쿠키와 운영
`SecurityFilterChain`이 처리한다. 문서를 production에 열면 내부 계약이 그대로 공개되고, 경로 인가 한
겹보다 endpoint가 아예 없는 쪽이 강하다고 봤다.

## 맥락

서버에 처음으로 API 문서를 붙이는 시점이고 Controller는 `AuthV1Controller`·`UserV1Controller` 두
개뿐이었다. 인증이 HttpOnly 쿠키라 Swagger UI의 Authorize 입력창으로는 만들 수 없다. UI가 쿠키를
생성하는 흐름은 애초에 불가능했다. 라이브러리 선택도 강제됐다: 프로젝트가 Spring Boot 3.5 계열이라
springdoc 3.x(Spring Boot 4 계열)를 쓸 수 없어 2.x 중 맞는 버전으로 고정해야 했다.

## 결정

`org.springdoc:springdoc-openapi-starter-webmvc-ui` 2.8.17을 쓴다(Spring Boot 3.5 계열에 맞춘 고정.
springdoc 3.x는 Spring Boot 4 계열이라 쓰지 않는다).

`application-local.yml`에서만 `api-docs`와 `swagger-ui`를 켜고 `application-prod.yml`에서는 둘 다
`enabled: false`로 둔다. 「production에서는 접근 제어에만 의존하지 않고 OpenAPI와 Swagger UI endpoint가
등록되지 않도록 한다」. Security의 `/swagger-ui/**`, `/v3/api-docs/**` permitAll도 local 설정에만 둔다.

인증은 Swagger UI가 흉내내지 않는다. 사용자가 local 앱에서 Google 로그인을 마치면 브라우저가 같은
origin의 쿠키를 자동 첨부하고 실제 `SecurityFilterChain`이 검증한다. `accessCookie`(apiKey / cookie /
`access_token`) security scheme은 이 API가 쿠키 인증을 요구한다는 계약 표현일 뿐, 쿠키를 Swagger UI가
생성한다는 뜻은 아니다.

## 대안

- production에도 문서를 제공하고 문서 전용 인증을 두기: 범위 밖으로 명시 배제.
- 경로 인가(접근 제어)만으로 production을 막기: endpoint 미등록보다 약하다고 보고 배제.
- Swagger UI 안에서 Google OAuth2 로그인 흐름을 지원: HttpOnly 쿠키를 UI가 만들 수 없어 배제.

## 감수한 것

- production과 staging에서는 아무도 문서를 볼 수 없다. 계약을 확인하려면 로컬에 서버를 띄울 수 있는
  사람이어야 한다.
- 설정이 환경별로 갈린다. `application-local.yml`·`application-prod.yml`과 Security permitAll 목록을
  각각 관리해야 하고 production이 실제로 막고 있는지를 테스트로 따로 확인해야 한다.
- 문서의 정확도가 사람이 Controller와 DTO에 붙이는 어노테이션에 달려 있다. 실제 동작과 어긋나도 무엇도
  실패하지 않는다. 이 점이 사흘 뒤 이 결정을 통째로 뒤집는 이유가 됐다.
- Swagger UI를 쓰려면 먼저 local 앱에서 Google 로그인을 마쳐야 해서 문서 열람에 로그인이 선행 조건이 된다.

## 이후

**뒤집혔다.** 사흘 뒤 「REST 계약은 손으로 쓰지 않는다 — Swagger/springdoc을 걷어내고 문서화 테스트
산출물에서 OpenAPI를 생성한다」가 의존성, 설정, `OpenApiConfig`, 어노테이션, Security 예외, 전용 테스트를
한꺼번에 제거했다. 그 설계는 세 가지 선택지(설정으로 UI만 끄기 / 의존성만 제거 / 완전 제거)를 놓고 완전
제거를 골랐다.

살아남은 것은 `accessCookie` scheme 정의다. REST Docs 파이프라인에서 `restdocs-api-spec`이 쿠키를
인식하지 못해 같은 정의를 정규화 단계가 다시 주입한다.
