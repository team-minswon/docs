# APP-1217 — 처리방침에 운영 알림을 위해 이용자 이름이 로그·알림으로 이전되는 것이 반영되어 있지 않습니다

갱신: 2026-10-22

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1217/처리방침에-운영-알림을-위해-이용자-이름이-로그알림으로-이전되는-것이-반영되어-있지-않습니다)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 현상

서버가 신규 워크스페이스에서 회의를 시작한 이용자의 이름을 운영 로그와 알림(Grafana Cloud·Slack)으로 보내는데, 처리방침 1·2·7조에는 이 처리가 일반 표현으로도 담겨 있지 않습니다.

## 할 일

* 1조 서비스 이용 줄에 「이용 기록」 한 구절, 2조 목적에 「서비스 운영, 이용 지원과 개선」 흡수, 7조 Grafana Cloud·Slack 카드의 이전 항목·목적을 일반 표현으로 통합.
* 개별 사건명은 풀어 쓰지 않음. 조 번호·앵커 유지.
* 서버 PR 병합 직후 올립니다(server 이슈와 같은 시점).
```

### Linear 댓글 원문

#### 댓글 6d761b75-be57-43a3-bcfb-db74cb0ba71c

```json
{
  "id": "6d761b75-be57-43a3-bcfb-db74cb0ba71c",
  "attachments": [],
  "createdAt": "2026-10-18T10:14:40.549Z",
  "updatedAt": "2026-10-18T10:14:40.507Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "710679e1-4518-4a46-b9c3-db2a9006bf78",
    "name": "김민수"
  },
  "onBehalfOf": null
}
```

```markdown
착수: 처리방침 1·2·7조에 운영 알림으로 나가는 이용자 이름을 일반 표현(이용 기록)으로 반영.

완료: web dev·main 681165d1. 서버 PR #480 병합 직후 반영. 조 번호·앵커 유지, 시험 갱신, test/lint/typecheck/build 통과.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1217",
  "uuid": "b0919313-ef36-43a3-aa78-4ee58a15b91c",
  "title": "처리방침에 운영 알림을 위해 이용자 이름이 로그·알림으로 이전되는 것이 반영되어 있지 않습니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1217/처리방침에-운영-알림을-위해-이용자-이름이-로그알림으로-이전되는-것이-반영되어-있지-않습니다",
  "gitBranchName": "feature/app-1217-처리방침에-운영-알림을-위해-이용자-이름이",
  "createdAt": "2026-10-18T09:49:17.139Z",
  "updatedAt": "2026-10-18T10:14:43.349Z",
  "archivedAt": null,
  "completedAt": "2026-10-18T10:14:43.322Z",
  "startedAt": "2026-10-18T09:49:17.199Z",
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [
    "heymoa-web",
    "Feature"
  ],
  "attachments": [],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-18T09:49:17.139Z",
      "endedAt": "2026-10-18T10:14:43.340Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-18T10:14:43.340Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "f09e9835-8f5f-4b1f-8fce-05bfd7f1139c",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [],
    "duplicateOf": null
  }
}
```
