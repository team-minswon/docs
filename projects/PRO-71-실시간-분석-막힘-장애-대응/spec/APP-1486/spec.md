# 회의 분석 만료와 워치독 장기 실패 알림

> 요청 만료가 ERROR로 남고, 짧은 워치독 실패는 WARN만 남는다. 연속 실패 시한 뒤 ERROR는 회복 전 한 번만 남고 회복 후 다시 감지한다.

- 갱신: 2026-11-03
- 이슈: [APP-1486](https://linear.app/minswon/issue/APP-1486)
- 프로젝트: [PRO-71 후속](../../prd.md)
- 영향받는 서비스: heymoa-server
- 계약 변경: 없음(기존 오류 문자열 필드 사용)
- 근거 계약·ADR: `contracts/specs/openapi3-ai.yml`, `contracts/specs/openapi3-server.yml`
- 읽은 문서: docs `origin/main @ c9b986c0`

## 문제

회의 분석 요청 만료는 INFO이며, run 정리 실패는 예외 종류가 바뀔 때 WARN 한 번뿐이다. 기존 ERROR 알림이 두 실패를 받지 못한다.

## 설계

만료 스윕이 새로 만료 처리한 행이 있을 때 기존 생애 로그를 ERROR로 올린다. 워치독은 최초 실패 시각을 Clock으로 보관하고 설정한 연속 실패 시간 뒤 ERROR 한 번을 낸다. 성공하면 시각과 알림 여부를 초기화하며, 예외 종류 변경은 연속 실패를 끊지 않는다. 기존 초기 WARN 억제와 정상 처리 건수 로그는 유지한다. 시한은 기존 분석 Properties에 둔다.

## 검토한 다른 안

만료 WARN만 사용: 기존 ERROR 알림에 닿지 않아 제외한다. 매 tick ERROR: 같은 장애로 반복 알림이 나므로 제외한다. 별도 지표 경보: 기존 알림 경로로 해결 가능해 추가하지 않는다.

## 범위 밖

run 정리·만료 정책 변경, DB 마이그레이션, 새 알림 인프라.

## 실패와 되돌리기

새 ERROR 두 종류가 기존 로그 경보에 들어가 알림량이 늘 수 있다. 만료 로그는 커밋 뒤이며 새로 만료한 건수만 기록한다. 경과 경계·종류 변경·회복 후 재실패를 시험한다. 코드 커밋을 되돌리면 기존 레벨과 억제로 복구된다.

## 열린 질문

없다. 사용자께서 인수인계의 진행안과 전체 처리를 승인했다.

## 성공 기준

- [ ] 요청 만료가 ERROR로 남고, 짧은 워치독 실패는 WARN만 남는다. 연속 실패 시한 뒤 ERROR는 회복 전 한 번만 남고 회복 후 다시 감지한다.

---

## Linear 원문 보존 (2026-11-11)

갱신: 2026-11-11

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1486/분석-run-정리-실패와-분석-요청-만료가-warninfo-라-알림에-걸리지-않음)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
## 현상

* **run 워치독 정리 실패:** `TranscriptAnalysisRunWatchdogScheduler` 가 실패해도 WARN 만 남고, 같은 종류면 한 번뿐입니다. 정리가 안 되면 `IN_PROGRESS` run 이 남아 `RUN_IN_PROGRESS` 게이트가 분석을 막습니다.
* **분석 요청 만료:** `MeetingAnalysisLifecycleLog` 의 만료 기록은 INFO 입니다. 지표 `REQUEST_EXPIRED` 는 있지만, 알림은 ERROR 로그에만 걸려 있습니다.

그래서 콜백 유실이나 ai 장애로 분석이 실패해도 알림이 없습니다.

## 하는 것

- [ ] 워치독 정리가 N분 이상 연속 실패하면 ERROR 로 올립니다
- [ ] 요청 만료를 WARN 이상으로 올리거나, 지표 경보(만료 > 0)를 겁니다
- [ ] 로그 규칙에 따라 레벨 변경을 보고합니다
```

### Linear 댓글 원문

#### 댓글 2173def6-a365-4a21-970b-239deeb84cad

```json
{
  "id": "2173def6-a365-4a21-970b-239deeb84cad",
  "attachments": [],
  "createdAt": "2026-11-03T14:26:32.469Z",
  "updatedAt": "2026-11-03T14:26:32.439Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "2180196e-15f1-4fb9-bad3-a6c546370cbe",
    "name": "minswon"
  },
  "onBehalfOf": null
}
```

```markdown
PR: https://github.com/team-minswon/heymoa-server/pull/550
설계: https://github.com/team-minswon/docs/pull/317 (main 0e04c1ab)

