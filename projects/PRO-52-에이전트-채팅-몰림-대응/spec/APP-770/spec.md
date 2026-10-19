# APP-770 — 채팅 자리 없음 재시도와 가상 스레드 실행기

갱신: 2026-10-18

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-770/채팅-자리-없음-재시도와-가상-스레드-실행기)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 배경

server 는 ai 의 429 `CAPACITY`·503 `DRAINING` 응답을 모른다. 새 ai 가 자리 상한을 내기 시작하면 이 응답이 재시도 없는 거절(`UPSTREAM_REJECTED`)로 굳는다. SSE 구독과 STOMP 수신은 스레드 풀 고갈 위험이 있다. 이 이슈가 끝나면 자리 없음은 다른 태스크로 한 번 재시도되고, 그래도 없으면 202 이전에 503 + `Retry-After` 로 끝난다. 우선순위는 근거가 없어 3 Medium 으로 두었다.

## 하는 것

- [ ] ai 의 429 `CAPACITY`·503 `DRAINING` 을 받으면 다른 태스크로 한 번 재시도하고, 그래도 없으면 202 이전에 503 `AGENT_CHAT_AI_BUSY` + `Retry-After`
- [ ] 서킷브레이커가 「자리 없음」 예외(`AgentChatAiBusyException`)를 실패로 세지 않는다
- [ ] SSE 구독 실행기를 가상 스레드로, 동시 상한 512
- [ ] STOMP 수신 실행기를 가상 스레드로
- [ ] L2(시작 지연)·L3(수용률) 측정에 필요한 계측 추가: 턴 시작 지연, 503 사유 태그

## 안 하는 것

* ai 쪽 자리 관리 — 후속 이슈(PRO-52-I02)
* 노트 토픽 STOMP 의 노트별 구독 — 보류(사용자 결정)
* STOMP connect·stop 동시성 상한(세마포어) — 재연결 SLO 경로라 잰 뒤에 정한다
* 사람당 동시 턴 한도 — 범위 밖(실험 브랜치에만 있음)

## 완료 기준

- [ ] 단위·통합 시험: 429 → 재시도 성공, 429 두 번 → 202 전 503, 브레이커가 자리 없음에 열리지 않음
- [ ] `./gradlew spotlessCheck build` 통과
- [ ] 옛 ai(429 를 안 냄)와 섞여도 정상 동작

---

* 선행: 없음
* 후속: PRO-52-I02 (ai)
* PRD: docs `projects/PRO-52-에이전트-채팅-몰림-대응/prd.md`

Source: PRO-52-I01 · docs `projects/PRO-52-에이전트-채팅-몰림-대응/docs/issues/PRO-52-I01-server-capacity-retry.md` @ `052b7e1`
```

### Linear 댓글 원문

조회된 댓글 없음.

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-770",
  "uuid": "c3d04c93-c3cc-4b4a-9c94-fe11b4ce0e83",
  "title": "채팅 자리 없음 재시도와 가상 스레드 실행기",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-770/채팅-자리-없음-재시도와-가상-스레드-실행기",
  "gitBranchName": "feature/app-770-채팅-자리-없음-재시도와-가상-스레드-실행기",
  "createdAt": "2026-09-30T04:09:37.993Z",
  "updatedAt": "2026-10-08T05:20:56.244Z",
  "archivedAt": null,
  "completedAt": "2026-09-30T05:25:36.435Z",
  "startedAt": "2026-09-30T05:07:21.840Z",
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [
    "heymoa-server",
    "Improvement"
  ],
  "attachments": [
    {
      "id": "309e74cb-ad7e-4720-adf3-f88773024ff2",
      "title": "[APP-770] 채팅 몰림 계측 — 시작 지연과 접수 전 거절 사유",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/307"
    }
  ],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-09-30T04:09:37.993Z",
      "endedAt": "2026-09-30T05:07:21.867Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-09-30T05:07:21.867Z",
      "endedAt": "2026-09-30T05:25:36.450Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-09-30T05:25:36.450Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-52] 에이전트 채팅 몰림 대응",
  "projectId": "fb8f0d8f-4b3e-42b4-8b61-b73309f9c132",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "f7d3137b-2703-4c4e-bee9-dcf68d952b97",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [],
    "duplicateOf": null
  }
}
```
