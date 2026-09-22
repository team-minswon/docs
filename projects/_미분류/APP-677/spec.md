# 컨테이너에 붙은 @Valid 를 옮기면 검증이 꺼지는 것을 잡아 둔다

> 경고를 없애는 「현대화」가 경고가 가리키던 검증을 통째로 끈다. 코드를 안 바꾸고 그 사실을 검사로 못 박는다.

- 이슈: [APP-677](https://linear.app/minswon/issue/APP-677)
- 프로젝트: 없음 (`_미분류`)
- 영향받는 서비스: heymoa-server
- 계약 변경: 없음
- 읽은 문서: docs `origin/main @ 0c6fe5a`

## 문제

개념 요약 콜백이 성공으로 들어올 때마다 WARN 두 줄이 남는다.

```
HV000271: Using `@Valid` on a container (java.util.List) is deprecated.
          You should apply the annotation on the type argument(s).
          Affected element: statements / sources
```

09-17 이후 개념 요약이 한 번도 성공하지 못해서(APP-672) **콜백이 성공으로 들어온 적이 없었다.** 2026-09-22 19:27 에 첫 성공이 나면서 드러났다 — trace 가 그 성공 run 과 같다.

자리는 `ProjectSummaryResultRequest` 둘이다.

```kotlin
@field:Valid val statements: List<Statement>
@field:NotEmpty @field:Valid val sources: List<Source>
```

## 결론이 뒤집혔다

Hibernate Validator 가 권하는 대로 타입 인자로 옮겨 봤다.

| 형태 | 안쪽 검증 | HV000271 |
|---|---|---|
| `@field:Valid val statements: List<Statement>` (현재) | **1건 — `statements[0].title`** | 난다 |
| `val statements: List<@Valid Statement>` (권고안) | **0건** | 안 난다 |

**경고를 없애는 수정이 경고가 가리키던 검증을 없앤다.** 로그는 조용해지고 내부 콜백은 무검증이 된다. Kotlin 이 타입 인자의 애노테이션을 필드의 제네릭 서명에 안 싣는 것으로 보인다 — Hibernate Validator 는 필드를 보므로 캐스케이드 대상을 못 찾는다.

컴파일은 통과한다. `jakarta.validation.Valid` 가 `TYPE_USE` 를 지원하기 때문이다. **실패는 런타임에 조용히 일어난다.**

## 설계

**코드를 안 바꾼다.** 경고 두 줄을 남기고 검증을 지킨다. 대신 옮기는 순간 빨개지는 검사와, 왜 안 옮기는지를 적은 주석을 남긴다.

## 검사를 둘로 나눠 쓴 덕에 잡혔다

처음에 둘을 썼다.

1. 안쪽 위반이 경로째 잡히는가
2. `HV000271` 이 안 나는가

**2번만 썼으면 수정이 초록이었고 검증이 사라진 채 배포됐을 것이다.** 1번이 빨개져서 방향이 뒤집혔다.

남기는 검사는 1번 하나다. 2번은 지웠다 — 지금은 경고가 나는 것이 정상이라 단언할 것이 아니다.

## 안 하는 것

필드에 타입 애노테이션을 싣는 방법을 더 찾지 않는다. 찾더라도 얻는 것이 경고 두 줄이라 값이 안 맞는다.

같은 모양(`@field:Valid` 를 컨테이너에)이 다른 DTO 에도 있을 수 있다. 이 이슈에서는 세지 않았다.

## 검증

- 중첩 필드 위반이 `statements[0].title` 경로로 잡히는 것을 본다
- 타입 인자로 옮긴 상태에서 그 검사가 빨간 것을 본다
- `./gradlew spotlessCheck build`

## 배포 뒤 볼 것

**없다.** 프로덕션 코드는 주석만 바뀐다. `HV000271` 은 계속 난다 — 검증을 지키는 값으로 받는다.