**된 것**
- 요청 만료를 INFO→ERROR로 올렸습니다. 기존 Grafana heymoa error logs가 받는 레벨임을 확인했습니다.
- run 워치독은 기본 5분 연속 실패하면 ERROR 한 번을 내고 성공하면 초기화합니다. 예외 종류 변경은 연속 실패를 끊지 않습니다.
- spotlessCheck build: 4,275개 시험, 실패·오류·스킵 0. 지정 Codex 적대적 재리뷰 P1·P2 0.
- dev f79f50a4, 운영 heymoa-server:154 배포 완료. 새 태스크 2대와 ALB HEALTHY, ECS COMPLETED, GitHub Deploy 성공을 확인했습니다. 배포 전 transcription_sessions ACTIVE=0을 읽기 전용으로 확인했습니다.
- 배포: https://github.com/team-minswon/heymoa-server/actions/runs/41652417889

**안 된 것**
- 실제 만료·장기 장애를 운영에 주입하지 않아 새 알림의 운영 Slack 수신은 미확인입니다.

**설계와 달라진 것**
- 없습니다. 로그 문구·키는 유지했습니다.
```

#### 댓글 66df3ce9-646f-42f5-9eed-7048ce398531

```json
{
  "id": "66df3ce9-646f-42f5-9eed-7048ce398531",
  "attachments": [],
  "createdAt": "2026-11-03T13:57:49.409Z",
  "updatedAt": "2026-11-03T13:57:49.391Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "2180196e-15f1-4fb9-bad3-a6c546370cbe",
    "name": "minswon"
  },
  "onBehalfOf": null
}
```

```markdown
착수합니다. 최신 dev에서 분리한 작업 트리에 설계와 계획을 준비했습니다.
호출자와 실패를 대체 결과로 접는 경계를 함께 확인하고, 회귀 시험·전체 검사·지정하신 codex 적대적 리뷰를 거쳐 PR을 병합하겠습니다.
```

#### 댓글 5004d0e4-a366-47ba-bd63-e1626e5233c5

```json
{
  "id": "5004d0e4-a366-47ba-bd63-e1626e5233c5",
  "attachments": [],
  "createdAt": "2026-11-03T13:57:32.267Z",
  "updatedAt": "2026-11-03T13:57:32.228Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "2180196e-15f1-4fb9-bad3-a6c546370cbe",
    "name": "minswon"
  },
  "onBehalfOf": null
}
```

```markdown
설계를 확정했습니다. 사용자께서 인수인계 진행안과 전체 처리를 승인하셨습니다.

- spec: docs `docs/app-1483/meeting-blocks:projects/PRO-71-실시간-분석-막힘-장애-대응/spec/APP-1486/spec.md` @ `91f9b33`
- 기존 계약·알림 경로를 사용하며 DB 마이그레이션과 새 public API는 추가하지 않습니다.
- APP-1483은 차단을 재시도 없이 영역 실패로, APP-1486은 만료·장기 정리 실패를 기존 ERROR 알림으로 드러냅니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1486",
  "uuid": "28b7fbe3-1eb4-4641-bfa9-ee5d80944e33",
  "title": "분석 run 정리 실패와 분석 요청 만료가 WARN·INFO 라 알림에 걸리지 않음",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1486/분석-run-정리-실패와-분석-요청-만료가-warninfo-라-알림에-걸리지-않음",
  "gitBranchName": "feature/app-1486-분석-run-정리-실패와-분석-요청",
  "createdAt": "2026-11-03T06:58:07.369Z",
  "updatedAt": "2026-11-03T14:26:32.439Z",
  "archivedAt": null,
  "completedAt": "2026-11-03T14:12:27.061Z",
  "startedAt": "2026-11-03T13:57:48.102Z",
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
  "attachments": [
    {
      "id": "3ee3d601-ab9a-450f-80f7-f7dba7127315",
      "title": "[APP-1486·1495] 분석 만료·워치독 알림과 차단 관계 재요청 제외",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/550"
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
      "startedAt": "2026-11-03T06:58:07.369Z",
      "endedAt": "2026-11-03T06:58:36.357Z"
    },
    {
      "state": {
        "id": "1a84957b-42f3-41b0-a825-cb56849ce7b3",
        "name": "Backlog",
        "type": "backlog"
      },
      "startedAt": "2026-11-03T06:58:36.357Z",
      "endedAt": "2026-11-03T13:57:31.006Z"
    },
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-11-03T13:57:31.006Z",
      "endedAt": "2026-11-03T13:57:48.120Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-11-03T13:57:48.120Z",
      "endedAt": "2026-11-03T14:12:27.080Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-03T14:12:27.080Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "29983a57-4c58-47fe-89c7-1dca0fe11742",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1495",
        "title": "제공사가 차단한 회의 관계 분석을 서버가 다시 요청함"
      },
      {
        "id": "APP-1483",
        "title": "회의 뒤 분석이 제공사 차단(content_filter)을 일반 실패로 보고 재요청해도 같은 실패를 반복함"
      }
    ],
    "duplicateOf": null
  }
}
```
