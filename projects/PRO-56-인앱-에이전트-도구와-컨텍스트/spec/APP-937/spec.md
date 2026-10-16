# APP-937 — 턴 노트 상태 전송 경로 제거와 컨텍스트 읽기 턴 확인 필수화

갱신: 2026-10-16

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-937/턴-노트-상태-전송-경로-제거와-컨텍스트-읽기-턴-확인-필수화)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Backlog`, 우선순위 `Low`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

```markdown
## 배경

<issue id="080168a1-0336-4a78-9849-9c2a304535a0" href="https://linear.app/minswon/issue/APP-936/채팅-턴-컨텍스트를-server-읽기로-가져와-checkpoint에-고정">APP-936</issue>이 배포되면 ai는 노트 상태와 턴 시각을 server 읽기(`/context`)에서 가져와 자기 checkpoint에 고정하고, 기존 컨텍스트 읽기에 `requestedBy`·`turnId`를 싣는다. 그러면 server가 턴 시작 때 노트 상태를 찍어 실어 보내던 경로(push)는 쓰는 곳이 없어지고, 두 컨텍스트 읽기의 턴 확인을 필수로 바꿀 수 있다. 이 이슈로 pull 전환이 끝나고, ai → server는 모두 턴에 묶인 내부 API 호출 한 패턴이 된다.

## 하는 것

- [ ] <issue id="5c23ec33-6850-4fbf-afb5-ba18ed7c4494" href="https://linear.app/minswon/issue/APP-935/기존-에이전트-컨텍스트-읽기의-턴-확인과-분석-흐름-상태-제공">APP-935</issue>의 설정을 켜서 두 컨텍스트 읽기(`/notes/{id}/context`, `/workspaces/{id}/notes`)에 턴 확인을 필수로 한다. 설정 자체를 지우고 항상 필수로 할지는 착수 때 정한다
- [ ] push 경로를 걷어낸다: 턴 생성 때의 노트 상태 스냅샷, 시작·재개 요청의 `noteStates`·`requestedAt`, 전송 설정 `agent-chat.turn-context.enabled`
- [ ] `agent_chat_messages.note_states` 칸은 코드에서 안 쓰게 하고, 칸 삭제는 data-migration 규칙(되돌릴 계획을 SQL 주석에)에 따라 이 이슈에서 할지 착수 때 정한다
- [ ] 계약 미러: `contracts/agent-chat-flow.md` §3의 턴 노트 상태 줄, <issue id="9ad0c19e-db86-47b7-a272-36737119eacd" href="https://linear.app/minswon/issue/APP-927/에이전트-쓰기용-내부-경로와-턴-노트-상태">APP-927</issue> spec 7절 대체 메모

## 안 하는 것

* ai 쪽 변경 — <issue id="080168a1-0336-4a78-9849-9c2a304535a0" href="https://linear.app/minswon/issue/APP-936/채팅-턴-컨텍스트를-server-읽기로-가져와-checkpoint에-고정">APP-936</issue>
* 다른 기존 내부 읽기의 턴 확인 — 분석·실시간 lane도 불러서 대상이 아니다

## 완료 기준

- [ ] API 테스트: 두 컨텍스트 읽기가 `turnId` 없이 오면 거절된다
- [ ] 시작·재개 요청 본문에 `noteStates`·`requestedAt`이 없다(<issue id="080168a1-0336-4a78-9849-9c2a304535a0" href="https://linear.app/minswon/issue/APP-936/채팅-턴-컨텍스트를-server-읽기로-가져와-checkpoint에-고정">APP-936</issue> 배포 뒤의 ai와 짝 검사)
- [ ] `./gradlew spotlessCheck build` 통과

---

* 선행: <issue id="080168a1-0336-4a78-9849-9c2a304535a0" href="https://linear.app/minswon/issue/APP-936/채팅-턴-컨텍스트를-server-읽기로-가져와-checkpoint에-고정">APP-936</issue> (ai가 두 값을 싣고 pull로 바뀐 뒤 배포돼 있어야 한다)
* 후속: 없음
* 관련: <issue id="9ad0c19e-db86-47b7-a272-36737119eacd" href="https://linear.app/minswon/issue/APP-927/에이전트-쓰기용-내부-경로와-턴-노트-상태">APP-927</issue>, <issue id="5c23ec33-6850-4fbf-afb5-ba18ed7c4494" href="https://linear.app/minswon/issue/APP-935/기존-에이전트-컨텍스트-읽기의-턴-확인과-분석-흐름-상태-제공">APP-935</issue>
* PRD: docs `projects/PRO-56-인앱-에이전트-도구와-컨텍스트/prd.md`
* 우선순위: 동작 중인 push를 정리하는 일이라 Low로 둔다
```

## 댓글 원문

조회된 댓글 없음.

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-937",
  "uuid": "7e32d7ea-ff70-424f-a153-c8a96d7c2801",
  "title": "턴 노트 상태 전송 경로 제거와 컨텍스트 읽기 턴 확인 필수화",
  "priority": {
    "value": 4,
    "name": "Low"
  },
  "url": "https://linear.app/minswon/issue/APP-937/턴-노트-상태-전송-경로-제거와-컨텍스트-읽기-턴-확인-필수화",
  "gitBranchName": "feature/app-937-턴-노트-상태-전송-경로-제거와-컨텍스트-읽기-턴",
  "createdAt": "2026-10-07T01:33:27.881Z",
  "updatedAt": "2026-10-07T01:33:29.254Z",
  "archivedAt": null,
  "completedAt": null,
  "startedAt": null,
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Backlog",
  "statusType": "backlog",
  "labels": [
    "heymoa-server",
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
      "startedAt": "2026-10-07T01:33:27.881Z",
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
  "relations": {
    "blocks": [],
    "blockedBy": [
      {
        "id": "APP-936",
        "title": "채팅 턴 컨텍스트를 server 읽기로 가져와 checkpoint에 고정"
      }
    ],
    "relatedTo": [
      {
        "id": "APP-927",
        "title": "에이전트 쓰기용 내부 경로와 턴 노트 상태"
      },
      {
        "id": "APP-935",
        "title": "기존 에이전트 컨텍스트 읽기의 턴 확인과 분석 흐름 상태 제공"
      }
    ],
    "duplicateOf": null
  }
}
```
