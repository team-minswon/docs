# server 테스트 컨텍스트 35벌을 3벌로 줄인다

> Spring 테스트 컨텍스트를 35벌에서 3벌로 줄이고, DB 없이 되는 규칙 검증을 단위로 내렸다.

- 이슈: [APP-717](https://linear.app/minswon/issue/APP-717) (관련: APP-718 · [APP-719](../APP-719/spec.md))
- 프로젝트: 없음(미분류)
- 영향받는 서비스: heymoa-server
- 계약 변경: 없음
- 구현: heymoa-server PR #271 (dev `f1f8db9c`, 배포 없음)

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-09-29, 250건 한도 정리).

- 배경: 09-16 조사에서 `@SpringBootTest` 3벌 + `@WebMvcTest` 31~32벌, 전체 87초 중 본문 밖 고정비 30.85초(35%)였다. 병렬은 답이 아니다(공유 DB TRUNCATE, static RestAssured).
- 결과: 컨텍스트 35 → 3벌(SpringBootTest 2 + WebMvc 1). 기동 합 43.6초 → 17.4초, 고정비 26% → 16%. `test` 태스크 평균 217.5초 → 181초(같은 기계에서 전후 두 판씩 번갈아).
- 고친 방식: Docs·Web 테스트가 `AbstractWebTest` 슬라이스 하나를 공유한다(목 99·빈 6). `AbstractApiTest` 는 `AbstractIntegrationTest` 를 상속한다. 통합 23메서드를 단위로 내리고 경계(쿼리 순서·저장·FK·승인 행 조회)는 통합에 남겼다. 네 가지로 망가뜨려 빨개지는 것을 확인했다. `openapi3.yml` 은 전후 바이트가 같다.
- 규칙: heymoa-server `harness/rules/testing.md`·`support/docs/AGENTS.md` — 테스트 클래스에 `@WebMvcTest`·`@MockkBean`·`@Import` 금지.
- 남은 것: `PublishTranscriptAnalysisRunServiceIT` 의 `@TestPropertySource`(컨텍스트 1벌 약 2초), `ReadMeetingAnalysisFlowHandler` 요청 만료 분기 미시험, `TranscriptionStreamHandlerTest` 55초 — [APP-719](../APP-719/spec.md) 로 이어졌다.
