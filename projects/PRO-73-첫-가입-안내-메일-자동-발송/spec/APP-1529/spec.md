# APP-1529 — 기준일 이후 가입자 예약 보충과 자동 발송 켜기

갱신: 2026-11-11

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1529/기준일-이후-가입자-예약-보충과-자동-발송-켜기)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

기능이 배포될 때 기준일 이후 가입했지만 아직 메일을 받지 못한 사용자는 예약 행이 없고, 예약 시각은 이미 지나 있다. 자동 발송을 켠 채 배포하면 그 사람들에게 즉시 간다.

## 하는 것

- [ ] 기준일 이후 가입자 중 행이 없는 사용자에게 `PENDING` 행을 한 번 만드는 보충 작업을 둔다. 이미 수동으로 메일을 받은 사용자는 `SENT`로 보충해 다시 가지 않게 한다.
- [ ] 보충 결과(사용자, 예약 시각, 언어, 상태)를 운영자가 볼 수 있게 출력한다.
- [ ] 자동 발송을 끈 채 배포하고, 운영자가 목록을 확인해 보내지 않을 행을 `CANCELLED`로 바꾼 뒤 켜는 절차를 운영 문서에 남긴다.

## 안 하는 것

* 기준일 이전 가입자 보충: 하지 않는다.
* 팀·시험 계정 자동 판정: 하지 않는다. 운영자가 취소한다.

## 완료 기준

- [ ] 보충을 두 번 실행해도 행이 늘지 않는다.
- [ ] 수동 발송 기록이 있는 사용자는 `SENT`로 보충된다.
- [ ] 자동 발송을 끈 채 배포하면 보충된 행이 모두 `PENDING`으로 남는다.
- [ ] 켠 뒤 첫 주기에 `CANCELLED`가 아닌 행이 사용자당 한 통씩 나간다.

## 위험과 열린 질문

* 수동 발송 기록(`sent-log.jsonl`)은 서버 밖에 있다. 보충 작업이 어떤 경로로 발송 여부를 알지 spec에서 정한다.
* 우선순위는 판단 근거가 없어 `3 Medium`으로 뒀다.

---

* 선행: 예약 시각 도래 시 안내 메일 자동 발송
* 후속: 없음
* PRD: docs `projects/PRO-73-첫-가입-안내-메일-자동-발송/prd.md`

Source: PRO-73-I04 · docs `projects/PRO-73-첫-가입-안내-메일-자동-발송/docs/issues/PRO-73-I04-backfill-and-rollout.md` @ `3aef38fd`
```

### Linear 댓글 원문

조회된 댓글 없음.

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1529",
  "uuid": "79cd1ffe-2a99-432a-99c3-339932708f9a",
  "title": "기준일 이후 가입자 예약 보충과 자동 발송 켜기",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1529/기준일-이후-가입자-예약-보충과-자동-발송-켜기",
  "gitBranchName": "feature/app-1529-기준일-이후-가입자-예약-보충과-자동",
  "createdAt": "2026-11-09T23:21:45.217Z",
  "updatedAt": "2026-11-10T00:51:21.591Z",
  "archivedAt": null,
  "completedAt": "2026-11-10T00:51:21.567Z",
  "startedAt": "2026-11-09T23:50:38.737Z",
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
    "Feature"
  ],
  "attachments": [
    {
      "id": "f90dd859-05b5-4cc0-933c-3c930e0c057c",
      "title": "heymoa-server PR #560",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/560"
    }
  ],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "1a84957b-42f3-41b0-a825-cb56849ce7b3",
        "name": "Backlog",
        "type": "backlog"
      },
      "startedAt": "2026-11-09T23:21:45.217Z",
      "endedAt": "2026-11-09T23:50:38.753Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-11-09T23:50:38.753Z",
      "endedAt": "2026-11-10T00:51:21.585Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-10T00:51:21.585Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-73] 첫 가입 안내 메일 자동 발송",
  "projectId": "575e1fe1-901c-4545-b959-80c4208bb0c9",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "a0895d69-f625-433c-ac35-3d79516c0bb5",
  "relations": {
    "blocks": [],
    "blockedBy": [
      {
        "id": "APP-1528",
        "title": "예약 시각 도래 시 안내 메일 자동 발송"
      }
    ],
    "relatedTo": [],
    "duplicateOf": null
  }
}
```
