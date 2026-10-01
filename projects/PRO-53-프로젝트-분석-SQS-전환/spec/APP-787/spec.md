# server 가 프로젝트 분석 요청을 아웃박스와 큐로 보낸다

> 프로젝트 지식이 바뀌어도 server 는 ai 를 직접 부르지 않는다. 요청 행과 아웃박스 행을 한 트랜잭션에 남기면 발행기가 큐로 보내고, ai 가 자리가 날 때 본문을 되묻는다.

- 이슈: [APP-787](https://linear.app/minswon/issue/APP-787)
- 프로젝트: [PRO-53 프로젝트 분석 SQS 전환](../../prd.md)
- 영향받는 서비스: heymoa-server (ai 쪽은 [APP-786](../APP-786/spec.md))
- 계약 변경: 있음 — 내부 `GET /internal/v1/project-analyses/{requestId}` 추가, 큐 메시지 `PROJECT_ANALYSIS_REQUESTED`. 정본은 `contracts/server-ai.md` §7 과 `openapi3-server.yml`
- 구현: heymoa-server PR #312

## 문제

| 무엇 | 사실(코드 확인) | 깨지는 것 |
|---|---|---|
| HTTP 동기 POST | 지식 변경 → `RequestProjectSummaryHandler` 가 요청을 보관한 뒤 `HeymoaAiApi.createProjectAnalysis` 로 ai 에 직접 POST. 실패해도 재시도가 없다 | 요약이 `GENERATING` 에 남는다 |
| ai 쪽 유실 | ai 자리가 차면 접수한 요청이 `ACCEPTED` 로 버려지고, 배포로 태스크가 내려가면 백그라운드 실행이 끊긴다 | 재전달 없음 |
| 회의 분석과 다름 | 회의 분석은 APP-751·752 에서 아웃박스+큐로 옮겨 이 둘을 고쳤다 | 같은 구조가 두 벌 |

## 설계

```mermaid
sequenceDiagram
    participant H as 지식 변경 핸들러
    participant D as DB
    participant P as 발행기
    participant Q as 프로젝트 큐
    participant A as ai
    H->>D: 요청 보관 + 아웃박스 행 (한 트랜잭션)
    P->>Q: requestId 만 발행 (실패는 백오프 재시도)
    A->>Q: 받기
    A->>H: GET project-analyses/{requestId}
    Note over A,H: 요청 없음·더 새 요청 있음이면 404
    A->>H: 결과 callback
```

- 아웃박스 행은 요청 보관과 **같은 트랜잭션**에 저장한다(`CaptureProjectSummaryRequestHandler`). eventType 은 `PROJECT_ANALYSIS_REQUESTED`, 목적지는 `Destination.PROJECT_ANALYSIS`(`aws.sqs.queues.project-analysis`). payload 는 식별자만(`requestId`·`projectId`·`requestedAt`).
- 같은 요청을 다시 접수하면 요청 행이 이미 있어 아웃박스 행이 늘지 않는다.
- 되묻기 `GET` 은 보관한 본문을 한 글자도 바꾸지 않고 준다. 404 `PROJECT_ANALYSIS_REQUEST_NOT_FOUND` 는 요청 행이 없거나, **같은 프로젝트·같은 purpose 에 더 새 요청**이 있을 때다. 밀린 요청은 ai 가 LLM 을 쓰지 않고 메시지를 지운다.
- HTTP 전송 계층(`DispatchProjectAnalysisRequestHandler`, `RecordProjectAnalysisResponseHandler`, `HeymoaAiApi`, 접수 영수증 리더, 차단기 `heymoa-ai-analysis`)을 지운다. `AgentChatAiClient` 가 쓰는 `AnalysisProperties.ai.baseUrl` 과 HTTP 클라이언트 구성은 남긴다.
- **실행 식별(`runId`·`inputVersion`)은 첫 callback 이 처음 묶는다.** 접수 응답이 없어졌지만 `ReceiveProjectSummaryCallbackService` 가 원래 `bindExecution` 을 부르므로 요약 상태 전이는 바뀌지 않는다.

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| 회의 분석 큐를 같이 쓴다 | 소비 쪽 자리 풀과 DLQ 가 섞인다. ai 가 eventType 으로 갈라야 하고 가시성·알림도 한 큐에 묶인다 |
| 읽기 시점에 만료를 판정한다(`request-timeout`) | 지식이 바뀔 때마다 새 요청이 생겨 밀린 요청은 404 로 걸러진다. 필요해지면 후속으로 정한다 |
| 큐에 본문을 싣는다 | 본문·전사가 큐·DLQ 에 남고 payload 2KB 제한을 넘는다 |

## 범위 밖

- callback 을 큐로 돌려보내기
- 요약 생성 방식과 판 비교(`descriptionRevision`·`approvalVersion`)의 잠금 없음 한계
- 실패한 요약을 다시 시도하는 워치독

## 실패와 되돌리기

- 감지: 아웃박스 `FAILED` 행, 큐 `ApproximateNumberOfMessagesVisible`, DLQ 깊이.
- 되돌리기: 이 PR 을 되돌리면 HTTP 전송이 돌아오지만 ai 의 HTTP 접수도 지워져 있어 둘을 함께 되돌려야 한다.
- 배포 순서: 큐와 권한 → server → ai. server 가 먼저 나가면 메시지는 큐에서 기다린다. 반대로 ai 가 먼저 나가면 옛 server 의 HTTP POST 가 막힌다.

## 열린 질문

- 「밀림」은 앱이 매긴 `created_at` 순으로 판정한다(회의 분석과 같은 한계).

## 성공 기준

- [x] `./gradlew spotlessCheck build` 통과(2336건), 공용 IT 의 `OutboxDrain` 영향 없음
- [x] 새 GET 의 404 두 경우와 200 본문 불변 시험, 아웃박스 행 단언 시험
- [x] 계약 미러 반영(`openapi3-server.yml`, `server-ai.md` §7)
- [x] 운영 배포(2026-10-01 server `0b60b9c0`, task def 65 → 66, 이미지만 다름) 뒤 ECS 2/2·ERROR 0. 운영 실제 동선도 2026-10-01 14:37 KST 에 확인(큐 발행 → ai callback success, [APP-786](../APP-786/spec.md) 참고)

## 구현 기록

- server PR #312 → dev `0b60b9c0`, 운영 배포 같은 날. `codex exec review --base dev` 지적은 docs 미러 반영 하나였고 이 문서와 같은 날 반영했다.
