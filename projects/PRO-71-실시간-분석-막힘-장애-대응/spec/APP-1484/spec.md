# APP-1484 — 배포할 때마다 회의 중 안건·관계 연결이 최대 5분 멈춤

갱신: 2026-11-11

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1484/배포할-때마다-회의-중-안건관계-연결이-최대-5분-멈춤)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
## 현상

`live_link` 의 `_run_due` 가 취소되면(배포 종료) `_release` 까지 가지 못합니다. 그래서 다른 태스크는 `lease_seconds: 300` 이 지나야 넘겨받고, 그동안 회의 중 안건 갱신이 멈춥니다. 재시도할 수 있는 실패도 release 를 하지 않아 300초 간격으로 다시 돌고, 재시도 상한이 없으며, 끝난 회의를 `close` 하지 않습니다.

11-03 장애를 조사하면서, 사용자 질문(「실시간 안건 갱신이 왜 1\~3분 멈추고 재개되나」)과 연결해 찾았습니다.

## 위치

* `application/services/live_link/link_service.py` `_run_due`·`_release`
* `agendas.yml` `lease_seconds`

## 하는 것

- [ ] 취소 경로에서도 담당을 놓습니다
- [ ] 재시도할 수 있는 실패에 상한을 둡니다
- [ ] 끝난 회의는 닫습니다
- [ ] 위 실패에 남는 로그 수준을 확인합니다(미확인)
```

### Linear 댓글 원문

#### 댓글 5c9a5630-6c68-4f4e-9644-3bfc2b9d4119

```json
{
  "id": "5c9a5630-6c68-4f4e-9644-3bfc2b9d4119",
  "attachments": [],
  "createdAt": "2026-11-03T08:50:59.880Z",
  "updatedAt": "2026-11-03T08:50:59.784Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "710679e1-4518-4a46-b9c3-db2a9006bf78",
    "name": "김민수"
  },
  "onBehalfOf": null
}
```

```markdown
PR: https://github.com/team-minswon/heymoa-ai/pull/299 (squash `1b5b99c9`, 11-03 17:35 배포 `heymoa-ai:79`)

**된 것**
- 담당을 잡은 뒤 취소(배포 종료)되면 `let_go` 로 담당을 바로 놓고 취소를 올립니다. 다음 태스크가 300초를 기다리지 않습니다
- checkpoint 저장기(`aput`·`aput_writes`)가 연결 실행의 쓰기 직전, 같은 트랜잭션에서 `agenda_settle_progress` 행을 `FOR SHARE` 로 읽어 지금 담당인지 확인하고 아니면 거절합니다(`checkpoints/link_fence.py`). 넘겨받은 뒤 끊긴 옛 실행의 늦은 기록이 새 담당의 thread 를 덮지 않습니다. 채팅·회의 뒤 분석은 owner 가 없어 영향이 없습니다
- **검증:**
  - 검사 넷, pytest 5672, pair 108 통과
  - 새 시험 3개, 수정을 빼면 각각 실패
  - codex 적대적 리뷰 3회. 바로 놓을 때의 겹침 P1 을 fence 로 막았습니다
- **배포 중 관측:** 녹음 중이던 회의 2개(17:40·17:45 시작)의 실시간 분석이 인스턴스 교체 동안 10~20초 간격으로 끊김 없이 이어졌습니다. ERROR·WARN 은 0건이었습니다

**안 된 것**
- APP-1493: DB 작업 자리가 다 차 있으면 `let_go` 의 3초 상한이 지켜지지 않습니다. 공용 실행기 문제입니다. 그때도 담당 만료로 돌아갈 뿐 데이터는 깨지지 않습니다
- 「재시도 상한·끝난 회의 닫기」는 하지 않았습니다(착수 댓글의 이유 그대로)
- 다음 배포에서 회의 중 안건이 실제로 멈추지 않는지는 이번 배포 창 하나만 봤습니다

**설계와 달라진 것**
- 처음에는 바로 놓기만 했다가, 리뷰 P1 로 30초 유예를 거쳐 담당 확인(fence)으로 바꿨습니다. 유예는 걷어냈습니다
```

#### 댓글 f1417235-d3f9-42b5-ac78-41384a67ca31

```json
{
  "id": "f1417235-d3f9-42b5-ac78-41384a67ca31",
  "attachments": [],
  "createdAt": "2026-11-03T07:55:03.423Z",
  "updatedAt": "2026-11-03T07:55:03.397Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "710679e1-4518-4a46-b9c3-db2a9006bf78",
    "name": "김민수"
  },
  "onBehalfOf": null
}
```

```markdown
착수합니다. plan 은 쓰지 않습니다(파일 하나·시험 하나 규모).

- **확인:** `link_service.py` `_link` 에서 `_run_due` 가 취소되면 `_release` 를 건너뛰고 올라갑니다. ai 종료 때 `_stop_background` 가 이 워커를 취소하므로, 그 순간 연결 중이던 회의는 300초 임대가 남습니다
- **할 것:** 담당을 잡은 뒤의 취소에서도 임대를 놓고 취소를 올립니다. 기존 `let_go`(취소 보호 + 시간 상한)를 씁니다
- **일부러 안 하는 것:** 「재시도 상한·끝난 회의 닫기」입니다. 14일 로그에 다시 할 실패는 4건뿐이고, 모두 그 뒤 풀렸습니다. 끝없이 도는 사례가 없어 이번에는 하지 않습니다
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1484",
  "uuid": "a85040ca-73e2-4470-a9f3-694193c948fc",
  "title": "배포할 때마다 회의 중 안건·관계 연결이 최대 5분 멈춤",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1484/배포할-때마다-회의-중-안건관계-연결이-최대-5분-멈춤",
  "gitBranchName": "feature/app-1484-배포할-때마다-회의-중-안건관계",
  "createdAt": "2026-11-03T06:57:58.323Z",
  "updatedAt": "2026-11-03T08:50:59.784Z",
  "archivedAt": null,
  "completedAt": "2026-11-03T08:28:54.241Z",
  "startedAt": "2026-11-03T07:55:01.327Z",
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [
    "heymoa-ai",
    "Bug"
  ],
  "attachments": [
    {
      "id": "a57e4d78-eb18-41c4-a620-63bd27c612d3",
      "title": "[APP-1484] 회의 중 연결 취소 때 담당 반납과 checkpoint 담당 확인",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-ai/pull/299"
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
      "startedAt": "2026-11-03T06:57:58.323Z",
      "endedAt": "2026-11-03T06:58:31.847Z"
    },
    {
      "state": {
        "id": "1a84957b-42f3-41b0-a825-cb56849ce7b3",
        "name": "Backlog",
        "type": "backlog"
      },
      "startedAt": "2026-11-03T06:58:31.847Z",
      "endedAt": "2026-11-03T07:55:01.341Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-11-03T07:55:01.341Z",
      "endedAt": "2026-11-03T08:28:54.265Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-03T08:28:54.265Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-71] 실시간 분석 막힘 장애 대응",
  "projectId": "b3ec2f87-a28c-4e66-9736-22164c1f069e",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "29983a57-4c58-47fe-89c7-1dca0fe11742",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1492",
        "title": "ai 배포 때 진행 중이던 실시간 시도가 「처리 중」으로 남아 그 회의의 실시간 안건이 최대 3분 멈춤"
      }
    ],
    "duplicateOf": null
  }
}
```
