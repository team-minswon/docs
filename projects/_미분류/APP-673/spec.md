# 끄지 않아도 되는 Hibernate 로거를 끄려던 설정을 걷어낸다

> APP-662 가 prod 에서 껐다고 기록한 Hibernate 중복 ERROR 는 이름이 틀려 한 줄도 안 꺼져 있었고, 재어 보니 애초에 끌 이유도 없었다.

- 이슈: [APP-673](https://linear.app/minswon/issue/APP-673)
- 회귀 출처: [APP-662](https://linear.app/minswon/issue/APP-662)
- 프로젝트: 없음 (`_미분류`)
- 영향받는 서비스: heymoa-server
- 계약 변경: 없음
- 근거 계약·ADR: 없음
- 읽은 문서: docs `origin/main @ 4942fbe`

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

td:27(`b5e96f48`)에서 2026-09-22 17:14 KST 에 `HHH000247: ErrorCode: 0, SQLState: 40001` 이 그대로 나왔고 그 줄의 `scope_name` 이 `org.hibernate.orm.jdbc.error` 였다.

## 이름만 고치려다 전제를 쟀다

**끄는 것이 맞는지부터 확인했다.** 실제 DB 에 같은 노트의 열린 세션을 하나 더 넣어 유일 제약을 터뜨렸다.

```
WARN [org.hibernate.orm.jdbc.error] HHH000247: ErrorCode: 0, SQLState: 23505
WARN [org.hibernate.orm.jdbc.error] 배치 항목 0 insert into transcription_sessions …
```

**Hibernate 7 은 이것을 WARN 으로 찍는다. ERROR 가 아니다.** 알람은 ERROR 만 보므로 소음이 아니다.

운영 16일 로그가 같은 말을 한다.

| scope | ERROR | WARN |
|---|---|---|
| `org.hibernate.orm.jdbc.error` (Hibernate 7) | **0** | 5 |
| `org.hibernate.engine.jdbc.spi.SqlExceptionHelper` (Hibernate 6) | 1 | — |

유일한 ERROR 한 건은 9일 전 td:16 의 `duplicate key value violates unique constraint "uk_transcription_sessions_note_open"` 이고, 그때 런타임이 `OpenJDK 21.0.12` 였다. 운영 로그에 **Java 25 는 오늘 처음 나타난다.**

**ERROR 소음은 Boot 4 마이그레이션이 이미 없앴다.** APP-662 가 본 것은 Hibernate 6 의 동작이었다.

## 설계

### 이름을 고쳐 살리지 않고 줄을 걷어낸다

실패한 SQL 원문은 제약 이름이 적힌 유일한 줄이다. 진단의 시작점이라 prod 에서 살려 둔다. 끄면 그것을 영영 못 본다.

남기는 것은 **왜 안 끄는지**를 적은 주석이다. 같은 판단을 다시 하지 않게 한다.

### 전제를 검사로 못 박는다

`StartTranscriptionSessionServiceIT` 에 결정적인 검사를 둔다. 제약을 **직접** 터뜨리고 Hibernate 가 ERROR 를 내지 않는 것을 본다. Hibernate 가 다시 ERROR 로 올리면 깨지고, 그때 로거를 끌지 다시 판단한다.

레벨 조건을 `!= ERROR` 에서 `!= WARN` 으로 뒤집어 빨간 것을 확인했다. 거울이 아니다.

## 왜 세 번 미끄러졌나

| 회차 | 처방 | 왜 틀렸나 |
|---|---|---|
| 1 | 레벨을 `WARN` 으로 내린다 | 레벨은 문턱이라 `ERROR` 는 그대로 나간다 |
| 2 | 이름을 그대로 두고 `"OFF"` | 그 이름의 로거가 없다 |
| 3 | 알람 규칙에서 그 범주를 뺀다 | 애초에 `ERROR` 가 안 나서 뺄 것이 없다 |

셋 다 **확인 없이 처방을 먼저 썼다.** 설정을 쓰는 것과 그 설정이 무언가를 바꾸는 것은 다른 일이고, 「소음이 난다」는 전제 자체를 한 번도 안 쟀다.

없는 로거 이름은 어긋날 상대 파일이 없고 라이브러리가 던지지도 않는다. 「두 파일이 어긋났나」와 「라이브러리가 던지나」를 보는 검사로는 안 잡힌다. 확인하는 길은 **끈 뒤에 로그를 보는 것**뿐이었다.

## 따로 볼 것 — 기존 검사가 제약 경로를 안 지난다

`동시 생성 요청은 하나만 성공한다` 를 12회 반복해 재어 보니 **12회 전부 선검사 경로**였고 제약 경로는 0회였다. 두 요청이 직렬화돼 둘째가 조회에서 이미 열린 세션을 본다.

그래서 그 검사는 이름이 말하는 경합을 검증하지 않고, `StartTranscriptionSessionService` 의 `catch (DataIntegrityViolationException)` 블록은 **어떤 검사도 안 지난다.** 이번 검사는 제약을 직접 터뜨려 결정적이지만 그 catch 를 지나지는 않는다. 범위가 달라 이 이슈에서 다루지 않는다.

## 검증

- 제약을 실제로 터뜨려 Hibernate 가 ERROR 를 안 내는 것을 본다. 조건을 뒤집어 빨간 것도 본다
- `./gradlew spotlessCheck build`

## 배포 뒤 볼 것

동작 변화가 없다. 원래 효력이 없던 줄을 지우는 것이라 **알람이 조용해지지도, 시끄러워지지도 않는다.** 확인할 것은 `org.hibernate.orm.jdbc.error` 의 ERROR 건수가 계속 0 인지뿐이다.
