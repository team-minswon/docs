# 관계 사건 추가 요청 events 의 컨테이너 위 @Valid 로 다시 남는 HV000271 WARN

> server 의 관계 사건 추가 요청 `AppendRelationEventsRequest` 가 `events` 목록에 `@Valid` 를 컨테이너(List) 위에 붙여, Hibernate Validator 가 운영 로그에 deprecated 경고 HV000271 을 남겼다. APP-681 이 이미 없앤 경고가 APP-921 에서 새로 만든 DTO 한 자리로 되돌아온 것이다. `@Valid` 를 타입 인자로 옮긴다.

- 이슈: [APP-942](https://linear.app/minswon/issue/APP-942)
- 프로젝트: 없음(미분류)
- 영향받는 서비스: heymoa-server
- 계약 변경: 없음 — 애노테이션 위치만 바뀌고 요청 JSON 과 OpenAPI 는 그대로다
- 구현: heymoa-server PR #360

## 문제

2026-10-07 운영(이미지 `18e63d7e`)의 Grafana Loki 에 아래 WARN 이 두 줄 찍혔다. 호출자는 heymoa-ai(`python-httpx`)의 관계 사건 추가 요청이다.

```
HV000271: Using `@Valid` on a container (java.util.List) is deprecated. You should apply the annotation on the type argument(s). Affected element: events
```

- 위치: `AppendRelationEventsRequest` 의 `@field:NotEmpty @field:Valid val events: List<RelationEventRequest>`.
- 두 줄인 이유: Hibernate Validator 는 클래스의 검증 메타데이터를 처음 검증할 때 만들어 캐시하고, 경고는 그때 한 번 난다. 운영 ECS 태스크가 둘(ap-northeast-2a·2b)이라 배포 뒤 태스크마다 첫 요청에서 한 줄씩이다.
- 지금 영향: 경고뿐이다. deprecated 경로도 원소 안쪽까지 검증하므로 `source.revision`·`label` 등의 검증은 동작한다. 그 경로가 빠지면 안쪽 검증이 에러 없이 꺼진다.
- 되돌아온 경위: APP-681 이 `-Xemit-jvm-type-annotations` 를 켜고 컨테이너 위 `@Valid` 를 전부 `List<@Valid T>` 로 옮겼다. 그 관례는 `build.gradle.kts` 주석과 `ProjectSummaryResultRequestTest` 에만 있고, 테스트는 그 한 클래스만 검사한다. APP-921 에서 새로 만든 DTO 는 이 그물에 안 걸렸다.

## 고친 방식

- `events` 를 `@field:NotEmpty val events: List<@Valid RelationEventRequest>` 로 바꾼다. `@NotEmpty` 는 목록 자체에 거는 제약이라 필드에 남긴다. 다른 분석 결과 DTO 와 같은 표기다.
- `AppendRelationEventsRequestTest` 를 더한다. `ProjectSummaryResultRequestTest` 와 같은 두 짝이다 — 안쪽 위반을 `events[0].source.revision` 경로로 잡는지(플래그가 빠지면 실패), HV000271 이 0건인지(컨테이너 위로 되돌리면 실패). 고치기 전 코드에서 두 번째가 운영과 같은 메시지로 실패하는 것을 먼저 확인했다.

## 안 한 것

- 모든 요청 DTO 를 한 번에 검사하는 전역 테스트, `AGENTS.md` 관례 문구 — 이번 범위에서 정하지 않았다.

## 확인할 것 (배포 뒤)

이 수정이 들어간 운영 배포 뒤 관계 사건 요청이 한 번 이상 들어온 다음, Loki `{service_name="heymoa-server"} |= "HV000271"` 가 0건인지 본다. 경고가 태스크별 첫 요청에서만 나므로 요청 전에 보면 의미가 없다.

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-10-07, 250건 한도 정리).

- 구현: heymoa-server PR #360 → dev squash `c0c98a8a`. 바뀐 파일은 `AppendRelationEventsRequest.kt` 와 `AppendRelationEventsRequestTest.kt` 둘이다. 기록은 docs PR #191 이다.
- 착수 때 확인: `src/main` 에서 컨테이너 위 `@Valid` 는 이 한 자리뿐이었다.
- 시험: 고치기 전 코드에서 HV000271 시험이 운영과 같은 `Affected element: events` 로 실패하는 것을 먼저 확인했고, 고친 코드에서는 새 시험과 `InternalRelationEventControllerDocsTest` 가 통과한다. 로컬 `spotlessCheck build`(Docker JDK 25, Testcontainers) 테스트 2,923개 실패 0, PR CI 통과, codex 리뷰 지적 없음.
- 남은 것: 위 「확인할 것 (배포 뒤)」가 이슈를 닫은 2026-10-07 시점에 남아 있었다. 이 커밋이 운영에 배포되고 관계 사건 요청이 들어온 다음 Loki 가 0건인지 봐야 끝난다. 확인 결과는 기록이 없다 — 미확인.
