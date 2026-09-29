# server CI 이미지 잡이 build 잡의 jar 를 재사용하고 레이어 캐시를 잇는다

> 같은 코드를 두 번 컴파일하고 이미지 캐시가 매번 비던 server CI 를, 이미지 잡이 build 잡의 jar 를 받아 COPY 만 하고 레이어 캐시를 판 사이에 잇게 바꿨다.

- 이슈: [APP-745](https://linear.app/minswon/issue/APP-745) (관련: [APP-718](../APP-718/spec.md))
- 프로젝트: 없음(미분류)
- 영향받는 서비스: heymoa-server
- 계약 변경: 없음
- 구현: heymoa-server PR #290 (dev `dba42c8a`)

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-09-29, 250건 한도 정리).

- 증상(2026-09-28, run 36431919482, gorae): 한 판 9분 30초. Build and format 3분(bootJar 111초), Build and push image 6분 — 도커 안 `gradlew bootJar` 318초, apt ffmpeg 56초.
- 원인: `deploy/app/Dockerfile` builder 단계가 1번 잡이 만든 jar 를 버리고 처음부터 다시 컴파일했다. `docker/setup-buildx-action` 이 판마다 새 docker-container 빌더를 만들어 레이어 캐시와 `--mount=type=cache,target=/root/.gradle` 이 매번 비었다.
- 머지 뒤 첫 판(run 36436315734, 캐시 빈 상태): 전체 7분 47초. Build and format 3분 4초(jar 올리기 8초), 이미지 잡 4분 36초 — 도커 안 bootJar 0초, jar 받기 29초, apt ffmpeg 약 70초, export·ECR push 19초, GitHub 캐시 올리기 126초.
- 남은 것: 둘째 판 실측은 이슈에 기록이 없다. 캐시 올리기가 계속 크면 jar 레이어를 캐시에서 빼는 쪽(`mode=min` 등)을 보기로 했다. 완료 기준(이미지 잡 1분대, 전체 5분 안)을 달성했다는 기록은 없다.
- heymoa-ai CI 는 같은 문제가 아니다: `image.yml` 하나뿐이고 컴파일 단계가 없다. 최근 6판 이미지 잡 57~68초. 따로, ai CI 에는 lint·test 잡이 없다(로컬 검사만).
