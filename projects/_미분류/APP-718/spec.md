# CI 에서 테스트를 잠깐 빼고 bootJar 만 돌린다

> gorae(self-hosted, 2코어)에서 server CI 한 판이 12분 37초로 PR·배포가 밀려, 저장소 변수 `CI_TESTS` 가 `true` 일 때만 테스트를 돌게 했다. 임시 조치다.

- 이슈: [APP-718](https://linear.app/minswon/issue/APP-718) (관련: [APP-717](../APP-717/spec.md) · [APP-745](../APP-745/spec.md))
- 프로젝트: 없음(미분류)
- 영향받는 서비스: heymoa-server
- 계약 변경: 없음
- 구현: heymoa-server PR #272 (dev `c09d9d32`)

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-09-29, 250건 한도 정리).

- 배경: gorae 로 옮긴 뒤 server CI 12분 37초(호스티드 약 9분 40초). 대부분 `./gradlew build` 안의 테스트였다. 로컬 전체는 2,003건 3.8분이었다. 사용자 결정(2026-09-27)으로 속도를 되찾을 때까지 테스트를 뺐다.
- 고친 방식: `CI_TESTS=true` 면 `build`(테스트 포함), 비었으면 `bootJar` 만. 테스트 결과·커버리지 단계도 같은 조건. `spotlessCheck`·마이그레이션 번호 검사는 그대로.
- 결과: #272 자신의 CI 가 gorae 에서 2분 43초, 결과·커버리지 단계 skipped.
- 감수한 것: 빨간 테스트인 커밋도 이미지가 된다(`image` 잡의 `needs: build` 가 테스트를 안 지킨다). 머지 전 로컬 `./gradlew spotlessCheck build` 가 유일한 그물이다. heymoa-server `AGENTS.md` CI 문단에 적었다.
- 되돌리기: `gh variable set CI_TESTS -b true -R team-minswon/heymoa-server`. 이슈에서는 시점을 정하지 않았다.
