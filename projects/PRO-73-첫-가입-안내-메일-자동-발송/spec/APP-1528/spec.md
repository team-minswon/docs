# APP-1528 — 예약 시각 도래 시 안내 메일 자동 발송

갱신: 2026-11-11

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1528/예약-시각-도래-시-안내-메일-자동-발송)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

예약과 본문이 있어도 시각이 되면 보내는 주체가 없다. 이 작업이 끝나면 서버가 시각이 지난 예약을 집어 기존 발송 경로로 보낸다.

## 하는 것

- [ ] 주기 작업이 `send_at`이 지난 `PENDING` 행을 한 번에 N건씩 집는다. 서버가 여러 대여도 같은 행을 두 번 집지 않는다.
- [ ] 보내는 순간에 대상을 다시 확인한다. 탈퇴했거나 메일 알림을 끈 사용자는 보내지 않고 `SKIPPED`와 사유를 남긴다.
- [ ] 통과한 사용자는 그 순간의 언어로 본문을 골라 아웃박스에 넣고, 사용자별로 바로 `SENT`와 `sent_at`을 기록한다. 접수에 실패하면 `PENDING`에 남겨 다음 주기에 다시 시도한다.
- [ ] 자동 발송 전체를 켜고 끄는 설정을 둔다. 꺼져 있으면 아무 행도 집지 않는다.

## 안 하는 것

* 가입 시 예약 생성: 선행 이슈(예약 생성)가 맡는다.
* 기존 가입자 행 보충과 켜는 절차: 후속 이슈(보충과 켜기)가 맡는다.
* 운영자가 발송 전에 취소하는 화면이나 API: 만들지 않는다. 취소는 `CANCELLED`로 상태를 바꾸는 운영 절차다.

## 완료 기준

- [ ] 통합 시험에서 시각이 지난 행이 한 번만 `SENT`가 되고 아웃박스에 한 건이 들어간다. 같은 주기를 두 번 돌려도 중복 삽입이 없다.
- [ ] 탈퇴·메일 알림 끔 사용자가 `SKIPPED`와 사유를 가진다.
- [ ] `en` 사용자와 그 외 사용자가 각각 영어·한국어 본문을 받는다.
- [ ] 자동 발송 설정을 끄면 시각이 지난 행이 `PENDING`으로 남는다.

## 위험과 열린 질문

* 접수는 됐는데 상태 기록 전에 죽는 경우의 중복 방지(아웃박스 중복 제거 키 사용 가능 여부)는 spec에서 확인한다.
* 우선순위는 판단 근거가 없어 `3 Medium`으로 뒀다.

---

* 선행: 가입 시 안내 메일 발송 예약 생성, 첫 가입 안내 메일 두 언어 본문
* 후속: 기준일 이후 가입자 예약 보충과 자동 발송 켜기
* PRD: docs `projects/PRO-73-첫-가입-안내-메일-자동-발송/prd.md`

Source: PRO-73-I03 · docs `projects/PRO-73-첫-가입-안내-메일-자동-발송/docs/issues/PRO-73-I03-scheduled-dispatch.md` @ `3aef38fd`
```

### Linear 댓글 원문

조회된 댓글 없음.

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1528",
  "uuid": "ed816361-db57-4c54-a41f-d97841b6dac0",
  "title": "예약 시각 도래 시 안내 메일 자동 발송",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1528/예약-시각-도래-시-안내-메일-자동-발송",
  "gitBranchName": "feature/app-1528-예약-시각-도래-시-안내-메일-자동",
  "createdAt": "2026-11-09T23:21:40.750Z",
  "updatedAt": "2026-11-09T23:50:35.657Z",
  "archivedAt": null,
  "completedAt": "2026-11-09T23:50:35.642Z",
  "startedAt": null,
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
      "id": "c512521e-1af8-45ec-84af-921e2750654f",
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
      "startedAt": "2026-11-09T23:21:40.750Z",
      "endedAt": "2026-11-09T23:50:35.651Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-09T23:50:35.651Z",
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
    "blocks": [
      {
        "id": "APP-1529",
        "title": "기준일 이후 가입자 예약 보충과 자동 발송 켜기"
      }
    ],
    "blockedBy": [
      {
        "id": "APP-1527",
        "title": "첫 가입 안내 메일 두 언어 본문"
      },
      {
        "id": "APP-1526",
        "title": "가입 시 안내 메일 발송 예약 생성"
      }
    ],
    "relatedTo": [],
    "duplicateOf": null
  }
}
```
