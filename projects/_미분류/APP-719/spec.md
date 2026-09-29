# server 테스트의 실제 시간 기다림을 줄인다

> 전사 시험의 기다림을 주입해 줄이고, 만료·반영 검증을 단위로 덮고, 겹친 시험을 지웠다.

- 이슈: [APP-719](https://linear.app/minswon/issue/APP-719) (관련: [APP-717](../APP-717/spec.md))
- 프로젝트: 없음(미분류)
- 영향받는 서비스: heymoa-server
- 계약 변경: 없음
- 구현: heymoa-server PR #274 (squash `0444856d`, 배포 안 함)

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-09-29, 250건 한도 정리).

- 결과: `test` 벽시계 177·175초 → 125·122초(같은 기계, dev 와 번갈아 두 판씩). 클래스 시간 합 165 → 111초. 테스트 2,021 → 2,024. 컨텍스트 3 그대로.
- `TranscriptionStreamHandlerTest` 55.6 → 11.6초. 원인은 적재·전사 스레드의 250ms 들여다보기 주기(끝내는 데 주기 둘)와 시한 자체(S3 10초·업체 2~3초·원점 2초)였다. 기다림을 `TranscriptionWaits` 로 모아 생성자로 받고(기본값 = 운영 값), 시험은 주기만 줄이고 시한을 넘기는 시험만 제 시한을 줄였다. 기다림을 지우지 않아 목이 시한 초과·무응답의 성질을 그대로 가진다.
- `SonioxBranchTest` 7.4 → 1.4초. 이미 받던 `nanoTime` 을 밀어 백오프를 가상 시간으로 흘린다. 부착 코드는 진짜 스레드·`BlockingQueue` 라 가상 시간은 여기에만 썼다.
- 요청 만료 → `ANALYSIS_FAILED` 를 고정 시계 단위 시험(경계 둘)으로 덮었다. `ApplyTranscriptAnalysisRunHandler` 의 검증을 DB 없는 `TranscriptAnalysisApplyValidation` 으로 옮겨 거절 사유 일곱을 단위로 덮었다. `TSID.Factory` 는 그대로다.
- 다른 층이 잡는 검사·선언 되읽기 여덟을 지웠다(잡는 쪽을 망가뜨려 빨간 것 확인, 표는 PR 본문). `TranscriptionStompControllerApiTest` 의 `sleep(300)` 은 「부착 끝」 로그 대기로 바꿨다.
- 남긴 것: `NoteTopicRelayIT:48` `sleep(300)` — 되살아날 결함이 로컬 지름길이라 표지 메시지도 먼저 와서 증명이 안 된다. `PublishTranscriptAnalysisRunServiceIT` `@TestPropertySource` — 절약 약 2초 대비 불안정 위험이 커 후보로 남겼다. `renderMarkdown`·늦은 발화 유예 매트릭스는 건당 30~40ms 라 옮기지 않았다. `SqsRoundTripIT` 7.5초는 MiniStack visibility timeout 이 실제 시간이다.
