# 실시간 분석의 새 버림 사유를 server 가 받는다

> ai 가 보내는 새 버림 사유(`SCREENED_ANSWER`·`SCREENED_JUDGE`)를 server 가 400 으로 거절하지 않고 받아 저장한다.

- 갱신: 2026-10-08
- 이슈: [APP-768](https://linear.app/minswon/issue/APP-768)
- PR: [heymoa-server#305](https://github.com/team-minswon/heymoa-server/pull/305)
- 프로젝트: 없음 (`_미분류`)
- 영향받는 서비스: heymoa-server (ai 는 변경 없음)
- 계약 변경: `contracts/specs/openapi3-server.yml` 의 버림 사유 목록(미러는 finalize 에서 갱신하기로 했다)

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-10-08, 250건 한도 정리).

- 증상: 2026-09-29 22:47 KST ai td:34(`d5240bd1`, APP-600 #197)가 운영에 나간 뒤, 같은 짝(server `065bef5d` · ai `d5240bd1`)으로 lab 에서 녹음하자 `PUT /internal/v1/notes/{id}/transcript-analysis-runs/{run}` 이 `HttpMessageNotReadableException` 400 으로 거절됐다. ai 는 `lane_status=BLOCKED_CONTRACT`(`LiveContractError`)로 멈췄고 회의 종료 뒤 `회의 분석 자동 요청 보류: reason=UNCOVERED(1)` 로 회의 분석이 시작되지 않았다. 운영은 22:52 이후 회의가 없어 아직 나지 않았고, 최근 6시간 Loki 에 관련 로그가 0건이었다.
- 원인: ai `DropReason` 에 `SCREENED_ANSWER`(물음 바로 뒤 대답을 옮긴 새 명제)·`SCREENED_JUDGE`(Jev 가 문턱 아래로 본 새 명제)가 더해져 apply 요청 `drops` 로 나가는데, server `TranscriptAnalysisDropReason` 에 두 값이 없어 역직렬화가 실패했다. 저장은 `transcript_analysis_runs.drop_reasons TEXT[]` 라 DB 제약은 없다. ai `apply_request.py` 와 server DTO 를 대조해 어긋난 것이 이 두 값뿐임을 확인했다.
- 고친 방식: enum 에 두 값을 더하고, 모르는 버림 사유는 `UNKNOWN` 으로 받으며 WARN 을 남긴다. 원래 문자열은 `UNKNOWN` 으로만 남는다(받아들인 한계, 원값은 ai 로그에 있다). 시험을 먼저 써서 실패를 본 뒤 고쳤다. 같은 이슈에서 사용자 결정으로 범위를 하나 더했다. Soniox 토큰의 모델에 없는 필드(화자 등)를 발화 행 `tokens` jsonb 에 보관한다. 예약 키 충돌·비스칼라·200자 초과 값은 싣지 않는다.
- 병합: server #305, dev `4762373c`. `./gradlew spotlessCheck build` 통과, codex 검토 P1 없음.
- 운영 SHA 는 `065bef5d` 였고 dev 에는 그 위에 APP-770(`25ffc77f`)이 있어 배포하면 같이 나간다. 770 은 lab·운영에서 확인된 적이 없었다. 완료 기준은 lab 녹음으로 실시간 lane PROCESSED·회의 분석 시작·종결과 `tokens` 의 speaker 확인, 운영 배포 뒤 apply 4xx 0·`BLOCKED_CONTRACT` 0·server ERROR 0 이었다. 이슈 안에서 lab·운영 확인 결과는 기록되지 않았다.
- SLI: 실시간 apply 4xx(계약 거절) 0(불변식), `BLOCKED_CONTRACT` 로 멈춘 회의 0, `UNCOVERED` 로 보류된 분석 요청 0(계약 원인).
- 후속: 같은 종류의 누락이 정밀 판정 사유에서 다시 났다([APP-904](../spec/APP-904/spec.md)). ai 와 server 의 버림 사유 값 집합을 한쪽에서 대조하는 시험은 이 이슈에서 만들지 않았다.
