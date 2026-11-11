# APP-1526 — 가입 시 안내 메일 발송 예약 생성

갱신: 2026-11-11

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1526/가입-시-안내-메일-발송-예약-생성)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

가입한 사람에게 첫 회의 안내 메일을 보내려면 가입 시점에 발송 시각이 정해져 있어야 한다. 지금은 예약을 저장할 곳이 없고 운영자가 가입자를 보고 손으로 보낸다. 이 작업이 끝나면 기준일 이후 가입자마다 발송 시각이 저장된다.

## 하는 것

- [ ] `onboarding_mail_schedules` 테이블을 만든다. 사용자당 한 행이고 모양과 불변식은 프로젝트 문서의 ERD를 따른다.
- [ ] 가입 시각에서 발송 시각을 계산한다. 가입 후 6시간 이상 지난 다음 평일 08:30(KST)이고, 간격과 시각은 설정으로 바꿀 수 있다. 평일은 주말만 거르고 공휴일은 보지 않는다.
- [ ] 사용자를 만드는 가입 경로가 같은 트랜잭션에서 `PENDING` 행을 만든다. 기준일(2026-11-08 20:58 UTC) 이전 가입자는 행을 만들지 않는다.

## 안 하는 것

* 메일 발송과 상태 전이: 후속 이슈(자동 발송)가 맡는다.
* 이미 가입한 사용자의 행 보충: 후속 이슈(보충과 켜기)가 맡는다.
* 메일 본문: 별도 이슈(두 언어 본문)가 맡는다.

## 완료 기준

- [ ] 단위 시험이 가입 시각별 발송 시각을 검증한다: 월 02:00 → 월 08:30, 월 05:00 → 화 08:30, 월 14:00 → 화 08:30, 금 14:00 → 월 08:30, 토·일 → 월 08:30.
- [ ] 통합 시험에서 가입하면 `PENDING` 행이 한 개 생기고, 같은 사용자의 두 번째 삽입은 제약 위반으로 실패한다.
- [ ] 기준일 이전 시각으로 만든 사용자는 행이 생기지 않는다.

## 위험과 열린 질문

* 평일 판정에 쓸 기존 영업일 계산이 공휴일까지 거르면 주말만 보는 판정을 따로 둬야 한다. 착수 전에 코드로 확인한다.
* 우선순위는 판단 근거가 없어 `3 Medium`으로 뒀다.

---

* 선행: 없음
* 후속: 시각 도래 시 안내 메일 자동 발송
* PRD: docs `projects/PRO-73-첫-가입-안내-메일-자동-발송/prd.md`

Source: PRO-73-I01 · docs `projects/PRO-73-첫-가입-안내-메일-자동-발송/docs/issues/PRO-73-I01-signup-schedule.md` @ `3aef38fd`
```

### Linear 댓글 원문

조회된 댓글 없음.

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1526",
  "uuid": "3a9308ab-f28f-4c4f-9669-2971cafbf127",
  "title": "가입 시 안내 메일 발송 예약 생성",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1526/가입-시-안내-메일-발송-예약-생성",
  "gitBranchName": "feature/app-1526-가입-시-안내-메일-발송-예약-생성",
  "createdAt": "2026-11-09T23:21:27.585Z",
  "updatedAt": "2026-11-09T23:50:29.455Z",
  "archivedAt": null,
  "completedAt": "2026-11-09T23:50:29.428Z",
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
      "id": "dce9faa3-a5ef-49cd-92a0-657fc75ae248",
      "title": "heymoa-server PR #560",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/560"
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
      "startedAt": "2026-11-09T23:21:27.585Z",
      "endedAt": "2026-11-09T23:50:29.448Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-09T23:50:29.448Z",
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
        "id": "APP-1528",
        "title": "예약 시각 도래 시 안내 메일 자동 발송"
      }
    ],
    "blockedBy": [],
    "relatedTo": [],
    "duplicateOf": null
  }
}
```
