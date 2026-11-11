# APP-1531 — 스케줄 작업이 실패하면 매 판 ERROR 가 쌓이고 어느 작업인지 알 수 없습니다

갱신: 2026-11-11

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1531/스케줄-작업이-실패하면-매-판-error-가-쌓이고-어느-작업인지-알-수-없습니다)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

`@Scheduled` 밖으로 샌 예외를 Spring 기본 처리기가 매 판 ERROR+스택으로 남깁니다. 줄에 작업 이름이 없고, 1초 주기 워치독은 DB 장애 조치 동안 인스턴스마다 초당 한 줄을 남겨 오류 알림을 채웁니다. 스케줄러가 노트 하나를 처리하는 구간에는 `noteId` 로그 문맥도 없어 그 안의 외부 호출·SQL 실패 줄이 노트 타임라인에서 빠집니다.

## 하는 것

- [X] `ScheduledTaskErrorHandler` 를 `@Scheduled` 를 돌리는 세 풀(공용·아웃박스·전사 리스)에 건다 — `task=` 를 싣고 같은 실패는 10분에 한 번
- [X] DB·트랜잭션 예외는 WARN(스택 없음), 그 밖은 ERROR+스택
- [X] 전사 워치독·종료 세션 오디오 정산·회의 자동 종료·분석 요청 만료 루프를 `withLogContext(noteId)` 로 감싼다

## 안 하는 것

* 작업마다 이미 있는 `lastFailure` 억제 패턴의 통합
* 실시간 가상 스레드의 로그 문맥 (별도 이슈)

## 완료 기준

- [X] 억제·레벨을 보는 단위 테스트(`ScheduledTaskErrorHandlerTest`)
- [ ] 배포 뒤 `heymoa error logs` 알림에 `Unexpected error occurred in scheduled task` 가 더는 안 뜬다

---

* 선행: 없음
* 후속: 없음
* 근거: docs `projects/PRO-74-server-안정화와-구조-정리/diagnosis.md` 1-2 · 4-1
```

### Linear 댓글 원문

조회된 댓글 없음.

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1531",
  "uuid": "eed318b4-2d49-48b8-b617-24d8d77fa537",
  "title": "스케줄 작업이 실패하면 매 판 ERROR 가 쌓이고 어느 작업인지 알 수 없습니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1531/스케줄-작업이-실패하면-매-판-error-가-쌓이고-어느-작업인지-알-수-없습니다",
  "gitBranchName": "feature/app-1531-스케줄-작업이-실패하면-매-판-error-가",
  "createdAt": "2026-11-10T02:09:46.589Z",
  "updatedAt": "2026-11-10T03:13:27.350Z",
  "archivedAt": null,
  "completedAt": "2026-11-10T03:13:27.324Z",
  "startedAt": "2026-11-10T02:09:46.679Z",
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
    "Bug"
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
      "startedAt": "2026-11-10T02:09:46.589Z",
      "endedAt": "2026-11-10T03:13:27.343Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-10T03:13:27.343Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-74] heymoa-server 안정화와 구조 정리",
  "projectId": "63dda584-7312-4924-8fb1-2b6b856ca125",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "a0895d69-f625-433c-ac35-3d79516c0bb5",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [],
    "duplicateOf": null
  }
}
```
