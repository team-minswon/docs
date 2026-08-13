- 날짜: 2026-07-30 (근거: harness v002 디렉터리 날짜 `harness/v002-2026-07-30/`. v001은 2026-07-26)
- 상태: 유효
- 영역: server
- 관련 이슈: APP-305, APP-357

## 요약

테스트 계층을 Docs/API/인수로 가르고 v001의 `E2eTest` 하나를 `ApiTest` + `AcceptanceTest`로 분리한다.
층이 하나뿐이라 같은 API가 여러 곳에서 반복 검증됐고, 새 테스트를 어디에 쓸지 판단이 매번 생겼다.
가르는 기준은 호출 횟수가 아니라 테스트의 주제가 API 사이의 연결인가다.

## 맥락

v001에는 `E2eTest` 하나가 있었다. 같은 API가 여러 곳에서 반복 검증되고, 새 테스트의 자리를 매번 판단해야 했다.
`@SpringBootTest` 컨텍스트 하나는 JPA·Flyway·Security·WebSocket을 전부 올리는 완전한 기동이다. 그래서 층을
늘리면서 애노테이션을 새로 다는 순간 컨텍스트 캐시 키가 갈라져 기동이 그만큼 늘어난다는 제약이 함께 있었다.

## 결정

- 접미어로 층을 고정한다: 단위 `Test` · 통합 `IT` · API `ApiTest`(`AbstractApiTest`) ·
  인수 `AcceptanceTest`(`AbstractAcceptanceTest`). `*IntegrationTest`·`*Spec`·축약형을 쓰지 않는다.
- 목적으로 가른다. Docs는 문서(OpenAPI 스니펫)를 만들고, API는 API 하나를 진입부터 DB까지,
  인수는 여러 API를 엮은 흐름이다. 기준은 호출 횟수가 아니라 테스트의 주제가 API 사이의 연결인가다.
- 인수 테스트는 `*Steps` 컴포넌트의 한글 메서드를 나열해 문장으로 읽히게 쓴다. 준비(`~를 만든다` = DB 직접 저장)와
  실행(`~한다` = HTTP 호출)을 이름으로 가른다.
- `AbstractAcceptanceTest`는 `AbstractApiTest`를 **상속**한다 — 애노테이션을 새로 달면 컨텍스트 캐시 키가
  갈라져 컨텍스트가 한 벌 더 뜬다. 같은 이유로 `@DynamicPropertySource`·`@MockkBean`을 남발하지 않는다.
- `@DisplayName` 대신 Kotlin backtick 한글 메서드명을 쓴다.
- `IT`는 "느린 것"이지 "`AbstractIntegrationTest`를 상속한 것"이 아니다 — 소켓만 쓰고 DB가 필요 없으면
  기반 클래스 없이 `IT`다.

## 대안

- **`E2eTest` 하나 유지(v001)** — 같은 API를 세 곳에서 보게 된다.
- **층마다 별도 기반 클래스 신설** — 애노테이션이 갈리면서 컨텍스트가 층 수만큼 뜬다.
- **호출 횟수로 가르기** — 같은 엔드포인트를 값만 바꿔 여러 번 부르는 검증까지 인수 테스트로 밀려난다.

## 감수한 것

- 층이 넷이라 "어디에 쓰나"가 여전히 판단으로 남는다. 기준을 "주제가 API 사이의 연결인가"로 적었지만
  기계적으로 판정할 수 있는 규칙이 아니고, 잘못 고른 것을 잡아주는 검사도 없다.
- 한글 식별자를 쓰려고 ktlint `function-naming`·`property-naming`(그리고 `support/acceptance/`의 `class-naming`)을
  두 디렉터리에서 껐다. 린터 예외가 규약의 일부가 됐고, 그 예외가 다른 곳으로 새지 않게 하는 것은 사람이 지킨다.
- 컨텍스트를 안 가르려고 상속으로 묶었으니, 인수 테스트에만 필요한 설정을 붙일 자리가 없다.
  `@DynamicPropertySource`·`@MockkBean`이 사실상 봉인되고, 정말 필요한 자리에서도 비용을 먼저 따져야 한다.
- 이름 규약이 늘어 기존 `*IntegrationTest`·`*Spec` 파일이 전부 개명 대상이 됐다.
- 컨텍스트가 몇 벌 뜨는지는 실행 로그의 `HikariPool-N`을 사람이 세는 것이 전부다. 숫자를 문서에 안 적기로 했으니
  회귀를 자동으로 막는 장치가 없고, 늘어난 것을 알아채는 것도 사람이다.

## 이후

컨텍스트 수를 `HikariPool-N`으로 세는 관행이 함께 규약이 됐다(숫자는 적지 않는다. 적는 순간 낡는다).
STOMP 배관은 `support/stomp/`에 한 벌만 두고 `ApiTest`와 인수 테스트가 공유한다. APP-357이 이 계층 규약에
맞춰 중복 컨텍스트·죽은 테스트·fixture 복붙을 정리했다.
