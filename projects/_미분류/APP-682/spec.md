# 전사 조회의 화자 턴과 화자 분리 잡도 쓰는 열만 읽는다

> APP-680 뒤 요청의 57% 를 차지한 화자 턴·잡 조회를 `DiarizationViewQueryDao` projection 으로 바꿨다.

- 이슈: [APP-682](https://linear.app/minswon/issue/APP-682) (관련: [APP-680](../APP-680/spec.md))
- 프로젝트: 없음(미분류)
- 영향받는 서비스: heymoa-server
- 계약 변경: 없음
- 구현: heymoa-server PR #255 (dev `921ded57`)

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-09-29, 250건 한도 정리).

- 증상: APP-680 배포 뒤 같은 회의록(`0RNAA4XFM5MZR`)에서 `DiarizationTurnJpaRepository.findAllByDiarizationJobId...` 300ms(SQL 5.7ms), `DiarizationJobJpaRepository.findByNoteId` 103ms(SQL 13.9ms)가 남았다.
- 원인: `findByNoteId` 가 `@EntityGraph` 로 발화별 collection `mappings` 를 늘 가져와 발화 수만큼 job 행이 반복됐다. 화면은 job 의 `id`·`stage`·`outcome` 만 쓴다. 화자 턴도 `speakerLabel`·`startedAtMs`·`endedAtMs` 만 쓰는데 엔티티로 읽었다.
- 정정: APP-680 이 화자 턴 343ms 를 이상치로 접은 근거는 회의록을 섞은 20건 표본의 중앙값(55ms)이었다. 회의록별로 보면 큰 회의록에서 300~360ms 가 정상값이다.
- 고친 방식: APP-680 의 `SpeakerSegmentQueryDao` 를 `DiarizationViewQueryDao` 로 넓혀 한 화면 한 DAO 로 두고, 엔티티 적재 0 을 `DiarizationViewHandlerIT` 에 이어 못 박았다. 공용 저장소 메서드(`findByNoteId` 를 쓰는 `ReadMeetingAnalysisFlowHandler` 등)와 오디오 객체(41ms, gap 계산에 실제로 씀)는 건드리지 않았다.
- 운영 전후 수치는 이슈에 기록이 없다.
