# APP-1539 — 복제된 골격 정리 — 메일 소비자의 수신자별 발송 루프 · 한 줄짜리 아웃박스 위임기

갱신: 2026-11-11

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1539/복제된-골격-정리-메일-소비자의-수신자별-발송-루프-한-줄짜리-아웃박스-위임기)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

회의 결과 메일 소비자와 공유 메일 소비자가 같은 골격(수신자별 발송·첫 실패 재던짐·집계 로그)을 두 벌로 갖고 있고, 아웃박스 위임기 10여 개가 `producer.send(ProduceMessageCommand.of(Destination.X, event))` 한 줄만 다릅니다. 한쪽만 고쳐지는 일이 생기기 쉬운 모양입니다.

## 하는 것

- [ ] 두 메일 소비자의 공통 발송 루프를 한 곳으로 모은다
- [ ] 한 줄짜리 위임기를 이벤트 종류 → 목적지 표 하나로 받는 구조로 합친다
- [ ] 이벤트 종류 중복은 지금처럼 기동에서 터진다

## 안 하는 것

* 메일 본문·수신자 판단 규칙 변경
* 로그 문구·지표 이름 변경

## 완료 기준

- [ ] 기존 소비자·위임기 테스트가 그대로(또는 옮겨져) 통과
- [ ] 전체 빌드 통과

---

* 선행: 없음
* 후속: 없음
* 근거: docs `projects/PRO-74-server-안정화와-구조-정리/diagnosis.md` 5-5
```

### Linear 댓글 원문

조회된 댓글 없음.

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1539",
  "uuid": "ff350c95-b622-4d26-904a-66d7e351428a",
  "title": "복제된 골격 정리 — 메일 소비자의 수신자별 발송 루프 · 한 줄짜리 아웃박스 위임기",
  "priority": {
    "value": 4,
    "name": "Low"
  },
  "url": "https://linear.app/minswon/issue/APP-1539/복제된-골격-정리-메일-소비자의-수신자별-발송-루프-한-줄짜리-아웃박스-위임기",
  "gitBranchName": "feature/app-1539-복제된-골격-정리-메일-소비자의",
  "createdAt": "2026-11-10T02:10:46.537Z",
  "updatedAt": "2026-11-10T03:13:39.783Z",
  "archivedAt": null,
  "completedAt": "2026-11-10T03:13:39.764Z",
  "startedAt": "2026-11-10T02:10:46.586Z",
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
      "startedAt": "2026-11-10T02:10:46.537Z",
      "endedAt": "2026-11-10T03:13:39.778Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-10T03:13:39.778Z",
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
