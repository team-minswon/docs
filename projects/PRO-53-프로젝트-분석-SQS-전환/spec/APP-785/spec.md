# 프로젝트 분석 큐와 DLQ, 접근 권한 생성

> 프로젝트 분석 전용 큐 `heymoa-project-analysis` 와 DLQ 를 회의 분석 큐와 같은 값으로 만들고, server 는 보내고 ai 는 받을 권한을 더했다.

- 이슈: [APP-785](https://linear.app/minswon/issue/APP-785)
- 프로젝트: [PRO-53 프로젝트 분석 SQS 전환](../../prd.md)
- 영향받는 서비스: 인프라(AWS) — server·ai 배포의 선행
- 계약 변경: 없음. 메시지 계약은 `contracts/server-ai.md`
- 후행: [APP-787](../APP-787/spec.md) · [APP-786](../APP-786/spec.md) · [APP-792](../APP-792/spec.md)

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-10-08, 250건 한도 정리).

2026-10-01 에 IaC 없이 AWS CLI 로 만들었다.

- 큐 `heymoa-project-analysis`: 가시성 120초, 보존 4일, long poll 20초, SSE-SQS, DLQ 로 redrive(maxReceiveCount 20). 회의 분석 큐와 같은 값이다.
- DLQ `heymoa-project-analysis-dlq`: 보존 14일, SSE-SQS.
- IAM: `heymoa-ecs-task-role` 의 `SqsAiQueueSend` 와 `heymoa-ai-task-role` 의 `SqsAiQueueConsume` 의 Resource 에 새 큐 ARN 을 하나씩 더했다. 다른 문장은 바꾸지 않았다.
- 되돌리기: 두 정책에서 ARN 을 빼고, 메시지가 없을 때 큐를 지운다.
