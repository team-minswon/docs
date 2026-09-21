# Java 25 · Spring Boot 4 마이그레이션

> 지원이 끝난 Boot 3.5 에서 4.1 로 옮겨, 보안 수정을 다시 OSS 로 받는다. 같이 딸려 오는 조용한 동작 변경 다섯을 막는다.

- 이슈: [APP-659](https://linear.app/minswon/issue/APP-659)
- 프로젝트: 없음 (미분류)
- 영향받는 서비스: heymoa-server
- 계약 변경: 의미 변경 없음. `contracts/specs/openapi3-server.yml` 은 **스키마 순서만** 바뀐다 (아래 「계약 순서 고정」)
- 근거 계약·ADR: 없음
- 읽은 문서: docs `origin/main @ cae978d`

## 문제

Spring Boot 3.5 는 OSS 지원이 끝났고, 이 저장소는 그 **마지막 릴리스** `3.5.16` 에 있다. 앞으로 나오는 보안 수정은 OSS 로 오지 않는다.

Spring Security 가 그 구조를 그대로 보여 준다. CVE-2026-47842 의 수정판은 **7.1.1(OSS)** 과 **6.5.12(Enterprise 전용)** 둘인데, 6.5.x 를 OSS 로 쓰는 쪽에는 후자가 닿지 않는다. 그 CVE 자체는 해당 없다 — 결정적 AES/CBC + null IV 문제이고 이 저장소는 GCM + 랜덤 IV 다(양쪽 바이트코드에서 `secureRandom(16)` 확인, 같은 평문을 두 번 암호화해 서로 다른 암호문임도 확인). 해당 없음과 별개로 **OSS 로 보안 수정을 받는 경로가 7.x 뿐**이라는 사실이 남는다.

### 이관이 데려오는 조용한 동작 변경

컴파일도 기존 검사도 잡지 못한 채 통과한 것이 다섯이다. 이것이 이 이관의 실제 위험이다.

| 무엇 | 증상 | 무엇이 잡았나 |
|---|---|---|
| 나가는 HTTP 구현 교체 | AWS SDK 가 클래스패스에 있다는 이유만으로 구현이 갈아타면서 **타임아웃 설정이 유실**된다 | 소켓을 열어 직접 잼 |
| `spring.http.client`(단수) | Boot 4 에 **바인딩 대상이 없다.** deprecated 가 아니라 먹지 않는다 — 메타데이터의 `deprecation.replacement` 는 `spring-boot-properties-migrator` 가 있을 때만 런타임에 치환되고, 이 저장소는 쓰지 않는다 | Boot 자신의 마이그레이터를 붙여 봄 |
| Jackson 3 생성자 정렬 | `SORT_CREATOR_PROPERTIES_FIRST` 가 기본 켜짐이고 Kotlin data class 는 **모든 속성이 생성자 속성**이라, 알파벳 정렬을 켜 둔 채로 선언 순서가 나간다 → **해시가 조용히 달라진다** | 고정 해시 검사를 새로 세움 |
| `JsonNode.map()` | Jackson 3 가 같은 이름의 멤버 함수를 넣어 Kotlin 확장 함수를 가린다 | 컴파일은 통과, 동작이 달라짐 |
| `NullNode.asText()` | `"null"` → `""` | 〃 |

앞의 셋은 **컴파일·검사·경고를 전부 통과한 채로 지나간다.**

### 실측으로 닫은 것

| | 결과 |
|---|---|
| 계약 동등성 | `clean openapi3` 재생성 후 정규화 비교 — **스키마 103개의 이름과 내용, paths 전부 동일**(순서만 고정됨) |
| Flyway 11 → 12 | 운영과 같은 선행 스키마에 적용 — 받아들인다 |
| Hibernate 7 스키마 검증 | 통과 |
| Security 7 의 PathPattern 전환 | 트래버설·`%2e%2e`·이중 슬래시·matrix 파라미터 등 **20/20 응답 코드 동일** |
| 빈 등록 | 자체 빈 **325개 양쪽 동일** |
| `@Scheduled` 등록 | **8개 → 8개, 이름까지 동일** |
| 자동설정 | 155 → 146, 차이는 전부 개명·분해로 설명됨 |
| JVM 인체공학 | 1 vCPU / 4 GiB 에서 SerialGC·MaxHeapSize·MaxRAMPercentage 동일 |
| 연동 토큰 암호문 | 6.5.11 ↔ 7.1.1 양방향 복호 성공 (암호기 교체 **전** 기준) |
| 도커 실기동 | 운영 이미지로 기동·헬스체크 통과 |

## 설계

### 툴체인과 프레임워크

Java 21 → 25, Boot 3.5.16 → 4.1.1. 버전은 `build.gradle.kts` 가 정본이고 여기 옮겨 적지 않는다.

Boot 4 의 모듈 분할을 따라 스타터 셋을 개명한다 — `web` → `webmvc`, `oauth2-client` → `security-oauth2-client`, `oauth2-resource-server` → `security-oauth2-resource-server`. `RestClient` 가 web 스타터에서 빠져 `restclient` 스타터를 더한다.

`hypersistence-utils` 는 Hibernate 7 에 맞춰 `-73` 모듈을 쓴다.

### 나가는 HTTP 구현 고정

구현을 자동 선택에 맡기지 않고 JDK `HttpClient` 로 못박는다. 자동 선택은 클래스패스 구성이 바뀌면 조용히 갈아타고, 갈아탈 때 타임아웃 설정을 가져가지 않는다. 설정 키는 `spring.http.clients`(복수)를 쓴다.

### JSON 매핑

Jackson 2 → 3(`tools.jackson`). outbox payload 는 `@Type(JsonType::class)` 에서 Hibernate 네이티브 `@JdbcTypeCode(SqlTypes.JSON)` 으로 옮긴다 — 이 저장소가 이미 다른 7곳에서 쓰던 방식이고, 컬럼 정의(`jsonb`)가 그대로라 마이그레이션이 필요 없다.

해시를 내는 매퍼는 `SORT_CREATOR_PROPERTIES_FIRST` 를 명시적으로 끈다. 기대 해시는 **Jackson 2 판에서 뽑아** 검사에 고정한다 — 구현을 보고 적으면 거울이 되어 정렬이 꺼진 채로도 초록이 된다.

### 계약 순서 고정

Jackson 3 는 일반 Java 빈을 알파벳순으로 내고 Jackson 2 는 선언 순서였다. 이 차이가 드러낸 것은 **계약 생성이 스키마 순서를 고정하고 있지 않았다**는 사실이다 — 무관한 변경에도 미러 diff 가 요동칠 수 있는 자리였다.

생성 쪽에서 이름순으로 고정한다. 그래서 이번 미러 갱신은 **순서만** 바뀐다. `openapi`·`info`·`servers`·`tags`·`paths` 는 완전히 같고, `components.schemas` 는 **103개의 이름 집합과 각 내용이 전부 동일**하다 — 파싱해서 정규화 비교로 확인했다.

### 연동 토큰 암호기

`Encryptors.delux()` 가 Security 7 에서 deprecated 됐다. `AesGcmBytesEncryptor` + hex 인코딩으로 옮긴다. 칼럼에 들어가는 모양(hex 문자열)과 길이는 옛것과 같다.

**키 유도가 달라 옛 암호문과 호환되지 않는다.** 그래서 운영 `tool_connections` 를 비우고 배포하며, 사용자는 재연동한다. 만료 처리나 상태 칼럼으로는 대신할 수 없다 — 토큰 조회가 만료 판정 직후 refresh 암호문을 복호하고, 만료 시각이 비어 있는 행은 만료 판정 자체를 타지 않으며, 상태 칼럼은 존재하지 않는다(연동 여부는 행 존재로 판정한다). 행을 지우면 코드가 이미 정상 경로로 다루는 「미연동」 상태가 된다.

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| Boot 4 만 올리고 Java 21 유지 | Boot 4 가 Java 17+ 라 기술적으로는 가능하다. 다만 지원 기한을 한 번에 사는 것이 목적이고, 두 번 나눠 올리면 같은 회귀 검증을 두 번 한다 |
| Java 25 만 올리고 Boot 3.5 유지 | 보안 수정 경로가 안 열린다. 문제가 기한이지 성능이 아니다 |
| `Encryptors.delux()` 를 그대로 둔다 | deprecated 경고가 남고, 이 이관의 성공 기준이 경고 0건이다. 다음 메이저에 제거되면 같은 결정을 더 나쁜 시점에 하게 된다 |
| 암호기를 먼저 배포하고 Boot 4 를 나중에 | `AesGcmBytesEncryptor` 가 **Security 7 에만 있다.** 6.5.11 에 있는 것은 BouncyCastle 을 요구하는 별개 클래스다. 분리가 불가능하다 |
| `tool_connections` 를 만료 처리만 한다 | 위 「연동 토큰 암호기」에 적은 세 이유로 동작하지 않는다 |
| Jackson 2 를 런타임에 공존시킨다 | Boot 4 가 `jackson-2-bom` 도 관리해서 가능하다. 다만 의존이 하나 늘고, 네이티브 JSON 매핑이 이 저장소의 기존 방식과 같아진다 |
| okhttp 를 별도 이슈로 뺀다 | 버전만 올려도 **변경 0건으로 컴파일된다.** 5.5.0 의 `mockwebserver` 가 옛 API 를 호환 계층으로 유지한다. 나눌 이유가 사라졌다 |

## 범위 밖

배포 뒤 관측하고 필요하면 별도 이슈로 연다.

- **Hibernate 7 이 생성하는 SQL 의 성능.** 정확성은 결과를 단언하는 DAO 통합 검사가 확인했다. 남은 것은 불필요한 조인과 N+1 이고 그건 SQL 을 눈으로 봐야 한다
- **HikariCP 6.3.3 → 7.0.2 의 운영 거동.** 메이저가 올라갔는데 BOM 대조에서는 안 보였다 — 실행 jar 를 열어서야 나왔다. 실기동은 정상이었다
- **Redis 스팬 소실.** OTel 의 `lettuce-5.1` 계측이 Lettuce 7.5 에 붙지 않고, 에이전트를 올려도 고쳐지지 않는다. 업스트림에 대체가 아직 없다. 지금도 고아 트레이스라 실제 손실은 작지만, 트래픽 있는 상태에서는 재지 않았다
- **선언형 HTTP 클라이언트 전환**(`@ImportHttpServices`)과 **Compact Object Headers**·**AOT 캐시**. 지금 동작에 필요하지 않다
- Gradle·spotless 패치 버전

## 실패와 되돌리기

### 감지

배포 직후 `actuator/health` 와 태스크 기동으로 기동 실패를 본다. 계약 회귀는 `clean openapi3` diff 가 CI 에서 막는다.

### 되돌리기 비용 — 한 방향이다

| | |
|---|---|
| **JVM 단독 롤백이 없다** | 산출물이 class file major 69 라 JDK 21 에서 즉사한다. 되돌리기는 이미지 태그로만 가능하다 |
| **암호문이 되돌아오지 않는다** | 새 앱에서 재연동해 생긴 암호문을 Boot 3.5 는 읽지 못한다. 롤백하면 `tool_connections` 를 다시 비우고 다시 재연동해야 한다 |

### 수용한 위험

사용자가 확인한 결정이다.

- **연동 재설정을 감수한다.** 대상은 4행(GITHUB 2 · LINEAR 2)이고 전부 같은 사용자의 워크스페이스 둘이며, LINEAR 둘은 이미 만료 상태였다. 삭제 전 `--column-inserts` 덤프를 떴다
- **남은 행이 있어도 오염되지 않는다.** 옛 암호문을 새 암호기에 넣으면 GCM 인증 태그가 어긋나 예외가 난다. 쓰레기 평문이 나오지 않는다. 검사가 이 성질을 단언한다
- **비우기와 배포 사이에 창이 열린다.** 그 사이에 연동한 사용자는 한 번 더 해야 한다

## 열린 질문

- [ ] CI 가 JDK 25 에서 한 번도 돌지 않았다. 이 워크플로는 이미지 빌드와 ECR push 까지 하므로 **첫 push 가 곧 시험**이다
- [ ] Loki 파싱이 Logback 의 UTF-8 기본값과 맞는지는 배포 뒤 로그를 봐야 안다

## 성공 기준

- [ ] `./gradlew spotlessCheck build` 통과
- [ ] deprecation 경고 0건. `--rerun-tasks` 로 확인한다 — 증분 컴파일은 경고를 숨긴다
- [ ] `./gradlew clean openapi3` 결과가 미러와 **순서 외 차이 없음** — 정규화 비교로 판정한다
- [ ] 배포 뒤 `actuator/health` 통과, 서비스 태스크가 목표 수만큼 RUNNING
- [ ] 배포 뒤 5xx 와 ERROR 로그가 배포 전 수준을 넘지 않음
- [ ] 도구 연동 재연결이 동작하고 새 암호문으로 저장됨
