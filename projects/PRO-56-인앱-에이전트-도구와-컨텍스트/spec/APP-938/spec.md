# APP-938 — 에이전트 내부 경로를 대화 카드 범위로 제한

갱신: 2026-10-16

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-938/에이전트-내부-경로를-대화-카드-범위로-제한)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Done`, 우선순위 `Medium`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

```markdown
## 배경

<issue id="9ad0c19e-db86-47b7-a272-36737119eacd" href="https://linear.app/minswon/issue/APP-927/에이전트-쓰기용-내부-경로와-턴-노트-상태">APP-927</issue>의 에이전트 내부 경로는 요청자·진행 중인 턴·승인을 확인하지만, 요청자가 권한을 가진 워크스페이스 전체를 대상으로 삼을 수 있다. 회의 전사 속 문장이 모델을 꾀어 대화와 무관한 프로젝트의 할 일을 바꾸게 하면, 지금은 사람이 승인 카드를 보고 막는 것이 마지막 방어선이다. 두 워크스페이스에 모두 속한 사람이 한 워크스페이스에서 받은 승인으로 다른 워크스페이스 자원을 바꾸는 경우도 <issue id="9ad0c19e-db86-47b7-a272-36737119eacd" href="https://linear.app/minswon/issue/APP-927/에이전트-쓰기용-내부-경로와-턴-노트-상태">APP-927</issue> spec이 받아들인 위험으로 남아 있다.

채팅에는 이미 노트·프로젝트를 카드로 붙여 범위를 정하는 기능이 있고, 서버는 턴마다 그 범위를 USER 행의 `scope`(`ScopeRef`)로 저장한다. 이 범위를 에이전트 쓰기·새 읽기의 권한 경계로도 쓰면, 에이전트는 사용자가 화면에 붙인 카드 범위 안에서만 움직인다.

## 하는 것

- [ ] 범위 규칙(사용자 결정)
  * 카드를 붙인 대화: 대상 자원이 그 턴의 카드 범위 안이어야 한다
  * 카드가 없는 대화: 워크스페이스 전체를 허용한다(지금 동작)
  * 프로젝트 카드는 그 프로젝트의 노트·할 일까지 포함한다
  * 노트 카드는 그 노트와, 그 노트가 속한 프로젝트의 할 일까지 포함한다
- [ ] 쓰기 가드와 새 읽기 가드에 범위 검사를 더한다. 범위는 승인·읽기가 속한 턴의 USER 행에 저장된 값을 쓴다(재개 때도 같은 범위)
- [ ] 경로마다 범위 판정 대상(노트·프로젝트·할 일·검토 항목→노트 등)을 선언하고, 가드가 대상 자원을 노트·프로젝트로 풀어 검사한다. 누락 검사 테스트가 선언 누락을 막는다
- [ ] 일괄 쓰기는 항목마다 범위를 검사한다(W1·W2는 범위 밖 항목만 실패, W3은 노트 하나라 요청 전체)
- [ ] R1 할 일 검색은 카드가 있으면 범위 안 프로젝트로 결과를 좁힌다
- [ ] 범위 밖이면 새 오류 코드로 거절한다. 에이전트가 "카드를 더 붙여 달라"고 안내할 수 있어야 해서 다른 거절과 구별한다
- [ ] 계약 미러: `openapi3-server.yml`, `contracts/agent-chat-flow.md` §3 에이전트 읽기·쓰기 줄

## 안 하는 것

* 기존 내부 읽기(지도·지식 탐색용 `/context`, `/workspaces/{id}/notes`, `/projects/{id}/knowledge/*` 등)는 범위로 묶지 않는다. 노트 카드만 붙은 대화에서도 ai가 워크스페이스 노트 목록과 지식을 읽어 답하므로, 묶으면 지금의 답변 품질이 깨진다
* 에이전트 안내 문구 — <issue id="1b84f9bc-3bc8-4f1f-9cb7-3f85b8b352d8" href="https://linear.app/minswon/issue/APP-929/채팅-agent의-heymoa-쓰기-provider">APP-929</issue> 지시문에서 범위 밖 거절을 사람 말로 옮긴다
* `product/` 개인 문답 정의 수정 — 카드가 "맥락"에서 "권한 경계"로도 쓰인다는 제품 규칙을 담당이 반영한다

## 완료 기준

