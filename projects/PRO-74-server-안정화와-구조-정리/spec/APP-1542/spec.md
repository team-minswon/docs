# APP-1542 — 아웃박스 대기 나이 지표가 일부러 미룬 행까지 세어 정체를 가려낼 수 없습니다

갱신: 2026-11-11

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1542/아웃박스-대기-나이-지표가-일부러-미룬-행까지-세어-정체를-가려낼-수-없습니다)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

`outbox.pending.oldest_age_seconds` 는 `status = PENDING` 인 행의 `created_at` 최솟값으로 잽니다. 그런데 녹음·오디오 정리는 lease 만료 뒤(약 20분)에 한 번 더 지우려고 행을 미뤄서 씁니다. 그래서 회의가 끝나거나 노트를 지울 때마다 20분짜리 「정체」가 찍힙니다(운영 14일간 약 70번 1,200초). 이 지표로는 알림을 걸 수 없고 진짜 정체와 구분도 안 됩니다. 메일 발송(p99 ≤ 5분)·삭제 정리(p99 ≤ 10분) SLO 를 판정할 수단이 없는 상태입니다.

## 하는 것

- [ ] 나갈 시각이 지난 행(`next_attempt_at <= now`)만 세고, 나이는 그 시각부터 잰다
- [ ] 지표 이름은 그대로 둔다

## 안 하는 것

* 알림 규칙 추가 (Grafana 쪽)
* 정리 행을 미뤄 쓰는 방식 변경

## 완료 기준

- [ ] 미룬 행만 있을 때 나이가 0 이고, 나갈 시각이 지난 행이 있으면 그만큼 자라는 테스트
- [ ] 배포 뒤 평소 값이 0 근처로 내려온다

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
  "id": "APP-1542",
  "uuid": "1bb62029-e295-4b92-a673-4de080f31feb",
  "title": "아웃박스 대기 나이 지표가 일부러 미룬 행까지 세어 정체를 가려낼 수 없습니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1542/아웃박스-대기-나이-지표가-일부러-미룬-행까지-세어-정체를-가려낼-수-없습니다",
  "gitBranchName": "feature/app-1542-아웃박스-대기-나이-지표가-일부러-미룬",
  "createdAt": "2026-11-10T02:18:19.710Z",
  "updatedAt": "2026-11-10T03:13:44.581Z",
  "archivedAt": null,
  "completedAt": "2026-11-10T03:13:44.528Z",
  "startedAt": "2026-11-10T02:18:19.769Z",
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
      "startedAt": "2026-11-10T02:18:19.710Z",
      "endedAt": "2026-11-10T03:13:44.556Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-10T03:13:44.556Z",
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
