# 예외 핸들러의 레벨 정책과 Boot 4 기준 재설계

> 예외마다 「누가 고쳐야 하는가」로 로그 레벨과 응답 코드가 정해지고, 클라이언트 끊김·예상된 4xx·일시적 인프라 실패가 더는 ERROR 로 알람을 울리지 않는다.

- 이슈: [APP-662](https://linear.app/minswon/issue/APP-662)
- 프로젝트: 없음 (`_미분류`)
- 영향받는 서비스: heymoa-server · heymoa-web (계약 미러만)
- 계약 변경: 없음. `AppErrorType` 에 범용 코드가 늘지만 계약은 오류 코드를 enum 으로 선언하지 않고 DocsTest 가 문서화한 예시만 싣는다 — 새 코드를 문서화하지 않으므로 `openapi3-server.yml` 은 diff 0 이다
- 근거 계약·ADR: `contracts/common-conventions.md` 의 오류 봉투 규약 (`success`·`error.code`·`error.message`·`error.details`)
- 읽은 문서: docs `origin/main @ e9babd1`

## 문제

`GlobalExceptionHandler` 는 Boot 3 시절에 예외 하나가 생길 때마다 `@ExceptionHandler` 를 하나씩 더해 온 파일이다. 레벨을 정하는 원칙이 없어서 같은 성격의 실패가 자리마다 다른 레벨로 찍힌다. `#alert` 채널의 ERROR 알람(APP-651)은 이 핸들러가 ERROR 로 찍은 것을 그대로 전달하므로, 핸들러의 레벨이 곧 알람의 정확도다.

### 실측 — 30일 Loki (2026-08-23 ~ 09-22, `heymoa-server`)

ERROR 104건을 scope·예외별로 전수했다. 진짜 오류는 9/14 배포 사고(V44 데드락, 코드가 스키마보다 앞섬)와 9/18 RDS 장애 두 날에 몰려 있고, 그 밖의 날에 울린 ERROR 는 아래 세 유형이었다.

| 유형 | 건수 | 어디서 | 실체 |
|---|---|---|---|
| 클라이언트 끊김 | 2 | 캐치올 `handleException` | 동기 JSON 응답 도중 broken pipe. 응답은 200 이었고 사용자가 탭을 닫았다 |
| Hibernate 선제 ERROR | 1 | `org.hibernate.engine.jdbc.spi.SqlExceptionHelper` | 앱이 `DataIntegrityViolationException` 을 받아 판단하기 **전에** Hibernate 가 SQL 오류를 ERROR 로 찍는다. 코드에 이 예외를 정상 409 로 받는 자리가 다섯 곳인데, 그 정상 409 마다 알람이 간다 |
| 경합이 500 | 1 | 캐치올 | 같은 노트에 전사 세션 시작 두 건. `findOpenByNoteIdForUpdate` 가 둘 다 빈손이라 둘 다 INSERT, 둘째가 `uk_transcription_sessions_note_open` 위반. 409 용 `ActiveTranscriptionSessionException` 이 있는데 못 받는다 |

같은 기간 핸들러 WARN 609건 중 `InvalidRefreshTokenException` 310, `NoResourceFoundException` 118 — 만료된 토큰으로 재로그인하는 정상 흐름과 봇의 경로 스캔이 WARN 의 70% 다.

### 끊김이 Boot 4 에서 새 이름을 얻었다

Jackson 3 는 응답 스트림의 `IOException` 을 unchecked `JacksonIOException` 으로 감싸고, Spring 7 의 `AbstractJacksonHttpMessageConverter` 는 그것을 `HttpMessageNotWritableException` 으로 다시 감싼다. 바이트코드로 확인했다. 그래서 끊김이 「직렬화 실패」라는 이름으로 캐치올에 닿는다. 30일 중 `ClientAbortException` 이나 맨 `IOException` 이 ERROR 로 찍힌 적은 없고, `HttpMessageNotWritableException` 2건은 모두 Boot 4 배포(9/22) 뒤다. Jackson 2 에서 동기 경로의 끊김이 어떻게 처리됐는지는 못 박지 못했다 — 30일간 그 경로의 끊김 자체가 없었을 수도 있다.

### 받지 않는 Spring 예외가 캐치올 500 이 된다

Spring 7 `spring-web`·`spring-webmvc` 에서 `ErrorResponse` 를 구현하는 예외는 11종이다. 지금 핸들러는 그중 `MethodArgumentNotValidException`·`NoResourceFoundException`·`MissingServletRequestParameterException` 만 받는다. 잘못된 메서드(`HttpRequestMethodNotSupportedException`, 405)·지원하지 않는 Content-Type(415)·너무 큰 본문(413)·비동기 타임아웃(503)·`ResponseStatusException` 은 캐치올로 떨어져 **500 + ERROR + 스택**이 된다. 30일 실측엔 없지만 코드로 확정된 경로다.

### 매핑에서 빠진 예외가 조용히 400 이 된다

`BaseException` 하위 59개 예외의 `AppErrorType` 매핑이 핸들러의 `when` 에 있고, 빠뜨리면 `else -> BAD_REQUEST` 로 떨어진다. 아무것도 이를 알리지 않는다. 실제로 `ProjectKnowledgeTraversalInvalidException` 이 30일간 5건 찍혔는데 `when` 에 없다.

## 설계

### 원칙 — 레벨은 「누가 고쳐야 하는가」

| 누가 | 레벨 | 응답 | 해당 |
|---|---|---|---|
| 아무도. 클라이언트가 끊었다 | INFO, 스택 없음 | 아무것도 쓰지 않는다 | 끊김으로 확정되는 예외 (아래 「끊김 판정」) |
| 화면. 예상된 4xx | INFO, 스택 없음 | 매핑된 4xx | `BaseException` 4xx 매핑 · Spring `ErrorResponse` 4xx · 검증 실패 |
| 화면, 그러나 외부 연동 실패를 안고 왔다 | WARN + 스택 | 매핑된 4xx | `BaseException.logsStackTrace` 선언 |
| 인프라. 다시 하면 된다 | WARN + 스택 | 503 | `TransientDataAccessException` (락 대기·쿼리 타임아웃) · `AsyncRequestTimeoutException` |
| 화면. 다른 요청이 먼저 썼다 | WARN + 스택 | 409 | `OptimisticLockingFailureException` |
| 우리. 사람이 봐야 한다 | ERROR + 스택 | 500 | 그 밖의 전부 |

운영 로그 레벨은 `application.yml` 의 root 가 정한다. INFO 로 내려도 Loki 에는 남으므로 끊김이 갑자기 늘어나는 것(프록시 타임아웃·느린 응답)은 여전히 셀 수 있다.

### 핸들러 구조

핸들러 여섯으로 줄인다. 순서가 곧 우선순위다 — Spring 은 던진 예외 타입에 가장 가까운 핸들러를 고르므로, 넓은 타입일수록 뒤에 둔다.

| 순서 | 받는 타입 | 하는 일 |
|---|---|---|
| 1 | `BaseException` | 핸들러의 `when` 매핑으로 `AppErrorType` 을 고른다. 4xx 면 INFO, `logsStackTrace` 면 WARN + 스택, 5xx 매핑이면 WARN |
| 2 | `ErrorResponse` (Spring 인터페이스) | `getStatusCode()` 로 상태를 받고 아래 「상태 → 오류 코드」로 봉투를 만든다. 4xx INFO, 5xx WARN. 검증 실패(`MethodArgumentNotValidException`·`HandlerMethodValidationException`)도 여기로 온다 |
| 3 | `HttpMessageNotReadableException` · `TypeMismatchException` · `IllegalArgumentException` · `MultipartException` | 400 INFO. 본문 파싱 실패, 타입 불일치, 도메인 `require()`, 망가진 multipart |
| 4 | `OptimisticLockingFailureException` | 409 `CONFLICT` WARN + 스택 |
| 5 | `TransientDataAccessException` | 503 `SERVICE_UNAVAILABLE` WARN + 스택. `OptimisticLockingFailureException` 이 이 계층 아래 있으므로 4 가 먼저 잡는다 |
| 6 | `Exception` (캐치올) | **맨 앞에서** 끊김인지 본다. 참이면 INFO 한 줄(메서드·경로·맨 아래 원인 메시지) 후 응답을 쓰지 않는다. 거짓이고 `HttpMessageNotWritableException` 이면 「응답 직렬화 실패」로 ERROR. 나머지는 ERROR 500 |

기존 `handleAsyncRequestNotUsable` 은 6 의 끊김 분기에 흡수된다. 그 핸들러가 남기던 「원인이 끊김이 아니면 WARN」 판정은 유지한다 — `AsyncRequestNotUsableException` 은 `DisconnectedClientHelper` 의 타입 목록에 있어 원인을 안 봐도 참이 되므로, 캐치올은 이 타입만은 원인 사슬에 끊김 문구가 있을 때 INFO, 아니면 WARN 으로 가른다.

끊김 판정을 캐치올에 두는 이유: 끊김은 응답 형식에 따라 다른 껍데기를 입고 온다. JSON 은 `HttpMessageNotWritableException`, 바이트·문자열 응답은 Tomcat 의 `ClientAbortException`, SSE 는 `AsyncRequestNotUsableException`. 타입별 핸들러로 쪼개면 하나를 놓친다. 판정은 원인 사슬을 타는 헬퍼 하나에 맡기고 자리도 하나다.

모든 로그 줄은 같은 모양이다: 예외 단순 이름 · 응답 상태 · 요청 메서드와 경로. Loki 에서 `exception_type` 없이도 한 줄로 읽힌다.

**예외 메시지는 공통 줄에 안 싣는다.** 프레임워크 예외의 메시지는 거부된 값을 물고 온다 — 타입 변환 실패는 변환에 실패한 경로·쿼리 값을, 검증 실패는 `rejected value [...]` 를, 본문 파싱 실패는 본문 조각을 담는다. 경로 파라미터 자리에 토큰이 잘못 실려 와도 그대로 남는다(rule `logging`). 우리가 쓴 메시지(`BaseException`)만 부르는 쪽이 따로 붙이고, 스택을 다는 자리는 스택이 이미 같은 것을 담는다.

### 매핑은 핸들러에, 누락은 테스트가 막는다

예외 → `AppErrorType` 매핑은 지금처럼 핸들러의 `when` 에 둔다. `AppErrorType` 은 HTTP 상태와 화면 문구를 든 presentation 의 것이라 도메인 예외가 알면 계층이 섞인다. 사용자가 이 방식을 골랐다.

`when` 의 진짜 문제는 `else -> BAD_REQUEST` 로 조용히 떨어지는 것이다. 이것은 테스트가 막는다 — 소스를 훑어 `BaseException` 의 하위 클래스(간접 상속 포함)를 모으고, 전부 `errorType` 을 고르는 `when` 의 명시적 가지에 있는지 단언한다. `else` 도 400 이 아니라 500 + ERROR 로 바꿔, 혹시 빠져도 조용하지 않게 한다.

훑기가 놓치는 방향으로 틀리면 이 검사는 존재 이유가 없어지므로 넷을 막는다 — 주석 처리된 분기, 응답 본문을 고르는 두 번째 `when`, 한 파일의 둘째 클래스, 간접 상속. 훑기 자체가 0건이 아닌지도 단언한다.

### 상태 → 오류 코드 (Spring `ErrorResponse` 용)

Spring 이 던지는 예외엔 우리 코드가 없다. 상태 코드로 `AppErrorType` 을 고른다. `AppErrorType` 에 없는 상태는 새로 더한다 — 405·413·415·503·409 의 범용 코드. 그 밖의 4xx 는 `BAD_REQUEST`, 5xx 는 `INTERNAL_SERVER_ERROR`. 어느 상태에 어느 코드가 붙는지는 코드의 매핑 함수가 정본이다.

### Hibernate 의 선제 ERROR

`org.hibernate.engine.jdbc.spi.SqlExceptionHelper` 로거를 **prod 문서에서만 끈다**(`OFF`). SQL 오류는 예외로 앱에 올라오고 앱이 레벨을 정하므로 Hibernate 의 ERROR 줄은 중복이고, 이 한 줄이 없으면 위 핸들러를 다 고쳐도 정상 409 가 알람을 울린다.

**`WARN` 으로는 안 된다.** 로그 레벨은 문턱이라 `error(...)` 로 만든 이벤트는 그대로 나간다. 그리고 prod 에만 두는 이유는, 로컬과 검사에서는 이 로거가 실패한 SQL 을 보여주는 유일한 자리이기 때문이다.

### 제약 위반은 발생 지점이 접는다

`DataIntegrityViolationException` 을 핸들러에서 409 로 받지 않는다. 유일 제약의 경합은 그것을 예상하는 자리(초대 중복, 세션 시작)가 업무 예외로 바꾸고, 핸들러까지 온 제약 위반은 NOT NULL·외래 키처럼 우리 코드나 데이터의 결함이라 500 + ERROR 가 맞다. 범용 409 로 접으면 버그가 「다시 시도해 주세요」 뒤에 숨는다.

### 끊김 판정은 스프링 헬퍼보다 한 겹 좁다

`DisconnectedClientHelper` 는 원인 사슬 어디에든 `EOFException` 이라는 **이름**이 있으면 참이라고 한다. 제외 목록은 네 가족뿐이라, 그 밖의 예외가 그 이름을 안고 오면 서버 쪽 스트림 실패가 「클라이언트가 끊었다」로 접히고 **본문 없는 200 이 나가면서 ERROR 는 한 줄도 안 남는다.** 이 설계가 없애려는 것은 시끄러운 소음이지 조용한 삼킴이 아니다.

그래서 헬퍼가 참이라고 한 뒤에 한 번 더 본다 — 컨테이너·스프링이 끊김에만 쓰는 타입이거나, 맨 아래 원인이 끊김 문구를 달고 있을 때만 받는다.

### 전사 세션 시작 경합

`StartTranscriptionSessionService` 가 `uk_transcription_sessions_note_open` 위반을 `ActiveTranscriptionSessionException` 으로 바꿔 던진다. 핸들러 4 의 범용 409 로도 떨어지지만 화면이 아는 전용 코드(`ACTIVE_TRANSCRIPTION_SESSION`)를 준다. 제약 이름으로 가르는 방식은 이미 `ProjectAnalysisCaptureRace` 가 쓰고 있다.

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| RFC 9457 `ProblemDetail` 로 봉투 교체 (Spring 6+ `ResponseEntityExceptionHandler` 상속) | 오류 봉투는 우리가 원본인 계약이고 `openapi3-server.yml` 의 오류 응답 예시에 코드가 박혀 있고, web 이 `error.code` 로 분기한다(`proxy.ts` 의 `INVALID_REFRESH_TOKEN` 판정). 이번 목표는 레벨과 매핑이지 봉투 형식이 아니다. 봉투를 바꾸면 web 의 모든 오류 처리가 같이 움직여야 한다 |
| `HttpMessageNotWritableException` 전용 핸들러로 끊김 처리 | JSON 경로만 잡는다. 바이트·문자열 응답의 끊김은 `ClientAbortException` 이 맨몸으로 캐치올에 온다. 끊김 한 사건에 자리는 하나여야 한다 |
| 끊김을 DEBUG 로 (Spring 기본) | 운영 root 가 INFO 라 한 줄도 안 남는다. 끊김이 갑자기 늘면 프록시 타임아웃이나 느린 응답의 증상인데 아무도 못 본다 |
| 4xx 를 WARN 으로 유지 | 30일 WARN 609건 중 428건이 재로그인과 봇 스캔이다. WARN 이 정상 흐름으로 차면 진짜 WARN 이 안 보인다 |
| 예외가 `AppErrorType` 을 생성자로 든다 (한국 Spring 코드베이스의 다수 방식) | 컴파일이 누락을 막지만 도메인 예외 59개가 HTTP 상태·화면 문구를 든 presentation enum 을 알게 된다. 단일 모듈이라 당장 아프진 않으나 사용자가 계층을 지키는 쪽을 골랐다. 누락은 테스트로 같은 효과를 낸다 |
| `PessimisticLockingFailureException` 만 개별 핸들러 | Spring 의 `TransientDataAccessException` 계층이 「다시 하면 될 수 있다」를 이미 정의한다. 개별 타입을 나열하면 다음 타입이 또 캐치올로 간다 |
| Hibernate 로거를 OFF | SQL 오류 중 앱이 안 받는 것(스케줄러·이벤트 리스너 안에서 삼켜지는 것)까지 사라진다. WARN 이면 남는다 |
| 세션 시작 경합을 잠금 순서로 해결 (노트 행을 먼저 잠근다) | 이미 `requireNoteMemberForUpdate` 가 노트 행을 잠그고 있는데도 났다. 9/18 장애 중이라 재시도 폭주로 잠금이 풀린 뒤 둘째가 들어온 것으로 짐작한다 — 짐작이다. 제약 위반을 받는 쪽이 어느 경우에도 맞다 |

## 범위 밖

- `TranscriptAnalysisPublishScheduler` 의 tick 마다 ERROR + 스택 반복. 같은 모양이던 `ContextOutboxRelayScheduler` 가 9/14 에 5분간 66줄을 냈다. 핸들러 밖이라 별도 이슈
- heymoa-ai `live_dispatch.service` 의 「격리했습니다」 ERROR 반복 (30일 125건). ai 레포
- `AppResponseWriter` (Security 필터 경로의 401·403 봉투). 핸들러를 안 거치고 레벨 문제도 없다
- 알람 규칙·Slack 포맷. 파이프라인은 옳다. 입력을 고친다
- `AnalysisJobNotFoundException` 63건의 원인. 폴링이 잡 생성보다 먼저 오는 것인지 미확인

## 실패와 되돌리기

데이터를 바꾸지 않는다. 되돌리기는 이전 이미지 재배포다.

감지: 배포 뒤 24시간 `#alert` 의 ERROR 알람 수와 Loki 의 `GlobalExceptionHandler` ERROR 건수. 줄어야 한다. 늘거나 같으면 레벨 분기가 안 걸린 것이다.

수용하는 위험 하나: **INFO 로 내린 4xx 안에 진짜 버그가 숨을 수 있다.** 예를 들어 화면이 잘못된 요청을 반복해서 400 이 폭증해도 ERROR 알람은 안 울린다. 이건 레벨이 아니라 **비율**로 잡을 문제다 — 요청 메트릭의 4xx 비율 알람은 이 이슈 밖이고, 그전까지는 Loki 에서 INFO 로 셀 수 있다. 사용자가 이 위험을 받았다.

되돌릴 수 없는 지점: 없다.

## 열린 질문

- [ ] `IllegalArgumentException → 400` 을 유지할지. 도메인 `require()` 106곳이 검증으로 쓰지만 프로그래밍 오류도 같은 타입이다. 이번엔 유지하고, Loki 에서 30일간 어느 자리에서 나는지 본 뒤 정한다
- [ ] 계약 미러 순서. 새 오류 코드가 `openapi3-server.yml` enum 에 실리는 건 DocsTest 가 그 코드를 문서화할 때다. 어느 DocsTest 에 405·409·503 예시를 넣을지는 plan 이 정한다

## 성공 기준

- [ ] `./gradlew spotlessCheck build` 통과
- [ ] 실제 Tomcat 으로 동기 JSON 응답 도중 소켓을 닫으면 `GlobalExceptionHandler` 의 ERROR 가 0줄이고 INFO 한 줄에 메서드·경로·`Broken pipe` 가 있다 (MockMvc 는 소켓이 없어 못 잰다)
- [ ] getter 가 던지는 응답 객체는 여전히 ERROR + 500 이고 로그에 「직렬화」가 있다
- [ ] `InvalidRefreshTokenException` 은 INFO · 401 · `INVALID_REFRESH_TOKEN`, `OAuthExchangeException` 은 WARN + 스택
- [ ] `PUT` 을 `GET` 전용 경로에 보내면 405 이고 로그는 INFO
- [ ] `PessimisticLockingFailureException` → 503 WARN, `DataIntegrityViolationException` → 409 WARN, `OptimisticLockingFailureException` → 409 WARN
- [ ] 열린 세션 유일 제약 위반이 `flush()` 에서 터져도 409 `ACTIVE_TRANSCRIPTION_SESSION` 이고 500 이 아니다. 다른 제약이면 그대로 올린다 (동시 요청 둘을 실제로 만들 수는 없다 — 노트 행 잠금이 직렬화해서 둘째는 열린 세션을 보고 정상 409 로 간다)
- [ ] `BaseException` 의 구체 하위 클래스 전부가 핸들러 `when` 의 명시적 가지로 간다 — 클래스패스를 훑는 테스트가 통과한다
- [ ] `./gradlew clean openapi3` 결과가 기존 계약과 **diff 0** 이다 (경로 69 그대로). 새 범용 오류 코드는 DocsTest 로 문서화하지 않는다 — 계약은 DocsTest 가 문서화한 예시만 싣고 오류 코드를 enum 으로 선언하지 않으므로, 문서화하지 않는 한 계약 파일은 움직이지 않는다
- [ ] 서버 쪽 스트림 실패가 원인 사슬에 `EOFException` 을 안고 와도 끊김으로 접히지 않는다
- [ ] 공통 로그 줄에 거부된 요청 값이 안 실린다
- [ ] 배포 뒤 24시간 `#alert` ERROR 알람이 배포 전 24시간보다 적거나 같다. 같으면 원인을 Loki 로 확인해 댓글로 남긴다
