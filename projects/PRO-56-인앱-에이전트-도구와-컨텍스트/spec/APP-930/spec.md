# APP-930 — 승인한 에이전트 변경의 화면 반영

갱신: 2026-10-18

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-930/승인한-에이전트-변경의-화면-반영)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

````markdown
## 배경

채팅 턴이 끝나면 web은 채팅 메시지 캐시만 다시 읽습니다(`lib/chat/use-chat-turn.ts`의 `reconcile`). 그래서 에이전트가 승인을 받아 할 일이나 검토 항목을 바꿔도, 옆에 열린 검토 보드와 할 일 목록은 새로고침하기 전까지 옛 값을 보여 줍니다.

승인 카드(`ApprovalPrompt`)는 카드 한 줄과 도구 인자 키·값 표를 보여 줍니다. 인자가 id 위주이면 사람은 무엇이 바뀌는지 판단할 수 없습니다. 회의 전사 속 문장이 모델을 꾀어 낸 변경을 사람이 알아채야 하는 마지막 자리가 이 카드입니다.

이 작업이 끝나면 승인한 변경이 성공한 순간 해당 화면이 바뀐 값을 보여 주고, 카드는 무엇이 어떻게 바뀌는지 읽히게 보여 줍니다.

```mermaid
flowchart LR
    R["tool_call_result<br/>성공 · 바뀐 대상"] --> K{"대상 종류"}
    K -->|"검토 항목"| A["검토 · 분석 흐름 캐시"]
    K -->|"할 일"| B["프로젝트 할 일 캐시"]
    K -->|"화자"| C["전사 캐시"]
    K -->|"회의"| D["노트 목록 캐시"]
    F["tool_call_result<br/>실패"] --> X["무효화하지 않음"]
```

## 하는 것

- [ ] **화면 갱신**: 성공한 쓰기 도구 결과를 받으면 바뀐 대상의 종류에 맞는 캐시를 무효화합니다. 검토 보드가 확정 뒤에 쓰는 묶음(`getGetMeetingReviewQueryKey`·`getGetAnalysisFlowQueryKey`·`isProjectTaskQueryKey`)과 스크립트 화면의 전사 갱신을 재사용합니다. 무효화는 턴이 끝날 때가 아니라 그 도구 결과를 받은 순간에 합니다
- [ ] **실패는 그대로**: 실패한 쓰기 결과에는 무효화하지 않습니다
- [ ] **승인 카드**: 카드 한 줄이 대상의 내용과 바뀌기 전후 값을 보여 줍니다. 메일 카드는 받는 사람과 본문 전문을 보여 줍니다. 인자 표는 접어 둡니다
- [ ] **모르는 대상**: 처음 보는 대상 종류는 무효화 없이 지금처럼 요약 문장으로 보여 줍니다

## 안 하는 것

* 턴 요청 형식 변경 — 화면 식별 값을 보내지 않습니다. 상태는 server가 판단합니다
* 카드 문구를 만드는 것 — <issue id="1b84f9bc-3bc8-4f1f-9cb7-3f85b8b352d8" href="https://linear.app/minswon/issue/APP-929/채팅-agent의-heymoa-쓰기-provider">APP-929</issue>가 만듭니다. 여기서는 보여 주는 방식만 바꿉니다
* 회의 생성 뒤 그 화면으로 자동 이동 — 대상 칩을 누르면 이동하는 기존 동작으로 충분합니다

## 완료 기준

- [ ] 검토 보드, 할 일 목록, 노트 목록, 스크립트 화면을 연 채로 채팅에서 각 변경을 승인하면 새로고침 없이 바뀐 값이 보입니다
- [ ] 권한 없음이나 버전 충돌로 실패하면 화면 값이 그대로입니다
- [ ] 승인 카드에서 도구 이름을 몰라도 무엇이 어떻게 바뀌는지 읽힙니다
- [ ] 대상 종류를 모르는 도구 결과가 와도 화면이 깨지지 않습니다

## 위험과 열린 질문

* 성공한 쓰기를 알리는 방식을 <issue id="1b84f9bc-3bc8-4f1f-9cb7-3f85b8b352d8" href="https://linear.app/minswon/issue/APP-929/채팅-agent의-heymoa-쓰기-provider">APP-929</issue>와 함께 spec에서 정합니다. 지금 `ToolTarget.kind`는 note·project·query 셋이고, web은 모르는 kind를 받으면 요약으로 대신 보여 주므로 kind를 늘리는 방식은 호환됩니다
* 승인 카드를 여러 건 묶기로 정하면 이 이슈가 묶인 카드 모양을 먼저 받아 배포해야 하고, 선행 관계가 바뀝니다

---

* 선행: <issue id="1b84f9bc-3bc8-4f1f-9cb7-3f85b8b352d8" href="https://linear.app/minswon/issue/APP-929/채팅-agent의-heymoa-쓰기-provider">APP-929</issue>
* 후속: 없음
* PRD: docs `projects/PRO-56-인앱-에이전트-도구와-컨텍스트/prd.md`
* 프로젝트 문서: docs `projects/PRO-56-인앱-에이전트-도구와-컨텍스트/docs/` (contract · security)
* 우선순위: 프로젝트 안에서 가를 근거가 없어 Medium으로 두었습니다

Source: PRO-56-I03 · docs `projects/PRO-56-인앱-에이전트-도구와-컨텍스트/docs/issues/PRO-56-I03-web-refresh-after-approved-writes.md` @ `5a5505e`
````

### Linear 댓글 원문

조회된 댓글 없음.

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-930",
  "uuid": "232bf114-7f02-4883-b72b-bddc2ba17bc5",
  "title": "승인한 에이전트 변경의 화면 반영",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-930/승인한-에이전트-변경의-화면-반영",
  "gitBranchName": "feature/app-930-승인한-에이전트-변경의-화면-반영",
  "createdAt": "2026-10-06T10:33:40.036Z",
  "updatedAt": "2026-10-16T19:15:17.320Z",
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
    "heymoa-web",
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
      "startedAt": "2026-10-06T10:33:40.036Z",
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
        "id": "APP-929",
        "title": "채팅 agent의 heymoa 쓰기 provider"
      }
    ],
    "relatedTo": [
      {
        "id": "APP-1160",
        "title": "챗봇 조회 경로 개선 — 관계 기반 탐색·순차 실행·캐시·완료 검증"
      }
    ],
    "duplicateOf": null
  }
}
```
