# APP-1477 — 멈춘 화자 분리 잡(READY·ASSEMBLING)에 전체 시한 두기

갱신: 2026-11-14

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1477/멈춘-화자-분리-잡readyassembling에-전체-시한-두기)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

화자 분리 잡의 outcome 이 null 이면 관계 정리가 대기 상태로 보이고, 회의 확정이 `ANALYSIS_NOT_READY` 로 거절됩니다.

시한이 있는 경우와 없는 경우는 이렇습니다.

* 마감되는 경우: 일반 예외는 FAILED, SUBMITTED 는 24시간, SUBMITTING 은 lease 만료.
* 시한이 없는 경우: READY·ASSEMBLING 에는 전체 시한도 시도 횟수 상한도 없습니다. 아래 셋은 확정이 무기한 막힙니다.
  * 차단기가 계속 열려 있음
  * 조립 중 프로세스가 매번 죽어 lease 만료 뒤 다시 집힘
  * 잡 생성 뒤 화자 분리 기능을 끔(조립·워치독 모두 enabled 검사에서 return)

재요청 경로도 없어서, 사용자는 「검토 준비 중」을 계속 보게 됩니다.

## 하는 것

- [ ] `RecoverStaleDiarizationJobsService` 가 enabled 검사보다 먼저, 생성 뒤 시한을 넘긴 READY·ASSEMBLING 잡을 FAILED 로 마감합니다. FAILED 이면 관계 정리를 건너뛰므로 확정이 풀립니다.

## 완료 기준

- [ ] 시한을 넘긴 READY·ASSEMBLING 잡이 FAILED 가 된다(테스트). 기능이 꺼져 있어도 마감된다.
- [ ] 시한 안의 잡은 그대로다(테스트).
```

### Linear 댓글 원문

#### 댓글 56646108-79bf-4cbf-8cf1-dac446f0c0ba

```json
{
  "id": "56646108-79bf-4cbf-8cf1-dac446f0c0ba",
  "attachments": [],
  "createdAt": "2026-11-01T07:03:06.308Z",
  "updatedAt": "2026-11-01T07:03:06.288Z",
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
완료. heymoa-server#547(dev `4db922f0`, 운영 td:152). READY·ASSEMBLING 잡을 생성 24시간(`watchdog.result-ttl`) 뒤 기능 꺼짐과 무관하게 `assembly_expired` 로 마감. 마감과 작업자 경합은 잡 행 잠금 뒤 단계 재확인으로 막고 IT 로 확인. 후보 조회 20건 제한은 DB 쿼리에. 남은 위험: 업체 장애가 24시간 넘게 이어지면 끝날 수 있었던 화자 분리도 실패로 끝남.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1477",
  "uuid": "11610550-a719-4414-a07d-f24e4a27b795",
  "title": "멈춘 화자 분리 잡(READY·ASSEMBLING)에 전체 시한 두기",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1477/멈춘-화자-분리-잡readyassembling에-전체-시한-두기",
  "gitBranchName": "feature/app-1477-멈춘-화자-분리-잡readyassembling에",
  "createdAt": "2026-11-01T04:43:38.902Z",
  "updatedAt": "2026-11-01T07:05:12.372Z",
  "archivedAt": null,
  "completedAt": "2026-11-01T07:05:12.353Z",
  "startedAt": "2026-11-01T04:43:38.979Z",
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
      "startedAt": "2026-11-01T04:43:38.902Z",
      "endedAt": "2026-11-01T07:05:12.367Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-01T07:05:12.367Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "06b3aa48-7203-4d2b-8bcc-a165d490a987",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1480",
        "title": "녹음·분석 흐름 server 코드의 안 쓰는 코드와 엉킨 부분 정리"
      }
    ],
    "duplicateOf": null
  }
}
```

### 선정 당시 프로젝트·상위 이슈

```json
{
  "id": "APP-1477",
  "uuid": "11610550-a719-4414-a07d-f24e4a27b795",
  "title": "멈춘 화자 분리 잡(READY·ASSEMBLING)에 전체 시한 두기",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "status": "Done",
  "statusType": "completed",
  "project": null,
  "projectId": null,
  "parentId": null,
  "createdAt": "2026-11-01T04:43:38.902Z",
  "updatedAt": "2026-11-01T07:05:12.372Z",
  "url": "https://linear.app/minswon/issue/APP-1477/멈춘-화자-분리-잡readyassembling에-전체-시한-두기"
}
```
