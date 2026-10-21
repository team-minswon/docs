# APP-1223 — 회의 정보와 용어 사전이 전사 인식에 쓰이지 않습니다 (맥락 전송 스위치가 꺼져 있음)

갱신: 2026-10-22

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1223/회의-정보와-용어-사전이-전사-인식에-쓰이지-않습니다-맥락-전송-스위치가-꺼져-있음)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
운영 태스크 정의에 `SONIOX_CONTEXT_MEETING_ENABLED` 가 없어 `soniox.context.meeting-enabled` 가 기본값 false 입니다. 처리방침 개정(<issue id="d5b471ce-e825-4a05-b7ec-54d0c181b34f" href="https://linear.app/minswon/issue/APP-1196/처리방침약관이-현재-서비스의-전송보관-항목과-맞지-않습니다">APP-1196</issue>·1217)과 용어 사전·회의 맥락 화면(PRO-61)이 나갔으므로 `deploy/ecs/taskdef.json` 의 환경변수에 `SONIOX_CONTEXT_MEETING_ENABLED=true` 를 더해 켭니다. 끄려면 이 줄을 지우고 배포합니다(코드 변경 없음). 켜진 뒤 첫 전사 연결에서 `전사 맥락 조립 완료` 로그와 연결 성공을 확인합니다.
```

### Linear 댓글 원문

조회된 댓글 없음.

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1223",
  "uuid": "cc60c9c9-fb71-4149-b539-225736b12e8c",
  "title": "회의 정보와 용어 사전이 전사 인식에 쓰이지 않습니다 (맥락 전송 스위치가 꺼져 있음)",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-1223/회의-정보와-용어-사전이-전사-인식에-쓰이지-않습니다-맥락-전송-스위치가-꺼져-있음",
  "gitBranchName": "feature/app-1223-회의-정보와-용어-사전이-전사-인식에-쓰이지-않습니다",
  "createdAt": "2026-10-18T10:43:34.445Z",
  "updatedAt": "2026-10-18T10:43:52.128Z",
  "archivedAt": null,
  "completedAt": "2026-10-18T10:43:52.106Z",
  "startedAt": "2026-10-18T10:43:34.504Z",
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
      "id": "45de90a5-d11f-4c69-aeb4-0f71572e0cd9",
      "title": "[APP-1223] 운영에서 회의 정보를 전사 인식 맥락으로 보냅니다",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/484"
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
      "startedAt": "2026-10-18T10:43:34.445Z",
      "endedAt": "2026-10-18T10:43:52.122Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-18T10:43:52.122Z",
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
        "id": "APP-1196",
        "title": "처리방침·약관이 현재 서비스의 전송·보관 항목과 맞지 않습니다"
      }
    ],
    "duplicateOf": null
  }
}
```
