# drop 사유 AGENDA_OUT_OF_WINDOW 를 server 가 받아들인다

> ai 가 실시간 분류에서 버린 후보의 사유로 `AGENDA_OUT_OF_WINDOW` 를 보내면 server 가 400 으로 거절해 그 회의의 실시간 lane 이 영구히 막힌다. server 의 drop 사유 enum 을 ai 와 같게 맞춘다.

- 이슈: [APP-635](https://linear.app/minswon/issue/APP-635) — [APP-577](https://linear.app/minswon/issue/APP-577)이 ai 에 값을 넣었고 server 가 따라오지 않았다
- 프로젝트: 없음 (`_미분류`). 실시간 분류는 [PRO-33](../../PRO-33-실시간-회의-맥락-분류/prd.md) 이 만들었고 끝났다
- 영향받는 서비스: heymoa-server
- 계약 변경: `POST /internal/v1/notes/{noteId}/transcript-analysis-runs/{runId}` 요청의 `drops[]` enum 에 `AGENDA_OUT_OF_WINDOW` 추가. 내부 경로라 web 사본(`openapi3.yml`)에는 없다
- 근거 계약·ADR: [contracts/specs/openapi3-server.yml](../../../contracts/specs/openapi3-server.yml) `DropReason`
- 읽은 문서: docs `origin/main @ 060d15e`, [APP-631 spec](../../PRO-34-회의-결과-확정과-프로젝트-연결/spec/APP-631/spec.md)

## 문제

2026-09-15 20:08 KST, 노트 `0RMCME3Z1D0ZZ` 의 실시간 분류가 발화 103–105 에서 안건 후보 하나를 `AGENDA_OUT_OF_WINDOW`(안건은 회의 앞부분에서만 선언된다는 ai 자기 규칙) 로 버리고 그 사유를 apply 요청에 실었다. server `TranscriptAnalysisDropReason` 에 그 값이 없어 요청 본문 역직렬화가 실패했고(400), ai 는 이를 계약 위반으로 보고 lane 을 `BLOCKED_CONTRACT` 로 잠갔다. 회의가 끝날 때까지 2시간 동안 발화 103–1247 은 소비되지 않았고, 종료 뒤 회의 분석은 「AI 소비 진행과 입력의 종료 경계가 일치하지 않습니다」(NOT_READY) 로 실패한다. 잠긴 lane 을 푸는 코드 경로는 없다.

ai 의 값은 [APP-577](https://linear.app/minswon/issue/APP-577)(09-10) 이 넣었고 09-15 11:50 KST 배포로 운영에 처음 나갔다. 양쪽 enum 을 전수 대조한 결과 어긋난 값은 이것 하나다.

| ai `DropReason` | server `TranscriptAnalysisDropReason` |
|---|---|
| 11개 공통 + `AGENDA_OUT_OF_WINDOW` | 11개 |

## 설계

server enum 에 값 하나를 더한다. 순서는 ai 와 같게 마지막이다 — `ExposedEnumContractTest` 가 순서까지 계약으로 보고, 생성 OpenAPI 의 나열 순서가 그 순서다.

이 값은 저장(`transcript_analysis_runs.drop_reasons`, 문자열 배열)과 상태 계산(`drop_reasons` 가 비어 있지 않으면 `PARTIAL_RECORDED`/`REJECTED_OUTPUT`)에만 쓰이고, 포화 판정(`SEMANTIC_UNIT_LIMIT` 만 본다)에는 안 걸린다. 그래서 다른 코드는 바뀌지 않는다.

## 운영 복구

배포 뒤 ai DB `live_context_progress` 에서 `0RMCME3Z1D0ZZ` 의 `lane_status` 를 `ACTIVE`, `lane_failure` 를 `NULL` 로 되돌린다. ai 는 ACTIVE 이고 watermark < boundary 인 노트를 스스로 다시 줍고, PREPARED 로 남은 시도 `0RMCPHG0EHFA1` 의 저장된 payload 를 재적용한 뒤 106–1247 을 이어서 소비한다. 그 다음 회의 분석은 [APP-637](../APP-637/spec.md) 까지 반영돼야 성공한다.

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| server 가 모르는 사유를 문자열로 받아 저장 | 계약 위반을 조용히 삼킨다. `ExposedEnumContractTest` 가 「값 추가는 계약 결정」이라고 못박은 이유와 반대다 |
| ai 가 모르는 사유를 보내기 전에 걸러냄 | 사유는 ai 의 정보이고 server 는 저장만 한다. ai 가 server enum 을 복제하면 다음 값에서 또 어긋난다 |
| ai 가 400 을 lane 차단이 아니라 재시도로 다룸 | 계약 위반을 1초마다 다시 때리게 된다. 차단은 맞고, 푸는 경로가 없는 것이 따로 고칠 일이다 |

## 범위 밖

- 잠긴 lane 을 푸는 운영 경로(관리 명령). 이번엔 DB 를 직접 되돌린다.
- 같은 상태로 막힌 `0RHDCXAHNGVBD`(09-06 회의) 의 원인 확인.
- ai 의 drop 사유가 늘 때 server 를 함께 고치라는 검사(계약 테스트 교차 검증).
