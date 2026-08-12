- 날짜: 2026-07-14 (근거: 설계 문서 두 건의 파일명 날짜. 관련 이슈 APP-38은 2026-07-16 완료)
- 상태: 유효
- 영역: contract · server
- 관련 이슈: APP-38, APP-146

## 요약

컨트롤러와 DTO에 붙은 springdoc/Swagger 어노테이션은 코드가 바뀌어도 조용히 낡고 테스트가 지켜주지 않는다. 의존성과 설정, 어노테이션을 전부 제거하고, Spring REST Docs + `restdocs-api-spec` 기반 `DocsTest`가 계약을 검증하면서 `openapi3.yml`을 생성하게 했다. 어노테이션도 수기 YAML도 병행하지 않는다. 두 벌이 되면 갈라지기 때문이다.

## 맥락
springdoc/Swagger 어노테이션이 컨트롤러와 DTO에 붙어 있었다. 어노테이션 문서는 코드가 바뀌어도 조용히 낡고, 테스트가 지키지 않는다.

## 결정
springdoc 의존성과 `OpenApiConfig`, 모든 `io.swagger.v3.oas.annotations.*`, Security의 `/swagger-ui/**` permitAll을 전부 제거한다. 대신 Spring REST Docs + `restdocs-api-spec` 기반 `DocsTest`(`@WebMvcTest` + 운영 `SecurityConfig`)로 계약을 검증하고 `./gradlew clean openapi3`가 `build/api-spec/openapi3.yml`을 만든다. 빌드 산출물은 커밋하지 않는다. **Swagger 어노테이션이나 수기 OpenAPI YAML을 병행하지 않는다 — 두 벌이 되면 갈라진다.**

## 대안
- 설정으로 Swagger UI만 끄기: 코드와 의존성이 남는다.
- springdoc 의존성만 제거: 어노테이션이 컴파일되지 않는다.
- 수기 OpenAPI YAML 유지: 구현과 문서가 갈라지는 원래 문제 그대로.

## 감수한 것
- `restdocs-api-spec`이 `build/generated-snippets/`를 통째로 긁으므로 **`clean`을 빼면 삭제된 경로가 계약에 되살아난다**. 부작용까지 규약으로 안고 간다.
- 계약이 빌드 산출물이고 커밋하지 않으므로, 최신 계약을 보려면 빌드를 돌려야 하고 다른 레포는 미러를 따로 받아야 한다.
- 문서에 실릴 엔드포인트는 `DocsTest`를 쓴 만큼만 존재한다. 테스트를 안 쓰면 계약에서 조용히 빠진다.

## 이후
"문서가 테스트에 종속된다"가 이 레포의 계약 규약이 됐다. web은 이 산출물의 미러(`openapi3.yml`)를 받아 orval을 돌린다.
