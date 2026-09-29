# 컨테이너에 붙은 @Valid 를 옮기면 검증이 꺼지는 것을 잡아 둔다

> 경고를 없애는 「현대화」가 경고가 가리키던 검증을 통째로 끈다. 코드를 안 바꾸고 그 사실을 검사로 못 박는다.
>
> **정정:** 이 결론은 [APP-681](../APP-681/spec.md) 에서 뒤집혔다. `-Xemit-jvm-type-annotations` 를 켜면 타입 인자로 옮겨도 검증이 돈다. 아래 「구현 기록」 참고.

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

**경고를 없애는 수정이 경고가 가리키던 검증을 없앤다.** 로그는 조용해지고 내부 콜백은 무검증이 된다. Kotlin 이 기본으로 타입 인자의 애노테이션을 바이트코드에 안 싣기 때문이다 — `-Xemit-jvm-type-annotations` 를 켜면 실린다(APP-681).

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

필드에 타입 애노테이션을 싣는 방법을 더 찾지 않는다. — 이후 APP-681 이 컴파일러 플래그로 찾아 적용했다.

같은 모양(`@field:Valid` 를 컨테이너에)이 다른 DTO 에도 있을 수 있다. 이 이슈에서는 세지 않았다.

## 검증

- 중첩 필드 위반이 `statements[0].title` 경로로 잡히는 것을 본다
- 타입 인자로 옮긴 상태에서 그 검사가 빨간 것을 본다
- `./gradlew spotlessCheck build`

## 배포 뒤 볼 것

**없다.** 프로덕션 코드는 주석만 바뀐다. `HV000271` 은 이 PR 뒤로도 났고, APP-681 배포(td:31) 뒤 0건이 됐다.

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-09-29, 250건 한도 정리).

- PR: heymoa-server #251 → dev `de609f80`. spec docs `main @ 10e0b5d`.
- **이 spec 의 결론은 [APP-681](../APP-681/spec.md) 에서 뒤집혔다.** 「옮기면 꺼진다」는 반만 맞았다. Kotlin 은 기본으로 타입 인자 위 애노테이션을 바이트코드에 안 쓰고, Hibernate Validator 는 `RuntimeVisibleTypeAnnotations` 의 `FIELD, location=[TYPE_ARGUMENT(0)]` 을 읽어 원소 검증을 정한다. `-Xemit-jvm-type-annotations` 를 켜면 그 항목이 실려 검증이 돌아온다.

| DTO 형태 | `-Xemit-jvm-type-annotations` | 안쪽 검증 (`statements[0].title`) | HV000271 |
|---|---|---|---|
| `@field:Valid val xs: List<T>` | 없음 | 잡힘 | 2건 |
| `val xs: List<@Valid T>` | 없음 | 0건 — 이 spec 이 본 것 | 0건 |
| `val xs: List<@Valid T>` | 켬 | 잡힘 | 0건 |

- 플래그만 켜고 DTO 를 안 건드린 전체 빌드는 1,727 / 0 실패였다. 같은 모양은 `src/main` 에 34자리 / 8파일이었고 거의 전부 ai→server 콜백 DTO 다. 운영 WARN 3시간 38건이 이 줄이었다.
