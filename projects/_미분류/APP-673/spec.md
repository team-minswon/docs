# Hibernate 로거 범주 이름을 정정하고 상수로 못 박는다

> APP-662 가 prod 에서 껐다고 기록한 Hibernate 중복 ERROR 가 실제로는 한 줄도 안 꺼져 있었고, 이름을 고쳐 정말로 꺼지게 한다.

- 이슈: [APP-673](https://linear.app/minswon/issue/APP-673)
- 회귀 출처: [APP-662](https://linear.app/minswon/issue/APP-662)
- 프로젝트: 없음 (`_미분류`)
- 영향받는 서비스: heymoa-server
- 계약 변경: 없음
- 근거 계약·ADR: 없음
- 읽은 문서: docs `origin/main @ e985fd4`

## 문제

APP-662 는 「Hibernate 가 앱보다 먼저 찍는 ERROR 가 중복이고, 정상 409 로 접는 제약 위반까지 알람으로 만든다」고 판정하고 prod 문서에서 그 로거를 껐다.

```yaml
org.hibernate.engine.jdbc.spi.SqlExceptionHelper: "OFF"
```

**그 이름이 Hibernate 7 에 존재하지 않는다.** `hibernate-core-7.4.5.Final.jar` 를 풀어 보면 그 문자열이 하나도 없다. 실제 범주는 `org.hibernate.orm.jdbc.error` 이고, `org.hibernate.engine.jdbc.spi.SQLExceptionLogging` 이 공개 상수로 내놓는다.

```java
public static final String ERROR_NAME = "org.hibernate.orm.jdbc.error";
public static final String WARN_NAME  = "org.hibernate.orm.jdbc.warn";
```

logback 은 **없는 로거 이름 설정을 조용히 무시한다.** 예외도 경고도 없다. 그래서 컴파일·검사·기동이 전부 통과한 채로 아무 일도 안 일어났다.

### 운영에서 확인했다

td:27(`b5e96f48`)에서 2026-09-22 17:14 KST 에 이 줄이 그대로 나왔다.

```
WARN HHH000247: ErrorCode: 0, SQLState: 40001
```

그 로그의 `scope_name` 이 `org.hibernate.orm.jdbc.error` 였다. 설정이 가리킨 이름과 다르다.

### 같은 블록 안에 증거가 있었다

```
536:    org.hibernate.orm.jdbc.bind: INFO                        ← 새 체계
544:    org.hibernate.engine.jdbc.spi.SqlExceptionHelper: "OFF"  ← 옛 체계
```

한 블록 안에서 두 체계가 섞여 있었다. 536 줄은 이미 Hibernate 6 의 새 범주 체계로 적혀 있는데 544 줄만 옛 이름이었다.

### 같은 자리에서 두 번 미끄러졌다

APP-662 는 이 로거를 두고 두 번 틀렸다.

| 회차 | 처방 | 왜 무효였나 |
|---|---|---|
| 1 | 레벨을 `WARN` 으로 내린다 | 레벨은 문턱이라 `ERROR` 는 그대로 나간다 |
| 2 | 이름을 그대로 두고 `"OFF"` | 그 이름의 로거가 없다 |

공통점은 **끈 뒤에 실제로 사라졌는지 로그를 안 봤다**는 것이다. 설정을 쓰는 것과 그 설정이 무언가를 바꾸는 것은 다른 일이다.

## 설계

### 이름만 고친다

APP-662 의 판정(prod 에서 끈다)은 그대로 둔다. 바뀌는 것은 키 하나다.

```yaml
org.hibernate.orm.jdbc.error: "OFF"
```

`local`·`test` 에는 두지 않는다. 그 환경에서는 이 로거가 실패한 SQL 을 보여주는 유일한 자리다.

### `OFF` 를 유지하는 근거

레벨은 문턱이라 「`WARN` 은 두고 `ERROR` 만 끄기」가 안 된다. 둘 중 하나다.

| 선택 | 얻는 것 | 잃는 것 |
|---|---|---|
| `OFF` | 정상 409 마다 Slack 이 안 울린다 | `SQLState` 숫자 |
| 그대로 | `SQLState` 가 보인다 | 정상 409 가 사람을 부른다 |

앱이 락 경합을 스스로 남긴다 — `ProjectAnalysisCaptureRetry` 와 `ApproveMeetingReviewService` 의 재시도 `WARN`, 그리고 APP-662 가 넣은 `handleTransient` 의 `WARN`+스택이다. **이번 진단도 앱의 「프로젝트 요약 접수 경합 재시도: reason=CannotAcquireLockException」 줄에서 나왔지 Hibernate 줄에서 나오지 않았다.**

### 상수와 대조하는 검사를 붙인다

이름을 테스트에 박으면 같은 실수를 테스트에도 한 번 더 한다. Hibernate 에서 읽어 온다.

```kotlin
prod["logging.level.${SQLExceptionLogging.ERROR_NAME}"] shouldBe "OFF"
```

**두 출처를 비교하는 검사다.** yaml 값을 되읽는 거울이 아니고, Hibernate 가 범주를 또 바꾸면 깨진다.

### 검사의 한계를 좁게 남긴다

처음에 「prod 의 `org.hibernate*` 키는 전부 `org.hibernate.orm.` 으로 시작해야 한다」를 같이 썼다가 버렸다. `org.hibernate.SQL` 이 **실재하는 범주**라(`SqlStatementLogger` 가 쓴다) 그 규칙이 틀렸다. 남은 두 키는 공개 상수가 없어 같은 방식으로 못 묶는다. 이 검사는 `ERROR_NAME` 하나만 지킨다.

## 왜 기존 관문이 못 잡았나

없는 로거 이름은 **어긋날 상대 파일이 없고 라이브러리가 던지지도 않는다.** 「두 파일이 어긋났나」와 「라이브러리가 던지나」를 보는 검사로는 잡히지 않는다. `logging.level.*` 의 키가 실제 로거를 가리키는지 일반적으로 보려면 클래스패스를 뒤져야 한다.

`SQLExceptionLogging` 이 이름을 공개 상수로 내놓는 덕에 이번에는 대조할 상대가 생겼다. 상수가 없는 범주는 여전히 같은 방식으로 죽을 수 있다.

## 검증

- 검사를 먼저 쓰고 빨간 것을 눈으로 본다 — `Expected "OFF" but actual was null`
- `./gradlew spotlessCheck build`

## 배포 뒤 볼 것

```
{service_name="heymoa-server"} |= "HHH000247"
```

배포 후 이 질의가 비어야 한다. **안 비면 이름이 또 틀린 것이고, 그때는 로그의 `scope_name` 을 먼저 읽는다.** 이번에 그렇게 찾았다.
