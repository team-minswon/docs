# APP-1540 — GlobalExceptionHandler 에서 예외 매핑 표 분리

갱신: 2026-11-11

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1540/globalexceptionhandler-에서-예외-매핑-표-분리)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

`GlobalExceptionHandler`(758줄)에 예외 → `AppErrorType` 매핑 표(약 250줄)와 HTTP 핸들러·로그 레벨 정책이 한 파일에 있습니다. 예외 하나를 더할 때마다 핸들러 전체를 지나야 합니다.

## 하는 것

- [ ] 매핑 표를 같은 패키지의 별도 파일로 뗀다
- [ ] `BaseExceptionMappingTest` 가 읽는 위치와 `common-ownership.txt` 분류표를 함께 맞춘다

## 안 하는 것

* `TranscriptionStreamHandler` 분리 — 실시간 녹음 경로(소리 유실 0 이 불변식)라 SLO 이득 없는 구조 변경을 하지 않는다
* `ProjectKnowledgeQueryDaoImpl` 분리
* 매핑 결과·응답·로그 문구 변경

## 완료 기준

- [ ] `BaseExceptionMappingTest` 를 포함한 기존 테스트 통과
- [ ] 전체 빌드 통과

---

* 선행: 없음
* 후속: 없음
* 기준: docs `projects/PRO-74-server-안정화와-구조-정리/criteria.md` D 위생
```

### Linear 댓글 원문

조회된 댓글 없음.

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1540",
  "uuid": "5aa49ed6-694a-47ea-9a40-3dd77fb2e92e",
  "title": "GlobalExceptionHandler 에서 예외 매핑 표 분리",
  "priority": {
    "value": 4,
    "name": "Low"
  },
  "url": "https://linear.app/minswon/issue/APP-1540/globalexceptionhandler-에서-예외-매핑-표-분리",
  "gitBranchName": "feature/app-1540-globalexceptionhandler-에서-예외-매핑-표",
  "createdAt": "2026-11-10T02:10:53.393Z",
  "updatedAt": "2026-11-10T03:13:41.285Z",
  "archivedAt": null,
  "completedAt": "2026-11-10T03:13:41.146Z",
  "startedAt": "2026-11-10T02:10:53.992Z",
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
      "startedAt": "2026-11-10T02:10:53.393Z",
      "endedAt": "2026-11-10T03:13:41.268Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-10T03:13:41.268Z",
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
