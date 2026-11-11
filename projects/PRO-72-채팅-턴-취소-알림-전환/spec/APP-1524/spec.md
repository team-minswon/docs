# APP-1524 채팅 턴 취소 키를 남긴 뒤 Pub/Sub 으로 턴 ID 알림

PRD: `../../prd.md` · 계약: `contracts/specs/asyncapi-server-ai.yml` 「취소」, 채널 `agentChatTurnCancel`

## 결정

1. **한 자리에서만 보낸다.** 취소 키를 세우는 곳은 `AgentChatStreamWriter.markCancelled` 하나이고 호출처
   다섯 곳(사용자 중지·채팅 삭제·보내기 시간 초과·워치독 둘)이 모두 이것을 탄다. 알림도 여기서만 보낸다.
2. **키 먼저, 알림 나중, 따로 보낸다.** 파이프라인으로 묶으면 알림만 실패해도 부른 쪽 로그가
   「취소 키 설정 실패」가 되어 원인이 흐려진다. `SET` 이 예외를 내면 지금처럼 그대로 올리고 알림은 보내지 않는다.
3. **알림 실패는 삼킨다.** `PUBLISH` 예외는 경고 한 줄(예외 종류만)로 남기고 반환한다. 키가 있으니 ai 의
   주기 확인이 줍는다. 부르는 스레드가 기다리는 시간은 왕복 하나가 더해질 뿐이다(Lettuce 명령 상한 2초).
4. **키 값은 server 시각(epoch ms).** 알림 본문 `cancelledAt` 과 같은 값이다. ai 는 존재만 판정에 쓴다.
5. 채널 이름은 `AgentChatStreamKeys.CANCEL_CHANNEL` 상수다.

## 검증

- `AgentChatStreamWriterIT`: 구독자를 붙이고 `markCancelled` → 받은 본문의 `turnId`·`cancelledAt` 이 맞고,
  받은 순간 키가 이미 있다. 키의 값이 `cancelledAt` 과 같고 TTL 이 600 이하다.
- 알림 실패 단위 시험: `convertAndSend` 가 던져도 `markCancelled` 가 예외를 올리지 않고 `SET` 은 불렸다.

---

## Linear 원문 보존 (2026-11-11)

갱신: 2026-11-11

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1524/채팅-턴-취소-키를-남긴-뒤-pubsub-으로-턴-id-알림)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

`AgentChatStreamWriter.markCancelled` 는 취소 키(`heymoa:turn:{turnId}:cancel`)를 `SET … EX 600` 으로 남기기만 합니다. ai 는 이 키를 턴마다 1초 간격으로 조회해야 중지를 알 수 있습니다. 키를 남긴 직후 알림을 보내면 ai 가 조회 주기를 기다리지 않고 바로 끊을 수 있습니다.

## 하는 것

- [ ] `markCancelled` 가 키를 먼저 `SET` 하고, 성공한 뒤 계약의 채널로 `PUBLISH` 합니다. 순서가 반대면 알림을 받은 ai 가 키를 못 볼 수 있습니다.
- [ ] 키 값에 server 시각(epoch ms)을 담아 ai 가 감지 지연을 잴 수 있게 합니다. ai 는 키의 존재만 보므로 값 변경은 호환됩니다.
- [ ] `PUBLISH` 실패는 경고 로그만 남기고 취소 요청을 실패시키지 않습니다. 키가 있으니 ai 의 공통 확인 루프가 줍습니다.
- [ ] 채널 이름은 `AgentChatStreamKeys` 상수로 두고 계약과 대조합니다.

## 안 하는 것

* 호출처 다섯 곳(사용자 중지·채팅 삭제·보내기 시간 초과·워치독) 변경. 모두 `markCancelled` 하나를 거칩니다.
* ai 쪽 구독·확인 루프(별도 ai 이슈).

## 완료 기준

- [ ] `AgentChatStreamWriterIT` 에서 구독자가 키가 이미 있는 상태로 알림을 받는 것이 확인됩니다.
- [ ] `PUBLISH` 가 실패해도 키는 남고 `markCancelled` 가 예외를 올리지 않는 시험이 통과합니다.
- [ ] `./gradlew spotlessCheck build` 통과.

---

* 선행: 없음
* 후속: <issue id="7f1b1058-26a2-432c-857a-246aa5d63ffc" label="APP-1525" href="https://linear.app/minswon/issue/APP-1525/채팅-턴-취소-프로세스당-구독기-하나와-3초-공통-확인으로-턴별-1초-감시-대체" />
* PRD: docs `projects/PRO-72-채팅-턴-취소-알림-전환/prd.md`
```

### Linear 댓글 원문

조회된 댓글 없음.

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1524",
  "uuid": "ab1eeccd-9689-4276-acb9-f466c32e27c7",
  "title": "채팅 턴 취소 키를 남긴 뒤 Pub/Sub 으로 턴 ID 알림",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1524/채팅-턴-취소-키를-남긴-뒤-pubsub-으로-턴-id-알림",
  "gitBranchName": "feature/app-1524-채팅-턴-취소-키를-남긴-뒤-pubsub-으로",
  "createdAt": "2026-11-09T08:21:38.746Z",
  "updatedAt": "2026-11-09T09:37:44.660Z",
  "archivedAt": null,
  "completedAt": "2026-11-09T09:37:44.619Z",
  "startedAt": "2026-11-09T08:21:38.857Z",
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
      "id": "2c97d903-0735-4e1d-a9d2-008c2dd19243",
      "title": "[APP-1524] 채팅 턴 취소 키를 남긴 뒤 Pub/Sub 으로 턴 ID 알림",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/559"
    }
  ],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-11-09T08:21:38.746Z",
      "endedAt": "2026-11-09T09:37:44.638Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-09T09:37:44.638Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-72] 채팅 턴 취소 알림 전환",
  "projectId": "75287fb8-b729-4ae6-b28e-37e9757f355c",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "a0895d69-f625-433c-ac35-3d79516c0bb5",
  "relations": {
    "blocks": [
      {
        "id": "APP-1525",
        "title": "채팅 턴 취소 — 프로세스당 구독기 하나와 3초 공통 확인으로 턴별 1초 감시 대체"
      }
    ],
    "blockedBy": [],
    "relatedTo": [],
    "duplicateOf": null
  }
}
```
