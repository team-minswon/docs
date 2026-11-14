# APP-1445 — 「내 에이전트」 빈 대화를 상태별 예시 칩으로 바꿔 처음 사용자도 쓸 수 있게 한다

갱신: 2026-11-14

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1445/내-에이전트-빈-대화를-상태별-예시-칩으로-바꿔-처음-사용자도-쓸-수-있게-한다)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
## 문제

새 대화 빈 상태가 회의록을 전제한 예시(「이 회의에서 정한 것과 남은 일을 정리해줘」 등)만 보여 줘서, 회의를 아직 기록하지 않은 처음 사용자에게 맞지 않았다.

## 변경

* 가운데 정렬 + 짧은 라벨 칩(2×2, 좁으면 1열). 칩을 누르면 긴 문장이 입력창에 **채워지기만** 한다(바로 전송하지 않음). 범위가 필요한 칩은 회의록 범위 칩도 함께 붙인다.
* 상태별 칩
  * 시작한 회의 0개: 「첫 회의를 기록하면 결정과 할 일을 정리해 드려요」 + \[새 회의 기록\](셸의 새 회의 경로 재사용). 칩은 웹에서 찾기, 할 일 만들기(프로젝트가 있을 때만).
  * 회의 있음, 노트 밖: 최근 결정 · 바뀐 결정 · 남은 할 일 · 지난 회의 요약(가장 최근 회의 제목과 범위 칩).
  * 노트 화면: 이 회의 결정 · 이 회의 요약 · 바뀐 결정 · 할 일로 만들기(검토본에 액션 아이템이 있을 때만, 없으면 웹에서 찾기).
* 계측 `chat_example_clicked`에 `state`(first·workspace·note)를 더했고, kind 값을 칩 종류로 바꿨다. 문장·id·제목은 싣지 않는다.
* ko/en 메시지.

## 에이전트 능력 확인(ai dev 기준)

* 결정 현재 값·이력: `proposals_search`·`proposal_open`, 할 일: `workspace_search_tasks`·`heymoa_create_task`(프로젝트 필요), 요약: `meeting_summary`, 웹: `web_search`(사용자가 직접 요구할 때).
* 제품 사용법을 답할 자료·도구가 없어서 「HeyMoa로 무엇을 할 수 있어?」 예시는 넣지 않았다.

## 확인

* MSW 빈 워크스페이스(`01K0000000009`)와 기본 워크스페이스, 노트 화면에서 1440 폭으로 확인했다.
* vitest(세 상태), lint, typecheck, build를 통과했다.
```

### Linear 댓글 원문

조회된 댓글 없음.

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1445",
  "uuid": "ae79859a-fa98-45bc-95a9-8e8458711879",
  "title": "「내 에이전트」 빈 대화를 상태별 예시 칩으로 바꿔 처음 사용자도 쓸 수 있게 한다",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1445/내-에이전트-빈-대화를-상태별-예시-칩으로-바꿔-처음-사용자도-쓸-수-있게-한다",
  "gitBranchName": "feature/app-1445-「내-에이전트」-빈-대화를-상태별-예시",
  "createdAt": "2026-10-24T17:05:28.389Z",
  "updatedAt": "2026-10-24T17:32:11.098Z",
  "archivedAt": null,
  "completedAt": "2026-10-24T17:32:11.081Z",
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
      "startedAt": "2026-10-24T17:05:28.389Z",
      "endedAt": "2026-10-24T17:32:11.091Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-24T17:32:11.091Z",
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
    "relatedTo": [],
    "duplicateOf": null
  }
}
```

### 선정 당시 프로젝트·상위 이슈

```json
{
  "id": "APP-1445",
  "uuid": "ae79859a-fa98-45bc-95a9-8e8458711879",
  "title": "「내 에이전트」 빈 대화를 상태별 예시 칩으로 바꿔 처음 사용자도 쓸 수 있게 한다",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "status": "Done",
  "statusType": "completed",
  "project": null,
  "projectId": null,
  "parentId": null,
  "createdAt": "2026-10-24T17:05:28.389Z",
  "updatedAt": "2026-10-24T17:32:11.098Z",
  "url": "https://linear.app/minswon/issue/APP-1445/내-에이전트-빈-대화를-상태별-예시-칩으로-바꿔-처음-사용자도-쓸-수-있게-한다"
}
```
