# APP-936 — 채팅 턴 컨텍스트를 server 읽기로 가져와 checkpoint에 고정

갱신: 2026-10-16

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-936/채팅-턴-컨텍스트를-server-읽기로-가져와-checkpoint에-고정)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Backlog`, 우선순위 `Low`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

```markdown
## 배경

지금 채팅 턴의 노트 상태(`noteStates`)와 턴 시각(`requestedAt`)은 server가 턴 시작 때 찍어 시작·재개 요청에 실어 보낸다(push, <issue id="9ad0c19e-db86-47b7-a272-36737119eacd" href="https://linear.app/minswon/issue/APP-927/에이전트-쓰기용-내부-경로와-턴-노트-상태">APP-927</issue>·<issue id="6e5220e8-de2f-4262-a54c-12aca6df318c" href="https://linear.app/minswon/issue/APP-928/채팅-agent의-상태별-컨텍스트와-지시문-층">APP-928</issue>). 이 방식은 ai 요청 스키마가 모르는 필드를 거절해서 "ai 먼저 배포"라는 예외 순서를 만들고, server에 저장 칸과 전송 플래그를 남긴다.

<issue id="5c23ec33-6850-4fbf-afb5-ba18ed7c4494" href="https://linear.app/minswon/issue/APP-935/기존-에이전트-컨텍스트-읽기의-턴-확인과-분석-흐름-상태-제공">APP-935</issue>가 `/internal/v1/notes/{noteId}/context` 응답에 분석 흐름 상태를 더하고, 기존 컨텍스트 읽기에 턴 확인(`requestedBy`·`turnId`)을 받게 하면, ai는 매 턴 이미 당겨 가는 응답에서 상태를 읽을 수 있다(pull). 그러면 ai → server 상호작용이 "턴에 묶인 내부 API 호출" 한 패턴이 된다. 이번 프로젝트에서는 push를 유지했고(사용자 결정), 이 이슈가 pull 전환을 맡는다.

## 하는 것

- [ ] `HttpContextSource`의 두 읽기(`/notes/{id}/context`, `/workspaces/{id}/notes`)에 `requestedBy`(userId)·`turnId`를 싣는다
- [ ] 턴 시작 때 `/context`에서 읽은 노트 상태와 턴 시작 시각을 그래프 state(checkpoint)에 고정하고, 재개 때는 그 값으로 profile을 고른다. profile 고르기가 그래프 안 첫 노드로 들어온다
- [ ] 요청 스키마의 `note_states`·`requested_at`과 `openapi3-ai.yml`의 두 필드를 걷어낸다(계약 정본 수정)
- [ ] 측정 도구의 노트 상태 조건을 `/context` 응답 기반으로 바꾼다

## 안 하는 것

* server의 필수화와 push 경로 제거 — server 정리 이슈(이 이슈 배포 뒤)
* 새 읽기 경로의 `turnId` 전달 — <issue id="1b84f9bc-3bc8-4f1f-9cb7-3f85b8b352d8" href="https://linear.app/minswon/issue/APP-929/채팅-agent의-heymoa-쓰기-provider">APP-929</issue>

## 완료 기준

- [ ] 턴 시작과 승인 재개에서 같은 노트 상태와 시각으로 같은 profile이 골라진다(재개 사이에 노트 상태가 바뀌어도)
- [ ] 두 컨텍스트 읽기 요청에 `requestedBy`·`turnId`가 실린다(server 짝 검사로 확인)
- [ ] 첫 글자 지연이 `profiles.yml`의 되돌리는 신호를 넘지 않는다. 지시문 받기가 지도 뒤로 직렬이 되므로 <issue id="6e5220e8-de2f-4262-a54c-12aca6df318c" href="https://linear.app/minswon/issue/APP-928/채팅-agent의-상태별-컨텍스트와-지시문-층">APP-928</issue> 기준선과 같은 표본으로 잰다
- [ ] 요청 스키마에 두 필드가 없고, 옛 server(필드를 보내지 않음)와 함께 돈다

## 위험과 열린 질문

* **턴 시각을 누가 정하나.** 사용자는 턴 시각을 server가 정하기로(Asia/Seoul, server와 계약 통일) 결정했다. pull이면 ai가 찍게 되어 그 결정을 다시 확인해야 한다. 착수 전에 정한다
* 지시문 받기가 직렬이 되어 첫 글자 지연이 늘 수 있다. 재야 안다

---

* 선행: <issue id="5c23ec33-6850-4fbf-afb5-ba18ed7c4494" href="https://linear.app/minswon/issue/APP-935/기존-에이전트-컨텍스트-읽기의-턴-확인과-분석-흐름-상태-제공">APP-935</issue> (server가 상태 필드와 턴 확인을 먼저 연다), <issue id="1b84f9bc-3bc8-4f1f-9cb7-3f85b8b352d8" href="https://linear.app/minswon/issue/APP-929/채팅-agent의-heymoa-쓰기-provider">APP-929</issue> (ai 읽기 어댑터의 `turnId` 전달)
* 후속: server 정리 이슈
* 관련: <issue id="6e5220e8-de2f-4262-a54c-12aca6df318c" href="https://linear.app/minswon/issue/APP-928/채팅-agent의-상태별-컨텍스트와-지시문-층">APP-928</issue> (push 구현)
* PRD: docs `projects/PRO-56-인앱-에이전트-도구와-컨텍스트/prd.md`
* 우선순위: 지금 push가 동작하고 플래그로 막혀 있어 Low로 둔다
```

## 댓글 원문

조회된 댓글 없음.

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-936",
  "uuid": "080168a1-0336-4a78-9849-9c2a304535a0",
  "title": "채팅 턴 컨텍스트를 server 읽기로 가져와 checkpoint에 고정",
  "priority": {
    "value": 4,
    "name": "Low"
  },
  "url": "https://linear.app/minswon/issue/APP-936/채팅-턴-컨텍스트를-server-읽기로-가져와-checkpoint에-고정",
  "gitBranchName": "feature/app-936-채팅-턴-컨텍스트를-server-읽기로-가져와-checkpoint에",
  "createdAt": "2026-10-07T01:33:14.411Z",
  "updatedAt": "2026-10-07T01:33:29.466Z",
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
    "heymoa-ai",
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
      "startedAt": "2026-10-07T01:33:14.411Z",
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
    "blocks": [
      {
        "id": "APP-937",
        "title": "턴 노트 상태 전송 경로 제거와 컨텍스트 읽기 턴 확인 필수화"
      }
    ],
    "blockedBy": [
      {
        "id": "APP-929",
        "title": "채팅 agent의 heymoa 쓰기 provider"
      },
      {
        "id": "APP-935",
        "title": "기존 에이전트 컨텍스트 읽기의 턴 확인과 분석 흐름 상태 제공"
      }
    ],
    "relatedTo": [
      {
        "id": "APP-928",
        "title": "채팅 agent의 상태별 컨텍스트와 지시문 층"
      },
      {
        "id": "APP-927",
        "title": "에이전트 쓰기용 내부 경로와 턴 노트 상태"
      }
    ],
    "duplicateOf": null
  }
}
```
