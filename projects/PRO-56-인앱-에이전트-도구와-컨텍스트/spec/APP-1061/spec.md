# APP-1061 — 채팅 웹 검색이 사용자가 준 주소를 열지 못하고 다시 검색함

갱신: 2026-10-16

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1061/채팅-웹-검색이-사용자가-준-주소를-열지-못하고-다시-검색함)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Todo`, 우선순위 `Medium`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

```markdown
운영에서 「[heymoa.app](<http://heymoa.app>)」을 주자 웹 검색이 그 주소를 검색어로 돌려 엉뚱한 서비스(Heym 등)만 찾았습니다. 지금 웹 도구는 OpenRouter `openrouter:web_search`(parallel·fast) 검색뿐이고 페이지를 직접 읽지 못합니다. 신생 사이트는 검색 색인에 거의 없습니다.

할 일(설계부터): 사용자가 메시지에 준 http(s) 주소만 직접 읽는 도구. 허용 범위(사용자 메시지에 있던 주소만, 사설 IP·로컬 차단), 크기·시간 상한, 본문 정제, 인용 출처 표기, 회의 원문이 주소를 시키는 간접 지시 차단. 새 on/off 스위치 없이.
```

## 댓글 원문

조회된 댓글 없음.

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1061",
  "uuid": "3adc6730-bfef-40df-ad40-f444fb073757",
  "title": "채팅 웹 검색이 사용자가 준 주소를 열지 못하고 다시 검색함",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1061/채팅-웹-검색이-사용자가-준-주소를-열지-못하고-다시-검색함",
  "gitBranchName": "feature/app-1061-채팅-웹-검색이-사용자가-준-주소를-열지-못하고-다시",
  "createdAt": "2026-10-12T01:47:06.058Z",
  "updatedAt": "2026-10-15T10:33:20.033Z",
  "archivedAt": null,
  "completedAt": null,
  "startedAt": null,
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Todo",
  "statusType": "unstarted",
  "labels": [
    "heymoa-ai",
    "Feature"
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
      "startedAt": "2026-10-12T01:47:06.058Z",
      "endedAt": "2026-10-15T10:33:20.027Z"
    },
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-15T10:33:20.027Z",
      "endedAt": null
    }
  ],
  "createdBy": "이민형",
  "createdById": "3977c146-6f60-4340-89c5-9d1331c41711",
  "assignee": "이민형",
  "assigneeId": "3977c146-6f60-4340-89c5-9d1331c41711",
  "project": "[PRO-56] 인앱 에이전트 도구와 컨텍스트",
  "projectId": "63a78939-3f66-4ad6-a11f-084c240ba211",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "f09e9835-8f5f-4b1f-8fce-05bfd7f1139c",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [],
    "duplicateOf": null
  }
}
```
