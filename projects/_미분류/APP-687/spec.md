# 실시간 분석에 버려진 항목이 있어도 회의 분석을 자동 요청한다

> 서버의 회의 분석 자동 요청 게이트가 `APPLIED` 만 덮인 것으로 세던 것을 heymoa-ai `_READ_PAIRS` 와 같은 셋(`APPLIED`·`PARTIAL_RECORDED`·`REJECTED_OUTPUT`)으로 맞췄다.

- 이슈: [APP-687](https://linear.app/minswon/issue/APP-687) (관련: APP-631 · APP-637 · APP-643 · APP-688)
- 프로젝트: 없음(미분류)
- 영향받는 서비스: heymoa-server
- 계약 변경: 없음
- 구현: heymoa-server PR #258 (dev `176fdc43`)

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-09-29, 250건 한도 정리).

- 증상: 실시간 분석 run 에 버려진 항목(`drop_reasons`)이 하나라도 있으면 회의 분석이 자동으로 요청되지 않고, 로그도 없었다. 재판정 계기가 와도 결과가 같아 영영 나가지 않았다.
- 원인: `RequestMeetingAnalysisHandler.appliedThroughBoundary` 가 `TranscriptAnalysisRunStatus.APPLIED` 만 셌다. heymoa-ai 준비 검사는 APP-631·637 에서 `PARTIAL_RECORDED`·`REJECTED_OUTPUT` 을 인정하도록 바뀌었는데 서버만 따라가지 않았다. `REJECTED_INVALID` 는 ai 도 거절하므로 계속 뺀다.
- 운영 실측(읽기 전용): 새 분석 경로를 탄 종료 회의 10건 중 9건이 drop 있는 run 을 가졌고, 9건 모두 사용자가 「분석 요청」을 눌러 분석됐다. run 단위 drop 비율은 3.9%.
- 고친 방식: 게이트 셋을 맞추고, 건너뛸 때 사유 코드와 첫 빈 구간 번호를 「회의 분석 자동 요청 보류」 로그로 남긴다.
- 시험: IT 에서 `PARTIAL_RECORDED`·`REJECTED_OUTPUT` 은 요청 생성, `REJECTED_INVALID` 는 안 생김(수정 전 빨강 확인). pair 시험(APP-688)은 수정 전 `NOT_REQUESTED`, 수정 후 28 passed. lab 실행 `20260923T094221Z` 에서 부분 반영 run 이 있는 회의 둘이 자동 요청됐다.
- 운영: 2026-09-23 19:11 KST td:34(`176fdc43`), 2태스크 정상, 기동 뒤 10분 ERROR 0.
- 남은 것: 운영에서 부분 반영 회의의 자동 요청과 보류 로그가 Loki 에 나오는지는 다음 실제 회의로 관찰하기로 했다. 알람 「종료·화자 분리 완료 후 10분 넘게 요청 없음」 은 질의 초안만 있고 등록하지 않았다.