- [ ] API 테스트: 노트 카드가 붙은 턴에서 다른 프로젝트의 할 일 수정·노트 읽기가 범위 밖 코드로 거절되고 서비스가 불리지 않는다
- [ ] API 테스트: 프로젝트 카드가 붙은 턴에서 그 프로젝트의 노트·할 일 쓰기는 통과한다. 노트 카드 턴에서 그 노트가 속한 프로젝트의 할 일 쓰기는 통과한다
- [ ] API 테스트: 카드가 없는 턴은 지금처럼 워크스페이스 전체를 허용한다
- [ ] API 테스트: W1에 범위 밖 항목이 섞이면 그 항목만 실패하고 나머지는 반영된다
- [ ] 승인 대기 중에 사용자가 다음 턴에서 카드를 바꿔도, 재개한 쓰기는 승인한 턴의 범위로 검사된다
- [ ] 누락 검사: 범위 판정 대상을 선언하지 않은 에이전트 경로가 있으면 테스트가 실패한다
- [ ] `./gradlew spotlessCheck build` 통과

---

* 선행: 없음 (<issue id="9ad0c19e-db86-47b7-a272-36737119eacd" href="https://linear.app/minswon/issue/APP-927/에이전트-쓰기용-내부-경로와-턴-노트-상태">APP-927</issue> 가드 위에 더한다. server 먼저 배포해도 옛 ai는 새 경로를 부르지 않는다)
* 후속: 없음
* 관련: <issue id="9ad0c19e-db86-47b7-a272-36737119eacd" href="https://linear.app/minswon/issue/APP-927/에이전트-쓰기용-내부-경로와-턴-노트-상태">APP-927</issue>, <issue id="1b84f9bc-3bc8-4f1f-9cb7-3f85b8b352d8" href="https://linear.app/minswon/issue/APP-929/채팅-agent의-heymoa-쓰기-provider">APP-929</issue>(범위 밖 안내), <issue id="5c23ec33-6850-4fbf-afb5-ba18ed7c4494" href="https://linear.app/minswon/issue/APP-935/기존-에이전트-컨텍스트-읽기의-턴-확인과-분석-흐름-상태-제공">APP-935</issue>
* PRD: docs `projects/PRO-56-인앱-에이전트-도구와-컨텍스트/prd.md`
* 설계 근거: <issue id="9ad0c19e-db86-47b7-a272-36737119eacd" href="https://linear.app/minswon/issue/APP-927/에이전트-쓰기용-내부-경로와-턴-노트-상태">APP-927</issue> spec 「검토한 다른 안」의 워크스페이스 간 승인 위험, 보안 문서의 프롬프트 주입 위협
```

## 댓글 원문

### 댓글 7c4bcd60-9b14-4173-ada0-5b49df366023

```json
{
  "id": "7c4bcd60-9b14-4173-ada0-5b49df366023",
  "attachments": [],
  "createdAt": "2026-10-12T04:12:25.293Z",
  "updatedAt": "2026-10-12T04:12:25.278Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "3977c146-6f60-4340-89c5-9d1331c41711",
    "name": "이민형"
  },
  "onBehalfOf": null
}
```

```markdown
마감 보충 — spec 정정 반영: docs `main` `dd486e8` (`projects/PRO-56-인앱-에이전트-도구와-컨텍스트/spec/APP-938/spec.md`)

TASK 대상(프로젝트 할 일 목록·생성), 성립하지 않던 수용 기준, 규칙 (나)(노트 카드의 프로젝트 상세 읽기), 대화 워크스페이스 경계와 없는 대상 403을 구현에 맞춰 고쳤습니다.
```

### 댓글 82b562af-db0e-439a-a45f-ed0690a23b12

```json
{
  "id": "82b562af-db0e-439a-a45f-ed0690a23b12",
  "attachments": [],
  "createdAt": "2026-10-12T00:07:26.225Z",
  "updatedAt": "2026-10-12T00:07:26.195Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "3977c146-6f60-4340-89c5-9d1331c41711",
    "name": "이민형"
  },
  "onBehalfOf": null
}
```

```markdown
⑤ 완료

반영: dev `fd2158d2` — APP-1049(https://github.com/team-minswon/heymoa-server/pull/448)가 이 이슈의 카드 범위 제한을 모듈 구조 위에 다시 구현해 함께 들어갔습니다. 옛 브랜치 `feat/app-938/agent-card-scope`는 동작을 맞춰 볼 정본으로만 썼습니다.

**된 것**
- **카드 범위 제한**
  - 카드가 없으면 워크스페이스 전체를 볼 수 있습니다.
  - PROJECT 카드는 그 프로젝트와, 그 프로젝트의 노트와 할 일로 제한합니다.
  - NOTE 카드는 그 노트, 그 노트가 속한 프로젝트의 할 일, 그 프로젝트의 상세(읽기)로 제한합니다.
  - 범위 밖이면 403 `AGENT_SCOPE_DENIED`입니다.
- **확인한 방법**
  - 단위·API 시험
  - server와 ai를 함께 띄운 짝 검사: 카드·워크스페이스 403을 확인했습니다
  - 계약 미러: docs `main` fef6434

**안 된 것**
- 운영 배포 전입니다.

**설계와 달라진 것**
- 카드 범위와 별개로, 대상은 언제나 대화의 워크스페이스 안에 있어야 합니다. 대상이 없으면 404가 아니라 403입니다. 자세한 내용은 APP-1049의 ③ 댓글에 있습니다.
- spec 정정(TASK 대상, 지킬 수 없던 수용 기준, 규칙 (나))은 `docs/pro-56/specs`에 반영할 예정입니다.
```

### 댓글 ff16b2d7-4cb4-454d-9e3e-b948ae1f9935

```json
{
  "id": "ff16b2d7-4cb4-454d-9e3e-b948ae1f9935",
  "attachments": [],
  "createdAt": "2026-10-07T01:53:46.806Z",
  "updatedAt": "2026-10-07T01:53:46.761Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "3977c146-6f60-4340-89c5-9d1331c41711",
    "name": "이민형"
  },
  "onBehalfOf": null
}
```

```markdown
**② 설계 확정**

