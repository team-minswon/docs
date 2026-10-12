# 대기·간격·시한은 Properties 로 받는 규약

> 대기·간격·시한을 코드에 박으면 테스트에서 줄일 수 없다. [APP-809](../APP-809/spec.md) 의 판정을 server 규칙 문서에 한 절로 남겼다.

- 이슈: [APP-810](https://linear.app/minswon/issue/APP-810)
- 프로젝트: 없음(미분류)
- 영향받는 서비스: heymoa-server (문서만, 운영·테스트 코드는 그대로)
- 계약 변경: 없음
- 구현: heymoa-server PR #320
- 근거: [APP-809 spec](../APP-809/spec.md) 「가상 시간으로 처리할 수 있나」 절

## 결정

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-10-08, 250건 한도 정리).

- `harness/rules/architecture.md` 에 「대기·간격·시한은 Properties 로 받는다」 절을 더했다.
  - 시한은 코드에 박지 않고 `Properties` 로 받는다. 줄일 때는 값끼리의 비율을 지킨다.
  - 기다림을 `Waiter`·`Sleeper` 로 감싸 가상 시간으로 돌리지 않는다. 실제 스레드와 `CountDownLatch` 가 섞이면 가상 시간이 결정적이지 않고, 비동기 경로가 늘 때마다 주입을 지켜야 하는 부담만 남는다.
  - 예외는 테스트 스레드가 기다리지 않는 fire-and-forget 닫기와, 조건이 차면 즉시 빠지는 짧은 폴링 상수다.
- 선택 이유: 대기의 대부분이 이미 `TranscriptionProperties` 로 들어오는 설정 이음매가 작동한다.
- `Waiter` 를 도입하지 않은 판단은 구조에서 나온 것이며 가상 시간 구현을 시범해 본 결과가 아니다(추정).
- 기존 `CLOSE_GRACE`(500ms, 가상 스레드 fire-and-forget)와 `ORIGIN_POLL_MILLIS`(20ms, 조건 만족 시 즉시 빠짐)는 테스트 시간에 영향이 없어 설정으로 옮기지 않았다.
- 문서 한 파일이라 로컬 빌드는 생략했고, 병합 시점에 CI 는 대기 중이었다.
