# APP-1544 — 배포 드레인이 어느 경로로 시작됐는지 로그에 없어 폴백으로 떨어져도 알 수 없습니다

갱신: 2026-11-11

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1544/배포-드레인이-어느-경로로-시작됐는지-로그에-없어-폴백으로-떨어져도-알-수-없습니다)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

배포 때 녹음을 넘기는 드레인은 ECS 제어면 감지 → ALB 이탈 확인 → 옮기기 순서로 시작합니다. ALB 조회가 실패하거나 시간을 넘기면 확인 없이 옮기고, 감지를 통째로 놓치면 SIGTERM 에서야 시작합니다. 그런데 「전사 부착 옮기기 시작」 줄에 어느 길로 시작했는지가 없어, 권한이 빠지는 등으로 매번 폴백으로 가도 알 수 없습니다. 운영 14일은 배포 넘김 7건이 모두 정상 경로였습니다.

## 하는 것

- [ ] 옮기기 시작 줄에 시작 경로(`trigger=`)를 싣는다
- [ ] `deploy/app/README.md` 의 낡은 배포 서술(`minimumHealthyPercent: 0`)을 운영 실제에 맞춘다

## 안 하는 것

* 드레인 동작·시간 상수 변경 (55·40·25초를 Properties 로 옮기는 일은 ALB 해제 지연을 바꾸려 할 때)
* `stopTimeout` 변경 (배포 설정이라 따로 결정)

## 완료 기준

- [ ] 경로별로 `trigger=` 가 실리는 테스트
- [ ] 대시보드 의존 줄(`전사 부착: `)은 그대로

---

* 선행: 없음
* 후속: 없음
* 기준: docs `projects/PRO-74-server-안정화와-구조-정리/criteria.md` C 계측
```

### Linear 댓글 원문

조회된 댓글 없음.

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1544",
  "uuid": "9fa69942-9741-4e1c-9269-eecd1c719068",
  "title": "배포 드레인이 어느 경로로 시작됐는지 로그에 없어 폴백으로 떨어져도 알 수 없습니다",
  "priority": {
    "value": 4,
    "name": "Low"
  },
  "url": "https://linear.app/minswon/issue/APP-1544/배포-드레인이-어느-경로로-시작됐는지-로그에-없어-폴백으로-떨어져도-알-수-없습니다",
  "gitBranchName": "feature/app-1544-배포-드레인이-어느-경로로-시작됐는지",
  "createdAt": "2026-11-10T02:24:28.983Z",
  "updatedAt": "2026-11-10T03:13:48.632Z",
  "archivedAt": null,
  "completedAt": "2026-11-10T03:13:48.611Z",
  "startedAt": "2026-11-10T02:24:29.034Z",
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
  "attachments": [],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-11-10T02:24:28.983Z",
      "endedAt": "2026-11-10T03:13:48.627Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-10T03:13:48.627Z",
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
