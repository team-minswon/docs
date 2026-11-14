# APP-1475 — 반영이 덮이기 전 분석 수동 재요청을 막고 자동 요청과 같은 준비 판정 쓰기

갱신: 2026-11-14

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1475/반영이-덮이기-전-분석-수동-재요청을-막고-자동-요청과-같은-준비-판정-쓰기)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

회의를 종료한 뒤 15초 안에 실시간 반영 run 이 끝나지 않으면(IN_PROGRESS 이거나 끝 발화가 아직 덮이지 않음), 흐름 조회는 `NOT_REQUESTED` 를 냅니다(`FlowLadder.kt`). 그러면 web 에 「분석 요청」 버튼이 보입니다.

이 버튼의 수동 경로 `CaptureMeetingAnalysisRequestHandler.retryable` 은 반영 덮임 검사 없이 SUMMARY_FIRST 본문을 굳힙니다. 자동 경로 `RequestMeetingAnalysisHandler` 는 이 상태를 막습니다.

굳힌 뒤 일어나는 일은 이렇습니다.

* ai 는 덮이지 않은 본문을 NOT_READY 로 30초 기다린 뒤 실패하거나, `NEW_SOURCE_REQUIRED` 로 실패합니다(`meeting_readiness_service.py`).
* 이후 run 이 완료되어도 자동 계기는 `ALREADY_REQUESTED` 로 건너뜁니다.
* 사용자는 분석 실패를 보고 한 번 더 눌러야 합니다.

## 하는 것

- [ ] 자동 요청이 쓰는 「입력 준비됨」 판정(봉인·run 진행·끝 발화 덮임)을 한 곳으로 모읍니다. 수동 재요청과 흐름 사다리가 같은 판정을 씁니다.
- [ ] 준비 전이면 흐름은 진행 중(ANALYZING 계열)으로 보이고, 수동 재요청은 거절됩니다.

## 완료 기준

- [ ] 덮이지 않은 상태의 수동 재요청이 요청 행을 만들지 않는다(테스트).
- [ ] 그 상태의 흐름 조회가 NOT_REQUESTED 가 아니다(테스트).
```

### Linear 댓글 원문

#### 댓글 dae28caf-cefc-4e30-a918-266ef1565388

```json
{
  "id": "dae28caf-cefc-4e30-a918-266ef1565388",
  "attachments": [],
  "createdAt": "2026-11-01T07:03:02.454Z",
  "updatedAt": "2026-11-01T07:03:02.422Z",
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
완료. server heymoa-server#547(dev `4db922f0`, 운영 td:152 배포 06:53Z), docs#313(`3460fbe7`), web `a92ef04a`(main push).

- server: 입력 준비 판정 하나(자동·수동·흐름 공유, 잠금 안 재판정), 고아 반영 run 12분 워치독(RUN_ABANDONED), 종료 뒤 12분 초과 시 ANALYSIS_FAILED(retryable=false), 흐름 응답 `retryable`.
- web: 재요청 버튼은 `retryable` 로만. 입력 준비 지연 안내, 요청 뒤 캐시·조회 실패 안내 정리.
- 검증: server 전체 빌드(경합 테스트는 pg_blocking_pids 로 대기 확인), web 단위 3385·e2e. codex 적대적 리뷰 server 3회·web 4회·docs 2회.
- 배포 뒤 Grafana: 녹음 중이던 세션 1개 재부착 1·유실 0, STT·S3 실패 0, server 경고·오류 로그 0.
- 남은 위험: 같은 구간이 매번 거절되면 「기록 준비 지연」에서 풀리지 않음(ai 는 계속 재시도). 실제 STT·ai 를 거친 녹음 전 과정 시험은 하지 않음.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1475",
  "uuid": "379e52c7-0cd5-422e-91a1-06c09cd5419a",
  "title": "반영이 덮이기 전 분석 수동 재요청을 막고 자동 요청과 같은 준비 판정 쓰기",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1475/반영이-덮이기-전-분석-수동-재요청을-막고-자동-요청과-같은-준비-판정-쓰기",
  "gitBranchName": "feature/app-1475-반영이-덮이기-전-분석-수동",
  "createdAt": "2026-11-01T04:43:26.723Z",
  "updatedAt": "2026-11-01T07:03:02.422Z",
  "archivedAt": null,
  "completedAt": "2026-11-01T06:43:54.222Z",
  "startedAt": "2026-11-01T04:43:26.782Z",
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
  "attachments": [
    {
      "id": "17fd403e-7954-4735-bf23-6278be641017",
      "title": "[APP-1475·1476·1477] 녹음 흐름 계약 미러·회의 처리 흐름 갱신과 contracts 정리",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/313"
    },
    {
      "id": "b97c966d-2c12-4e2a-a59d-a14acf67e378",
      "title": "[APP-1475·1476·1477·1480] 녹음·분석 흐름의 무기한 처리 중과 자체 유발 실패 고치기",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/547"
    }
  ],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-11-01T04:43:26.723Z",
      "endedAt": "2026-11-01T06:43:54.240Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-01T06:43:54.240Z",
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
  "id": "APP-1475",
  "uuid": "379e52c7-0cd5-422e-91a1-06c09cd5419a",
  "title": "반영이 덮이기 전 분석 수동 재요청을 막고 자동 요청과 같은 준비 판정 쓰기",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "status": "Done",
  "statusType": "completed",
  "project": null,
  "projectId": null,
  "parentId": null,
  "createdAt": "2026-11-01T04:43:26.723Z",
  "updatedAt": "2026-11-01T07:03:02.422Z",
  "url": "https://linear.app/minswon/issue/APP-1475/반영이-덮이기-전-분석-수동-재요청을-막고-자동-요청과-같은-준비-판정-쓰기"
}
```
