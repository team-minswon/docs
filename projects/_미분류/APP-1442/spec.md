# APP-1442 — 「내 에이전트」 입력창을 개편 전 형태로 되돌리고 범위 칩 줄바꿈만 남김

갱신: 2026-11-14

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1442/내-에이전트-입력창을-개편-전-형태로-되돌리고-범위-칩-줄바꿈만-남김)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

<issue id="d52b506f-f22e-4d4e-8025-f3473da69970" label="APP-1436" href="https://linear.app/minswon/issue/APP-1436/내-에이전트-패널-화면-개편-머리글진행-줄기록빈-상태멘션-web" />에서 바꾼 입력창(범위 칩 줄, 「회의록」 버튼, 플레이스홀더 문구 등)이 쓰기 불편하다는 판단에 따라 개편 전(be39bf20) 입력창으로 되돌린다.

## 범위

* `chat-composer`·`mention-input`을 be39bf20 그대로 복원한다. 범위 칩은 다시 문장 안에 들어가고, 플레이스홀더는 「@로 프로젝트·회의록을 참조해 물어보세요」, 버튼은 오른쪽 보내기/중지만 둔다
* 하나만 남긴다: 범위 칩 제목은 말줄임 없이 칩 안에서 줄을 바꾼다(`whitespace-normal`, `word-break: keep-all`, `overflow-wrap: anywhere`)
* 머리글, 진행 줄, 본문, 기록, 빈 상태, 레일, @ 목록 등 입력창 밖 개편 요소는 그대로 둔다. @ 목록의 `id`만 연결한다
* 단위 테스트와 e2e(agent-panel) 셀렉터를 바뀐 입력창에 맞춘다

## 완료 기준

* lint, typecheck, test:run, build, agent-panel·chat 관련 smoke e2e 통과
```

### Linear 댓글 원문

조회된 댓글 없음.

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1442",
  "uuid": "e70e81d3-bf26-442c-808d-43090c7fc30c",
  "title": "「내 에이전트」 입력창을 개편 전 형태로 되돌리고 범위 칩 줄바꿈만 남김",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1442/내-에이전트-입력창을-개편-전-형태로-되돌리고-범위-칩-줄바꿈만-남김",
  "gitBranchName": "feature/app-1442-「내-에이전트」-입력창을-개편-전",
  "createdAt": "2026-10-24T16:57:14.507Z",
  "updatedAt": "2026-10-24T17:32:22.493Z",
  "archivedAt": null,
  "completedAt": "2026-10-24T17:32:22.475Z",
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
    "heymoa-web",
    "Improvement"
  ],
  "attachments": [],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "1a84957b-42f3-41b0-a825-cb56849ce7b3",
        "name": "Backlog",
        "type": "backlog"
      },
      "startedAt": "2026-10-24T16:57:14.507Z",
      "endedAt": "2026-10-24T17:32:22.486Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-24T17:32:22.486Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "41437c18-1da5-4b1c-8206-958bf0fc96c5",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1436",
        "title": "「내 에이전트」 패널 화면 개편 — 머리글·진행 줄·기록·빈 상태·멘션 (web)"
      }
    ],
    "duplicateOf": null
  }
}
```

### 선정 당시 프로젝트·상위 이슈

```json
{
  "id": "APP-1442",
  "uuid": "e70e81d3-bf26-442c-808d-43090c7fc30c",
  "title": "「내 에이전트」 입력창을 개편 전 형태로 되돌리고 범위 칩 줄바꿈만 남김",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "status": "Done",
  "statusType": "completed",
  "project": null,
  "projectId": null,
  "parentId": null,
  "createdAt": "2026-10-24T16:57:14.507Z",
  "updatedAt": "2026-10-24T17:32:22.493Z",
  "url": "https://linear.app/minswon/issue/APP-1442/내-에이전트-입력창을-개편-전-형태로-되돌리고-범위-칩-줄바꿈만-남김"
}
```
