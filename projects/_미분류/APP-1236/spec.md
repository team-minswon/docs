# APP-1236 — 사용 가이드에 설명 이미지·영상을 넣고 재현 가능한 캡처 파이프라인을 둠

갱신: 2026-10-22

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1236/사용-가이드에-설명-이미지영상을-넣고-재현-가능한-캡처-파이프라인을-둠)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
가이드 전용 목 데이터 프리셋(helpDemo, 기본 목은 그대로)으로 Playwright 가 화면을 캡처·녹화하고, sharp/ffmpeg 로 WebP·MP4·WebM 을 만들어 public/help 에 둡니다. 본문은 이미지 확대·영상 자동 재생(화면에 들어올 때만, reduced-motion 존중)으로 보여 줍니다.
```

### Linear 댓글 원문

#### 댓글 c0da928f-88e8-4981-98ca-71de60f08d47

```json
{
  "id": "c0da928f-88e8-4981-98ca-71de60f08d47",
  "attachments": [],
  "createdAt": "2026-10-18T13:45:17.841Z",
  "updatedAt": "2026-10-18T13:45:17.798Z",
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
번호 안내: 커밋 3161dc04 는 영상(이 이슈, APP-1236)인데 제목은 APP-1235 로, bf365d35 는 SEO(Linear 에서는 APP-1235)인데 제목은 APP-1236 으로 서로 바뀌어 있습니다. 이미 main 에 push 된 이력이라 고치지 않았습니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1236",
  "uuid": "97091248-765f-4fb4-a185-6e84ad8f37f9",
  "title": "사용 가이드에 설명 이미지·영상을 넣고 재현 가능한 캡처 파이프라인을 둠",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1236/사용-가이드에-설명-이미지영상을-넣고-재현-가능한-캡처-파이프라인을-둠",
  "gitBranchName": "feature/app-1236-사용-가이드에-설명-이미지영상을-넣고-재현-가능한",
  "createdAt": "2026-10-18T12:15:54.629Z",
  "updatedAt": "2026-10-18T13:45:16.905Z",
  "archivedAt": null,
  "completedAt": "2026-10-18T13:42:57.881Z",
  "startedAt": "2026-10-18T12:15:54.692Z",
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [
    "heymoa-web",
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
      "startedAt": "2026-10-18T12:15:54.629Z",
      "endedAt": "2026-10-18T13:42:57.906Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-18T13:42:57.906Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "f09e9835-8f5f-4b1f-8fce-05bfd7f1139c",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1235",
        "title": "HeyMoa·헤이모아 검색 노출(SEO)을 사이트 전체에서 높임"
      },
      {
        "id": "APP-1232",
        "title": "사용 가이드에서 찾고 싶은 낱말을 검색할 수 없습니다"
      }
    ],
    "duplicateOf": null
  }
}
```
