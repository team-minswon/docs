# 프로젝트 분석 콜백이 같은 거절을 받으면 큐 메시지가 20회 재수신된 뒤 DLQ 로 간다

> ai 콜백을 server 가 400·404·409 로 거절하면 몇 번을 보내도 같으므로, 로그를 남기고 큐 메시지를 닫는다. 5xx·타임아웃은 지금처럼 재수신에 맡긴다.

- 이슈: [APP-808](https://linear.app/minswon/issue/APP-808) (관련: APP-807 — server 요약 시한)
- 프로젝트: [PRO-53 프로젝트 분석 SQS 전환](../../prd.md)
- 영향받는 서비스: heymoa-ai
- 계약 변경: 없음
- 구현: heymoa-ai PR #208 (`6defe7cc`)

## 문제

ai 는 프로젝트 분석 결과를 server 에 콜백으로 보낸다. server 가 204 가 아니면 예외를 던지고 큐 메시지가 지워지지 않아 SQS 가 다시 전달한다. 재수신한 실행은 이미 끝났으므로 모델은 다시 돌지 않고 저장된 결과로 콜백만 다시 보낸다(`ProjectAnalysisExecution._take_over`). 5xx·타임아웃은 재전송이 재시도 역할을 하지만, 400(결과 검증 실패 `AiResultInvalidException`)·404(프로젝트 삭제 `PROJECT_NOT_FOUND`)·409(이미 기록된 콜백과 충돌 `PROJECT_KNOWLEDGE_CONFLICT`)는 20회를 다 채워도 같다. 회의 분석 notifier 도 409 만 처리했다.

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-10-08, 250건 한도 정리).

- 프로젝트·회의 두 콜백 전송기가 같은 함수 `callback_rejection.close_on_final_rejection` 로 400·404·409 를 닫는다. 404 는 WARNING, 400·409 는 ERROR 로 run_id 와 응답 오류 코드를 남긴다.
- 409 라도 오류 코드가 범용 `CONFLICT`(낙관적 락 실패)이면 닫지 않고 재수신하게 둔다. codex 적대적 리뷰 지적을 채택한 것이며 그 입력이 실제로 나는지는 코드로 확인하지 못했다(추정). 이슈 본문의 시작 후보(400·404·409)에서 이것만 뺐다.
- 401·403(토큰 설정 오류는 고치면 풀림)·5xx·타임아웃은 예외로 올려 재수신하게 둔다. 이 경로는 MockTransport 시험으로 확인했다.
- `heymoa.yml` 의 `analysis_share` 주석을 임대 도입 뒤 구조에 맞췄다(값 불변).
- 검증: `uv run pytest` 3599 passed, ruff·mypy·lint-imports 통과.
- 회의 409 ERROR 로그 문구가 바뀌었다. 이 문구에 걸린 Loki 규칙이 있는지, 운영에서 이런 거절이 실제로 난 적이 있는지는 확인하지 못했다.
- 남은 문제(후속 이슈 없음):
  - 프로젝트 요약의 400 을 닫으면 server 요약이 `GENERATING` 에 남는다. 이전에도 DLQ 로 같은 상태가 됐고, server APP-807 의 시한이 나중에 실패로 보이게 한다. 회의에는 거절 기록 경로가 있고 프로젝트에는 없다.
  - 거절로 닫은 콜백이 계측에서 성공으로 집계된다(`error_type` 구분은 범위 밖).
- 이 기록 시점에 운영 배포 전이었다. 이후 닫는 규칙은 [APP-871](../../../_미분류/APP-871/spec.md) 이 임대 재전송에서 다시 쓴다.
