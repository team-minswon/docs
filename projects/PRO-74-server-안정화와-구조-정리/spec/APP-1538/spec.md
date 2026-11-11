# APP-1538 — 화자 분리의 적체와 webhook 유실을 알릴 지표가 없습니다

갱신: 2026-11-11

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1538/화자-분리의-적체와-webhook-유실을-알릴-지표가-없습니다)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

화자 분리 도메인에는 지표가 하나도 없습니다. 결과 재조회(`RecoverStaleDiarizationJobsService`)가 「webhook 이 새고 있다는 신호」인 건수를 INFO 로만 남겨, 유실이 몇 시간 이어져도 알림을 걸 시계열이 없습니다.

## 하는 것

- [ ] 조립·제출·결과 수신의 결과를 저카디널리티 태그로 세는 카운터
- [ ] 결과를 못 받은 채 오래된 제출 잡 수 게이지(또는 재조회 건수 카운터)
- [ ] 지표는 `Metrics.globalRegistry` 로 기록한다(주입 레지스트리는 OTel 로 안 나감)

## 안 하는 것

* 알림 규칙 추가 (Grafana 쪽 작업)
* `userId`·`noteId` 태그

## 완료 기준

- [ ] 지표가 오르는 것을 `MeterCapture` 로 보는 테스트
- [ ] 전체 빌드 통과

---

* 선행: 없음
* 후속: 없음
* 근거: docs `projects/PRO-74-server-안정화와-구조-정리/diagnosis.md` 4-4
```

### Linear 댓글 원문

조회된 댓글 없음.

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1538",
  "uuid": "245bc18c-4c06-4cad-b9e0-29c769c609f1",
  "title": "화자 분리의 적체와 webhook 유실을 알릴 지표가 없습니다",
  "priority": {
    "value": 4,
    "name": "Low"
  },
  "url": "https://linear.app/minswon/issue/APP-1538/화자-분리의-적체와-webhook-유실을-알릴-지표가-없습니다",
  "gitBranchName": "feature/app-1538-화자-분리의-적체와-webhook-유실을",
  "createdAt": "2026-11-10T02:10:40.745Z",
  "updatedAt": "2026-11-10T03:13:36.376Z",
  "archivedAt": null,
  "completedAt": "2026-11-10T03:13:36.356Z",
  "startedAt": "2026-11-10T02:10:40.789Z",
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
      "startedAt": "2026-11-10T02:10:40.745Z",
      "endedAt": "2026-11-10T03:13:36.370Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-10T03:13:36.370Z",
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
