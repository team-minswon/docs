# 컨테이너 위 @Valid 를 타입 인자로 옮기고 HV000271 을 없앤다

> `-Xemit-jvm-type-annotations` 를 켜고 `@field:Valid val xs: List<T>` 를 `val xs: List<@Valid T>` 로 옮겨, 검증을 지키면서 요청마다 나던 HV000271 WARN 을 없앴다.

- 이슈: [APP-681](https://linear.app/minswon/issue/APP-681) (관련: [APP-677](../APP-677/spec.md))
- 프로젝트: 없음(미분류)
- 영향받는 서비스: heymoa-server
- 계약 변경: 없음
- 구현: heymoa-server PR #254 (dev `4924b38b`)

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-09-29, 250건 한도 정리).

- 증상: `src/main` 의 컨테이너 위 `@field:Valid` 34자리가 DTO 검증마다 Hibernate Validator 9 의 HV000271 WARN 을 남겼다. 운영 3시간 38건, server WARN 의 절반 이상이었다.
- 원인과 정정: APP-677 은 「타입 인자로 옮기면 검증이 꺼진다」고 보고 컨테이너 형태를 지켰다. 원인은 Kotlin 이 기본으로 타입 인자 애노테이션을 바이트코드에 안 쓰는 것이었다. 세 칸 실측표는 [APP-677 spec](../APP-677/spec.md) 의 구현 기록에 있다.
- 고친 방식: `build.gradle.kts` `freeCompilerArgs` 에 플래그를 더하고 34자리(11파일)를 옮겼다. `ProjectSummaryResultRequestTest` 는 두 짝이다 — 안쪽 위반이 `statements[0].title` 로 잡히고, HV000271 이 0건이다. 플래그가 빠지면 앞이, 컨테이너 형태로 되돌리면 뒤가 빨개진다. APP-677 이 남긴 「옮기지 마세요」 KDoc·검사 문구를 지웠다.
- 시험: 로컬 1,728 / 0, CI 초록, codex 지적 0.
- 운영 확인(td:31, 2026-09-22 21:59 KST): 개념 요약 성공(`runId=0RPNJZ4WJ8G9F`)으로 `ProjectSummaryResultRequest` 가 검증됐다. 이 DTO 는 `SUCCEEDED` 일 때만 검증된다. HV000271 은 td:29 36건, td:30 2건, td:31 0건이었다.
- 남은 것: 플래그가 프로젝트 전체의 타입 애노테이션을 바이트코드에 싣는다. 검증 애노테이션 밖의 영향은 스위트 통과 이상으로 보지 않았다.