spec: docs `docs/app-938/agent-card-scope` @ `b899ce3`(base `docs/pro-56/specs`), 경로 `projects/PRO-56-인앱-에이전트-도구와-컨텍스트/spec/APP-938/spec.md`

**정한 것**
- 범위 규칙(사용자 결정):
  - 카드가 없으면 워크스페이스 전체를 허용합니다.
  - 프로젝트 카드는 그 프로젝트와 그 프로젝트의 노트·할 일까지 허용합니다.
  - 노트 카드는 그 노트와, 그 노트가 속한 프로젝트의 할 일까지 허용합니다.
  - 카드를 여러 장 붙이면 각 카드가 허용하는 범위를 합칩니다.
- 판정에 쓰는 범위는 요청이 속한 턴의 USER 행에 저장된 값입니다. 재개하더라도 승인한 턴의 범위로 판정합니다.
- 범위 검사는 APP-927 가드에 한 단계로 더합니다. 도구 짝 검사 뒤, 요청 해시 바인딩 앞에 두어서 범위 밖 요청이 승인을 소모하지 않게 합니다.
- 경로 애너테이션에 범위 판정 대상을 선언합니다(노트·프로젝트·할 일·워크스페이스·없음). 선언이 빠지면 누락 검사 테스트가 막습니다.
- 워크스페이스 단위 목록과 검색은 거절하지 않고 결과를 범위 안으로 좁힙니다.
- 일괄 쓰기는 W1·W2는 항목마다, W3은 요청 전체를 검사합니다.
- 범위 밖이면 새 코드 `AGENT_SCOPE_DENIED`로 거절합니다. 메시지에 자원 정보는 싣지 않습니다.

**일부러 안 한 것**
- 기존 지도·지식 읽기는 범위로 묶지 않습니다. 묶으면 답변 품질이 깨집니다.
- 에이전트 안내 문구는 APP-929에서 다룹니다.
- `product/` 정의 수정은 담당자 몫입니다.
```

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-938",
  "uuid": "612b0a33-7130-4ebd-a808-73bbb3a08e51",
  "title": "에이전트 내부 경로를 대화 카드 범위로 제한",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-938/에이전트-내부-경로를-대화-카드-범위로-제한",
  "gitBranchName": "feature/app-938-에이전트-내부-경로를-대화-카드-범위로-제한",
  "createdAt": "2026-10-07T01:38:17.674Z",
  "updatedAt": "2026-10-12T04:12:25.278Z",
  "archivedAt": null,
  "completedAt": "2026-10-12T00:07:27.345Z",
  "startedAt": "2026-10-07T01:55:01.301Z",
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
      "id": "aa4fbf82-8a51-46b9-98b1-8dbde9fd9109",
      "title": "[APP-938] 에이전트 내부 경로를 턴 카드 범위로 제한",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/444"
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
      "startedAt": "2026-10-07T01:38:17.674Z",
      "endedAt": "2026-10-07T01:55:01.333Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-07T01:55:01.333Z",
      "endedAt": "2026-10-12T00:07:27.365Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-12T00:07:27.365Z",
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
    "relatedTo": [
      {
        "id": "APP-927",
        "title": "에이전트 쓰기용 내부 경로와 턴 노트 상태"
      },
      {
        "id": "APP-935",
        "title": "기존 에이전트 컨텍스트 읽기의 턴 확인과 분석 흐름 상태 제공"
      },
      {
        "id": "APP-929",
        "title": "채팅 agent의 heymoa 쓰기 provider"
      },
      {
        "id": "APP-1049",
        "title": "인앱 에이전트 내부 경로 — 모듈 구조 위 재구현과 dev 병합"
      }
    ],
    "duplicateOf": null
  }
}
```
