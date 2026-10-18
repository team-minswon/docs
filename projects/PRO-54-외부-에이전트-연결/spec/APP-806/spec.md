# APP-806 — 화면 열기 요청에 상태를 바꾸지 않고 HeyMoa 화면 주소만 돌려준다 (server)

갱신: 2026-10-18

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-806/화면-열기-요청에-상태를-바꾸지-않고-heymoa-화면-주소만-돌려준다-server)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 배경

제품 정의 「외부 에이전트 연결」의 화면 열기는 네 화면을 연다 — 회의 준비·동의, 진행 중인 회의, 항목의 근거 전사 위치, 회의 최종 검토. 결정 「에이전트의 행동 요청은 사람을 화면으로 데려오는 데서 멈춘다」에 따라 이 도구는 **주소만** 돌려주고 아무 상태도 바꾸지 않는다. 특히 「회의 시작」 요청이 노트를 미리 만들면 사용자가 화면을 닫았을 때 빈 회의가 남는다.

## 하는 것

- [ ] 네 화면의 주소를 만든다. 주소 모양은 <issue id="84e79bab-20e1-4c1e-a5ce-8026d76175eb" href="https://linear.app/minswon/issue/APP-802/근거-발화-위치와-새-회의로-바로-들어오는-주소를-받는다-web">APP-802</issue>(web)와 맞춘다
- [ ] 「회의 시작」은 노트를 만들지 않고 「새 회의」 진입 주소를 돌려준다
- [ ] 대상(노트·항목·발화)이 위임 범위 안에 있는지 읽기 도구(PRO-54-I03)와 같은 판정을 거친 뒤에만 주소를 만든다
- [ ] 화면을 열 수 없으면(대상 없음·회의 끝남 등) 열었다고 답하지 않고 이유를 돌려준다

## 완료 기준

- [ ] 이 도구를 몇 번 불러도 노트·세션·후보·승인 행이 하나도 늘지 않는다 — 시험으로 확인한다
- [ ] 위임 밖 대상의 주소를 요청하면 「없음」과 같은 응답이다

---

* 선행: <issue id="33a64189-c0d9-49cc-8d77-873bb63a0001" href="https://linear.app/minswon/issue/APP-803/mcp-엔드포인트를-열고-개인-토큰으로-위임을-찾아-요청마다-권한을-다시-판정한다-server">APP-803</issue>. 주소 모양은 <issue id="84e79bab-20e1-4c1e-a5ce-8026d76175eb" href="https://linear.app/minswon/issue/APP-802/근거-발화-위치와-새-회의로-바로-들어오는-주소를-받는다-web">APP-802</issue> 와 맞춘다
* PRD: docs `projects/PRO-54-외부-에이전트-연결/prd.md`
* 이슈 지도: docs `projects/PRO-54-외부-에이전트-연결/docs/issue-map.md`

Source: PRO-54-I04 · docs `projects/PRO-54-외부-에이전트-연결/docs/issues/PRO-54-I04-open-screen-tool.md` @ `7745dc1`
```

### Linear 댓글 원문

#### 댓글 1e8e7c58-8506-484f-a58e-a42fb26c0d64

```json
{
  "id": "1e8e7c58-8506-484f-a58e-a42fb26c0d64",
  "attachments": [],
  "createdAt": "2026-10-01T15:30:33.779Z",
  "updatedAt": "2026-10-01T15:30:32.970Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "9fc83db1-4485-4e07-8473-a56682c5e20e",
    "name": "한지원"
  },
  "onBehalfOf": null
}
```

```markdown
완료했습니다. PR: https://github.com/team-minswon/heymoa-server/pull/325 · 경계 문서: https://github.com/team-minswon/docs/pull/141

**`dev` 가 아니라 모음 브랜치 `feature/pro-54-외부-에이전트-연결`(`e95cb647`)에 들어갔습니다.** 그리고 이 도구의 새 회의·근거 발화 주소는 web 이 APP-802 로 받기 시작하므로, **모음 브랜치의 `dev` 병합은 APP-802 가 web `dev` 에 들어간 뒤**입니다(이 이슈에 blockedBy APP-802).

**된 것**
- MCP 도구 `open_screen` — 새 회의(`/w/{ws}/notes/new?projectId=`) · 진행 중인 회의(`/w/{ws}/notes/{id}`) · 근거 발화(`?tab=transcript&segment=`) · 최종 검토(`?tab=summary`) 주소만 돌려줍니다
- 완료 기준 둘을 시험으로 확인: 네 화면을 세 번씩 불러도 노트·세션·후보·승인 행 수가 그대로 · 위임 밖 회의와 다른 회의의 발화는 없는 ID 와 같은 응답
- 열 수 없는 화면(끝난 회의의 진행 중 화면, 끝나지 않은 회의의 검토)은 열었다고 하지 않고 이유와 열 수 있는 다른 화면을 돌려줍니다
- docs `contracts/server-agent.md` 에 화면 열기 절
- 전체 빌드 2,545건 중 2,544 통과

**안 된 것**
- 새 회의·근거 발화 주소는 APP-802 전이라 아직 목적 화면에 닿지 않습니다 — 그래서 배포 순서로 막았습니다(codex P2 둘을 고치지 않고 순서로 처리)
- 실제 web 으로 주소를 열어 보지 않았습니다

