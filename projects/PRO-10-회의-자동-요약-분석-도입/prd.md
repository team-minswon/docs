# PRO-10 회의 자동 요약 분석 도입

> **무엇을 바꾸는가**: 회의가 끝나면 전사 뭉치만 남는다 → 요약·액션아이템·인사이트가 자동으로 나온다

- 닿는 곳: ai · server · web
- 계약 변경: 있음 (`POST /v1/notes/{id}/meeting-end`, `POST /v1/notes/{id}/analyses`, `GET /v1/notes/{id}/analyses/latest`, `POST /internal/v1/callbacks/analyses/{analysisId}`, heymoa-ai `POST /internal/v1/analyses`. 콜백의 `actionItems`·`insights`가 오브젝트 배열에서 markdown 문자열로 바뀌었다)
- 관련 ADR: thin-notifications-polling · ai-db-holds-derived-data-only · db-row-as-queue · dispatch-after-commit · in-process-asyncio-queue · langgraph-fan-out · analysis-has-no-partial-success · analysis-results-table-is-idempotency-cache · meeting-active-requires-started-by · internal-filter-chain · ai-client-http11 · alarm-with-swallowed-failures · private-ip-callback-url · sse-buffering-two-layers · indexing-runs-beside-analysis

## 왜 지금

회의가 끝나도 남는 것은 전사 세그먼트 뭉치뿐이고, 그것을 사람이 읽어 정리해야 한다.
"회의가 끝났다"를 표현할 상태가 없다. 전사 세션 종료는 일시 중지일 뿐이고 재시작할 수 있다.
분석은 수십 초가 걸리는 비동기 작업이라 끝났다는 것을 web에 알릴 경로도 함께 없다.

## 시나리오

회의 시작자가 노트 앱바에서 "회의 종료"를 누르고 확인하면 요약 탭이 분석 대기로 간다. 녹음 중이면 다이얼로그 안에서 먼저 녹음을 중지하게 한다.
요약 탭은 분석 중이면 스켈레톤을 폴링으로 갱신하고 끝나면 개요와 액션아이템, 인사이트 마크다운 3종을 그린다.
실패하면 오류 코드와 함께 "다시 분석"이, 아직 분석 이력이 없으면 "요약 만들기"가 뜬다.
시작자가 아닌 참가자에게는 조작 버튼 대신 상태 pill과 "OO님이 시작한 회의"가 보인다.

## 흐름

server가 노트를 `ENDED`로 바꾸고 `analysis_jobs`에 PENDING 잡을 만든 뒤, **커밋 후에** heymoa-ai `POST /internal/v1/analyses`로 `analysisId`·`noteId`·`callbackUrl`과 전사 세그먼트를 보낸다.
heymoa-ai는 202로 끊고 뒤에서 LangGraph fan-out 3노드로 세 섹션을 병렬로 만든 다음, 계약이 못박은 `{origin}/internal/v1/callbacks/analyses/{analysisId}`로 결과를 돌려준다.
server는 잡 행을 잠그고 markdown 3필드 또는 error 2필드를 채워 SUCCEEDED/FAILED로 전이한다. 중복 콜백은 no-op이다.
web은 `GET .../analyses/latest`를 PENDING·RUNNING일 때만 폴링하고 종료 상태가 되면 멈춘다.
콜백이 안 오거나 디스패치가 실패해 정체된 잡은 워치독이 1분마다 훑어 1회 재디스패치하고 재차 정체되면 `WATCHDOG_TIMEOUT`으로 마감한다.

## 하는 것

- 회의 종료·재분석 API와 `Note.meetingStatus`, `AnalysisJob` 상태 머신 (APP-67)
- 콜백 수신·결과 영속화와 `GET analyses/latest` (APP-72), 워치독 재디스패치·타임아웃 마감 (APP-73)
- heymoa-ai 분석 파이프라인 — fan-out 3노드, 노드별 재시도·타임아웃, 진행 중·완료 두 층의 멱등 (APP-96·APP-100)
- 웹 요약 탭 다섯 화면과 회의 조작 버튼, 최소 마크다운 렌더러 (APP-111)
- callbackUrl의 origin과 경로, analysisId 검증 (APP-160·APP-161), 세그먼트 검증의 행 단위 완화 (APP-195), 4xx 즉시 실패와 빈 전사 사전 차단 (APP-196)
- 프로덕션 전량 실패 두 건 — HTTP/2 h2c 업그레이드로 본문이 빈 요청 (APP-217), insights 25초 타임아웃 (APP-328)

## 안 하는 것

- 부분 성공 — 계약에 부분 상태가 없어 세 섹션 중 하나만 실패해도 결과가 0이다. 콜백 스키마 변경이 필요해 APP-197·APP-198로 남겼다.
- 액션아이템 정규화 — 결과 3종은 markdown 문자열이고 server는 파싱 없이 저장한다. 실제 추적 기능이 되면 재분석으로 재생성한다.
- STOMP/SSE 완료 push — 1회성 완료 신호에 실시간 채널을 하나 더 유지하지 않는다 (ADR 0014).
- 지수 백오프와 다중 재시도 — 워치독은 1회만 재디스패치한다. 워치독 메트릭·알림도 뺐다.
- 전사 분할 요약과 insights 프롬프트·모델 교체 — 원인이 전사 길이인지 프롬프트인지 못 갈랐다. 60초로 관측을 연 뒤에 판단한다 (APP-328).
- 분석 동시 실행 상한 — 접수량도 provider 한도도 관측된 값이 없어 지금 잴 수가 없다 (ADR 0086).

## 다 됐다고 판단하는 기준

회의 종료 → 잡 생성 → 디스패치 202 → 콜백 → 요약 탭에 마크다운 3종이 뜨는 한 줄이 프로덕션에서 돈다.
디스패치가 실패하거나 콜백이 유실돼도 잡이 RUNNING에 영원히 머물지 않고 워치독이 SUCCEEDED/FAILED로 수렴시킨다.
실제 소켓 기반 회귀 테스트가 있고 HTTP/1.1 고정을 되돌리면 깨진다.
배포되는 `sections.yml`에서 insights만 60초, 나머지 둘은 25초임이 테스트로 고정되고, 배포 뒤 Langfuse에서 `section:insights` 성공률과 지연 p95를 3일 본다.

## 이슈

- APP-67
- APP-72
- APP-73
- APP-96
- APP-100
- APP-111
- APP-143
- APP-160
- APP-161
- APP-195
- APP-196
- APP-217
- APP-225
- APP-231
- APP-328
- APP-408
