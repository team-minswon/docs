# APP-935 — 기존 에이전트 컨텍스트 읽기의 턴 확인과 분석 흐름 상태 제공

갱신: 2026-10-16

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-935/기존-에이전트-컨텍스트-읽기의-턴-확인과-분석-흐름-상태-제공)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Backlog`, 우선순위 `Low`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

```markdown
## 배경

<issue id="9ad0c19e-db86-47b7-a272-36737119eacd" href="https://linear.app/minswon/issue/APP-927/에이전트-쓰기용-내부-경로와-턴-노트-상태">APP-927</issue>에서 새로 연 에이전트 내부 읽기는 `requestedBy`·`turnId`를 받아, 그 턴이 진행 중이고 대화 소유자가 요청자인지 확인한다. 그런데 ai 채팅이 매 턴 부르는 기존 두 경로는 아직 내부 토큰만으로 읽힌다: `/internal/v1/notes/{noteId}/context`, `/internal/v1/workspaces/{workspaceId}/notes`. 같은 노트 데이터를 옆 경로에서는 더 약한 확인으로 읽을 수 있는 셈이고, 계약 미러 뒤 보안 스캔도 이 차이를 짚었다.

두 경로를 부르는 곳은 ai 채팅 실행기(`HttpContextSource`) 하나뿐이다(확인함). 그래서 턴에 묶을 수 있다.

같은 흐름에서 턴 노트 상태를 server가 실어 보내는 방식(push)을 ai가 읽어 가는 방식(pull)으로 옮길 준비도 한다. `/context` 응답에 분석 흐름 상태를 더하면, ai는 이미 당겨 가는 응답에서 profile 판단 재료를 얻는다. 이번 프로젝트에서는 push를 유지하기로 했고(사용자 결정), pull 전환은 이 이슈와 후속 두 이슈가 맡는다.

## 하는 것

- [ ] 두 기존 경로가 선택 쿼리 파라미터 `requestedBy`·`turnId`를 받는다. 값이 오면 새 읽기 경로와 같은 검사를 한다(진행 중인 턴, 소유자, 멤버)
- [ ] 값이 없을 때는 설정 하나로 정한다: 꺼짐(기본)이면 지금처럼 통과, 켜짐이면 거절. 옛 ai와 함께 돌아도 깨지지 않는다
- [ ] `/internal/v1/notes/{noteId}/context` 응답에 분석 흐름 상태(`analysisFlowStatus`, 값은 공개 `MeetingAnalysisFlowResponse.status`와 같은 이름)를 더한다
- [ ] 계약 미러: `openapi3-server.yml`, `contracts/agent-chat-flow.md` §3의 에이전트 읽기 줄

## 안 하는 것

* ai가 두 값을 싣고 pull로 바꾸는 일 — ai 후속 이슈
* 설정을 켜서 필수화하고 push 경로(`note_states`·전송 플래그)를 걷어내는 일 — ai 배포 뒤 server 후속 이슈
* 다른 기존 내부 읽기(`/transcript`, `/proposal-changes`, `/projects/{id}/knowledge/*`)는 분석·실시간 lane도 불러서 턴에 묶을 수 없다

## 완료 기준

- [ ] API 테스트: 값을 실으면 끝난 턴·다른 소유자·비멤버를 새 읽기 경로와 같은 코드로 거절한다
- [ ] API 테스트: 값이 없고 설정이 꺼져 있으면 지금처럼 응답하고, 켜져 있으면 거절한다
- [ ] `/context` 응답에 `analysisFlowStatus`가 있고, 지금의 ai가 그 필드를 무시하고 그대로 동작한다
- [ ] 계약 미러 커밋 SHA가 이슈에 남는다

---

* 선행: 없음 (server 먼저 배포해도 옛 ai와 호환)
* 후속: ai 후속 이슈(턴 컨텍스트 pull), server 정리 이슈
* 관련: <issue id="9ad0c19e-db86-47b7-a272-36737119eacd" href="https://linear.app/minswon/issue/APP-927/에이전트-쓰기용-내부-경로와-턴-노트-상태">APP-927</issue> (새 읽기 경로의 턴 확인), <issue id="1b84f9bc-3bc8-4f1f-9cb7-3f85b8b352d8" href="https://linear.app/minswon/issue/APP-929/채팅-agent의-heymoa-쓰기-provider">APP-929</issue> (ai 읽기 어댑터)
* PRD: docs `projects/PRO-56-인앱-에이전트-도구와-컨텍스트/prd.md`
* 설계 근거: docs `projects/PRO-56-인앱-에이전트-도구와-컨텍스트/spec/APP-927/spec.md` 「범위 밖」·「검토한 다른 안」
* 우선순위: 내부 토큰이 새지 않는 한 실제 노출은 없어 Low로 둔다
```

## 댓글 원문

조회된 댓글 없음.

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-935",
  "uuid": "5c23ec33-6850-4fbf-afb5-ba18ed7c4494",
  "title": "기존 에이전트 컨텍스트 읽기의 턴 확인과 분석 흐름 상태 제공",
  "priority": {
    "value": 4,
    "name": "Low"
  },
  "url": "https://linear.app/minswon/issue/APP-935/기존-에이전트-컨텍스트-읽기의-턴-확인과-분석-흐름-상태-제공",
  "gitBranchName": "feature/app-935-기존-에이전트-컨텍스트-읽기의-턴-확인과-분석-흐름",
  "createdAt": "2026-10-07T01:32:57.725Z",
  "updatedAt": "2026-10-09T17:49:12.981Z",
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
      "startedAt": "2026-10-07T01:32:57.725Z",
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
        "id": "APP-936",
        "title": "채팅 턴 컨텍스트를 server 읽기로 가져와 checkpoint에 고정"
      }
    ],
    "blockedBy": [
      {
        "id": "APP-1049",
        "title": "인앱 에이전트 내부 경로 — 모듈 구조 위 재구현과 dev 병합"
      }
    ],
    "relatedTo": [
      {
        "id": "APP-927",
        "title": "에이전트 쓰기용 내부 경로와 턴 노트 상태"
      },
      {
        "id": "APP-929",
        "title": "채팅 agent의 heymoa 쓰기 provider"
      },
      {
        "id": "APP-938",
        "title": "에이전트 내부 경로를 대화 카드 범위로 제한"
      },
      {
        "id": "APP-937",
        "title": "턴 노트 상태 전송 경로 제거와 컨텍스트 읽기 턴 확인 필수화"
      }
    ],
    "duplicateOf": null
  }
}
```
