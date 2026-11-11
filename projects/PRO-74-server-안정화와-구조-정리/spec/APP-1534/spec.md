# APP-1534 — Valkey 가 멎으면 모든 인증 요청이 명령 시한만큼 밀립니다

갱신: 2026-11-11

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1534/valkey-가-멎으면-모든-인증-요청이-명령-시한만큼-밀립니다)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

접근 차단 판정(`ValkeyUserAccessRevocation`)은 모든 JWT 검증이 지납니다. Valkey 읽기가 실패하면 DB 로 판정하지만 다음 요청이 또 Valkey 를 먼저 물어, Valkey 가 멎은 동안 요청마다 최대 2초(명령 시한) 지연과 WARN 한 줄이 붙습니다. 이 폴백 분기를 보는 테스트도 없었습니다.

## 하는 것

- [X] 읽기가 실패하면 10초 동안 Valkey 를 묻지 않고 정본(DB)으로 판정한다
- [X] 폴백 분기 단위 테스트

## 안 하는 것

* 판정 결과·캐시 TTL 변경
* Valkey 실패 지표 추가

## 완료 기준

- [X] 실패 뒤 이어지는 요청이 Valkey 를 다시 묻지 않는 테스트(`ValkeyUserAccessRevocationTest`)
- [X] 기존 `UserAccessRevocationIT` 통과

---

* 선행: 없음
* 후속: 없음
* 근거: docs `projects/PRO-74-server-안정화와-구조-정리/diagnosis.md` 4-3
```

### Linear 댓글 원문

조회된 댓글 없음.

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1534",
  "uuid": "e680a6fb-4ffc-4b46-a909-0f1c629b84ea",
  "title": "Valkey 가 멎으면 모든 인증 요청이 명령 시한만큼 밀립니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1534/valkey-가-멎으면-모든-인증-요청이-명령-시한만큼-밀립니다",
  "gitBranchName": "feature/app-1534-valkey-가-멎으면-모든-인증-요청이",
  "createdAt": "2026-11-10T02:10:07.321Z",
  "updatedAt": "2026-11-10T03:13:31.093Z",
  "archivedAt": null,
  "completedAt": "2026-11-10T03:13:31.070Z",
  "startedAt": "2026-11-10T02:10:07.450Z",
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
      "startedAt": "2026-11-10T02:10:07.321Z",
      "endedAt": "2026-11-10T03:13:31.088Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-10T03:13:31.088Z",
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