**설계와 달라진 것**
- 착수 때 보지 못한 결함 하나를 막았습니다: 노트 접근 확인이 멤버인지만 봐서, 여러 워크스페이스에 속한 사람의 위임으로 다른 워크스페이스 회의 주소가 나올 수 있었습니다. 도구가 노트를 위임 워크스페이스로 묶습니다
```

#### 댓글 788569f0-1626-4b63-b1f4-90b9a1840df5

```json
{
  "id": "788569f0-1626-4b63-b1f4-90b9a1840df5",
  "attachments": [],
  "createdAt": "2026-10-01T15:06:21.023Z",
  "updatedAt": "2026-10-01T15:06:20.995Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "9fc83db1-4485-4e07-8473-a56682c5e20e",
    "name": "한지원"
  },
  "onBehalfOf": null
}
```

```markdown
착수합니다. 브랜치 `feature/app-806-화면-열기-요청에-상태를-바꾸지-않고-heymoa-화면` — **base 는 `dev` 가 아니라 모음 브랜치 `feature/pro-54-외부-에이전트-연결`(`342f7729`)** 입니다. plan 문서는 따로 쓰지 않습니다.

**도구 하나 `open_screen` + 화면 종류** — 주소만 돌려주고 아무 행도 만들거나 바꾸지 않습니다.

| 화면 | 주소 | 열 수 없을 때 |
|---|---|---|
| 새 회의(준비·동의) | `/w/{ws}/notes/new?projectId={projectId}` — 노트를 만들지 않음 | 프로젝트 없음 |
| 진행 중인 회의 | `/w/{ws}/notes/{noteId}` | 진행 중(일시정지 포함)이 아님 |
| 근거 발화 위치 | `/w/{ws}/notes/{noteId}?tab=transcript&segment={segmentId}` | 그 회의의 발화가 아님 |
| 최종 검토 | `/w/{ws}/notes/{noteId}?tab=summary` | 아직 끝나지 않은 회의 |

새 회의·근거 발화 두 주소는 web 이 아직 받지 않습니다 — APP-802 가 이 모양을 받습니다.

**코드와 대조한 것**
- 노트 접근 확인(`requireNoteWithProject`)은 「그 사람이 노트의 워크스페이스 멤버인가」만 봅니다. 위임은 워크스페이스 하나라, 노트가 **위임한 워크스페이스**에 있는지를 따로 봐야 합니다. 다르면 없는 대상과 같은 「찾을 수 없습니다」입니다
- web 주소 기준은 `app.web.base-url` 입니다

**순서**: 도구 → 시험(몇 번 불러도 노트·세션·후보·승인 행 수가 그대로, 위임 밖 대상은 없음과 같은 응답, 열 수 없는 경우의 이유) → codex 리뷰 → 모음 브랜치로 PR
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-806",
  "uuid": "97b3431a-3a94-4ad1-8504-156349011e16",
  "title": "화면 열기 요청에 상태를 바꾸지 않고 HeyMoa 화면 주소만 돌려준다 (server)",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-806/화면-열기-요청에-상태를-바꾸지-않고-heymoa-화면-주소만-돌려준다-server",
  "gitBranchName": "feature/app-806-화면-열기-요청에-상태를-바꾸지-않고-heymoa-화면",
  "createdAt": "2026-10-01T06:17:52.260Z",
  "updatedAt": "2026-10-01T15:30:05.464Z",
  "archivedAt": null,
  "completedAt": "2026-10-01T15:30:05.409Z",
  "startedAt": "2026-10-01T15:06:08.725Z",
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
    "Feature"
  ],
  "attachments": [
    {
      "id": "0ca62435-0404-4d00-9e72-15a23a8e18b2",
      "title": "[APP-806] 화면 열기 요청에 상태를 바꾸지 않고 HeyMoa 화면 주소만 돌려준다",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/325"
    },
    {
      "id": "b2a59dca-7b67-44e4-98e9-ba34cbe56112",
      "title": "[APP-806] MCP 경계 문서에 화면 열기 도구를 더한다",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/141"
    }
  ],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "1a84957b-42f3-41b0-a825-cb56849ce7b3",
        "name": "Backlog",
        "type": "backlog"
      },
      "startedAt": "2026-10-01T06:17:52.260Z",
      "endedAt": "2026-10-01T15:06:08.763Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-01T15:06:08.763Z",
      "endedAt": "2026-10-01T15:30:05.449Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-01T15:30:05.449Z",
      "endedAt": null
    }
  ],
  "createdBy": "한지원",
  "createdById": "9fc83db1-4485-4e07-8473-a56682c5e20e",
  "assignee": "한지원",
  "assigneeId": "9fc83db1-4485-4e07-8473-a56682c5e20e",
  "project": "[PRO-54] 외부 에이전트 연결",
  "projectId": "9c293be4-c07f-45c0-adc9-66ee94e28a77",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "f7d3137b-2703-4c4e-bee9-dcf68d952b97",
  "relations": {
    "blocks": [],
    "blockedBy": [
      {
        "id": "APP-803",
        "title": "MCP 엔드포인트를 열고 개인 토큰으로 위임을 찾아 요청마다 권한을 다시 판정한다 (server)"
      }
    ],
    "relatedTo": [],
    "duplicateOf": null
  }
}
```
