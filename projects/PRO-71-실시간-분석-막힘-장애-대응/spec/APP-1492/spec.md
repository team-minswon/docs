# APP-1492 — ai 배포 때 진행 중이던 실시간 시도가 「처리 중」으로 남아 그 회의의 실시간 안건이 최대 3분 멈춤

갱신: 2026-11-11

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1492/ai-배포-때-진행-중이던-실시간-시도가-처리-중으로-남아-그-회의의-실시간-안건이-최대-3분-멈춤)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
## 현상

ai 가 배포로 종료되면, 그 순간 모델을 부르던 실시간 시도가 취소되고 원장에 `STARTED` 로 남습니다. 다른 태스크는 이 기록이 `attempt_stale_seconds`(180초) 지나야 이어받습니다. 그동안 그 회의의 실시간 안건 갱신이 최대 3분 멈춥니다.

11-03 장애를 조사하다 찾았습니다. 이 PRD 의 「하는 것」에 들어 있습니다.

## 하는 것

- [ ] 종료 신호를 받으면 진행 중인 시도를 마치거나, 못 마치면 바로 넘길 수 있게 표시합니다. 결과를 모르면 회수 대상으로 둡니다
- [ ] 배포 창에서 실시간 시도의 대기 시간을 관측합니다

## 관련

* <issue id="a85040ca-73e2-4470-a9f3-694193c948fc" label="APP-1484" href="https://linear.app/minswon/issue/APP-1484/배포할-때마다-회의-중-안건관계-연결이-최대-5분-멈춤" />(live_link 의 300초 임대 미반환)도 같은 배포 창에서 생기는 멈춤입니다
* PRD: docs `projects/PRO-71-실시간-분석-막힘-장애-대응/prd.md`
```

### Linear 댓글 원문

#### 댓글 b395fb40-a08a-4661-92dd-bb5f0001cb63

```json
{
  "id": "b395fb40-a08a-4661-92dd-bb5f0001cb63",
  "attachments": [],
  "createdAt": "2026-11-03T07:50:34.818Z",
  "updatedAt": "2026-11-03T07:50:34.704Z",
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
조사 결과 **이미 처리돼 있어** 코드 변경 없이 닫습니다.

**코드:** `live_dispatch/cycle.py` 의 취소 경로가 이미 이 상황을 다룹니다.
- 결과를 server 에 보내기 전에 취소되면, 시도를 `INTERRUPTED` 로 바로 닫습니다(취소 중에도 끝나도록 보호, `let_go`). 그래서 다른 태스크가 곧바로 이어받습니다. 시험 `test_보내기_전의_취소는_시도를_닫습니다` 가 지킵니다
- 180초를 기다리는 것은 apply 를 **보낸 뒤** 응답을 기다리는 사이에 취소된 경우뿐입니다. apply 는 운영에서 20~40ms 이고, 한 시도 전체(약 5초) 중 아주 짧은 구간입니다

**운영 근거:** 30일간 `live_context_attempts` 약 2만 건을 봤습니다.

| 항목 | 값 |
|---|---|
| `INTERRUPTED` 로 닫힌 시도 | 0건 |
| 가장 오래 열려 있던 시도 | 52초 |
| 60초 넘게 열려 있던 시도 | 0건 |

**정정:** PRD 를 쓸 때 코드 주석만 보고 「배포 때 처리 중으로 남는다」를 사실로 적었습니다. 배포 때 회의 중 안건이 멈춰 보이는 원인은 APP-1484(live_link 가 취소 때 300초 임대를 놓지 않음)일 가능성이 큽니다.

**다시 열 조건:** 배포 창에서 60초 넘게 열린 시도가 관측되면 다시 엽니다. 그때는 보낸 apply 를 취소와 무관하게 응답까지 기다리게 합니다(약 10줄).
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1492",
  "uuid": "476b5e35-40ca-4e7d-92f9-021da2274b13",
  "title": "ai 배포 때 진행 중이던 실시간 시도가 「처리 중」으로 남아 그 회의의 실시간 안건이 최대 3분 멈춤",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1492/ai-배포-때-진행-중이던-실시간-시도가-처리-중으로-남아-그-회의의-실시간-안건이-최대-3분-멈춤",
  "gitBranchName": "feature/app-1492-ai-배포-때-진행-중이던-실시간-시도가",
  "createdAt": "2026-11-03T07:13:52.862Z",
  "updatedAt": "2026-11-03T07:51:08.869Z",
  "archivedAt": null,
  "completedAt": "2026-11-03T07:51:08.856Z",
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
    "heymoa-ai",
    "Bug"
  ],
  "attachments": [
    {
      "id": "18850b02-a510-4e5e-bf0b-12782eedc3d9",
      "title": "[PRO-71] APP-1492 이미 처리됨 반영",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/316"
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
      "startedAt": "2026-11-03T07:13:52.862Z",
      "endedAt": "2026-11-03T07:50:36.278Z"
    },
    {
      "state": {
        "id": "85db0110-2cf3-45fa-b81f-e8f67807338c",
        "name": "Canceled",
        "type": "canceled"
      },
      "startedAt": "2026-11-03T07:50:36.278Z",
      "endedAt": "2026-11-03T07:51:08.864Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-03T07:51:08.864Z",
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
        "id": "APP-1482",
        "title": "제공사가 막은 실시간 분석 구간이 무한 재시도되고 회의 분석이 영영 시작되지 않음"
      },
      {
        "id": "APP-1484",
        "title": "배포할 때마다 회의 중 안건·관계 연결이 최대 5분 멈춤"
      }
    ],
    "duplicateOf": null
  }
}
```
