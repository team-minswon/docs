# APP-1067 — 회의 뒤 요약 정리 — 「언제 정해졌나」 띠 삭제 · 주제 전부 표시 · 「더 불러오기」 · 그래프 「그 밖의 항목」

갱신: 2026-10-16

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1067/회의-뒤-요약-정리-언제-정해졌나-띠-삭제-주제-전부-표시-더-불러오기-그래프-그-밖의-항목)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Done`, 우선순위 `Medium`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

```markdown
## 배경

<issue id="57a5ead0-d136-40e6-9f1a-93cec207496b" href="https://linear.app/minswon/issue/APP-926/회의-간-연결-표시-마인드맵-두-층-충돌-검토-web">APP-926</issue>(회의 뒤 요약 개편) 중 서버 계약 변경 없이 지금 할 수 있는 화면 정리만 먼저 합니다. 사용자 결정으로 「언제 정해졌나」 띠는 빼고, 주제는 6개 제한 없이 모두 보이며, 접힌 목록 끝 문구는 흔히 쓰는 「더 불러오기」로 바꿉니다. 그래프에서는 늘 비어 오는 「다른 주제에도 속함」 점선을 지우고, 어느 주제에도 들지 않아 흩어져 있던 점을 「그 밖의 항목」 한 묶음으로 모읍니다. 시안: [https://claude.ai/artifact/9eULmtq5wa8zwkbnX1KmKP](<https://claude.ai/artifact/9eULmtq5wa8zwkbnX1KmKP>) · [https://claude.ai/artifact/1xHdNHot92bnd7TbZcqTVt](<https://claude.ai/artifact/1xHdNHot92bnd7TbZcqTVt>)

우선순위는 부모 이슈의 선행 정리라 Medium으로 둡니다.

## 하는 것

- [ ] 요약 탭에서 「언제 정해졌나」 띠(`meeting-map.tsx`)를 뺍니다
- [ ] 주제 목록의 6개 제한과 「나머지 주제 N개」 버튼을 없애고 모두 접힌 줄로 보입니다
- [ ] 결정·할 일 섹션의 「결정 N개 더」를 「더 불러오기」로 바꿉니다
- [ ] 그래프에서 「다른 주제에도 속함」 점선과 범례를 지웁니다
- [ ] 그래프에서 주제 없는 항목을 「그 밖의 항목」 허브 하나에 모읍니다

## 안 하는 것

* 회의 초록, 주제 아래 설명·결론·남은 일, 지난 회의 연결 표시. 서버 계약 미러(<issue id="abdb1811-7284-46c0-86ab-f26822d5289c" href="https://linear.app/minswon/issue/APP-925/안건-정본과-회의-간-연결을-서버가-받거나-보여-줄-자리가-없습니다-server">APP-925</issue> ①) 뒤에 합니다
* 그래프의 흰 「안건」 점 정리. 안건 종류가 서버 ②에서 빠질 때 함께 합니다
* 랜딩 히어로의 「언제 정해졌나」 그림. 마케팅 면이라 따로 봅니다

## 완료 기준

- [ ] 목 환경 검토 화면(멘토링 노트)에서 띠가 없고, 주제 8개가 모두 보이며, 접힌 목록 끝이 「더 불러오기」입니다
- [ ] 그래프에 점선이 없고, 주제 없는 항목이 「그 밖의 항목」 허브에 매달려 있습니다
- [ ] `pnpm test:run && pnpm lint && pnpm typecheck && pnpm build && pnpm test:e2e` 통과

---

* 선행: 없음
* 부모: <issue id="57a5ead0-d136-40e6-9f1a-93cec207496b" href="https://linear.app/minswon/issue/APP-926/회의-간-연결-표시-마인드맵-두-층-충돌-검토-web">APP-926</issue>
```

## 댓글 원문

### 댓글 219c5ce2-456e-4aa4-a81e-0a376e3f17c5

```json
{
  "id": "219c5ce2-456e-4aa4-a81e-0a376e3f17c5",
  "attachments": [],
  "createdAt": "2026-10-12T06:15:20.994Z",
  "updatedAt": "2026-10-12T06:15:20.946Z",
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
머지: https://github.com/team-minswon/heymoa-web/commit/3614d61

**된 것**
- 요약 보기에서 「언제 정해졌나」 띠(`meeting-map`)를 지웠습니다. 랜딩 히어로의 요약 시연에서도 같은 띠를 지웠습니다(codex P2)
- 주제 개요는 여섯 개 제한과 「나머지 주제 N개」 없이 모두 섭니다
- 결정 · 할 일 섹션의 접힌 목록 끝 글자를 「더 불러오기」로 바꿨습니다. 버튼 모양은 그대로이고, 화면 읽기 프로그램에는 「결정 더 불러오기」·「할 일 더 불러오기」로 섹션이 붙습니다(codex P2)
- 게이트: 최신 dev 위로 옮긴 브랜치에서 vitest · lint · typecheck · build · e2e(94) 통과, codex 마지막 회차 지적 없음

**안 된 것**
- 그래프 보기는 바꾸지 않았습니다(사용자 결정, 위 ③ 댓글)

**설계와 달라진 것**
- ③ 댓글 두 개에 적었습니다

**막혔던 것(④)**
- 머지 직전 `pull --ff-only` 가 APP-1072(분석 이벤트) 커밋을 가져왔는데 절차와 달리 검사를 다시 돌리기 전에 push 했습니다. 겹치는 파일은 없었고(`lib/analytics/track*`), push 뒤 합친 dev 에서 typecheck · lint · vitest 2278 을 다시 돌려 통과를 확인했습니다
```

### 댓글 078a8828-b679-4fd3-98e4-c2b20664c9a5

```json
{
  "id": "078a8828-b679-4fd3-98e4-c2b20664c9a5",
  "attachments": [],
  "createdAt": "2026-10-12T05:39:09.986Z",
  "updatedAt": "2026-10-12T05:39:09.967Z",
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
③ 범위를 다시 줄였습니다(사용자 결정). 마인드맵 → 흐름도 → 다듬은 힘 배치 그래프까지 시제품을 실제 앱으로 띄워 봤지만, 사용자가 **원래 그래프 그대로**를 골랐습니다. 그래서 그래프 보기 · `graph-model` · `react-force-graph-2d` · 목 관계 이름은 dev 와 똑같이 되돌렸고, 이 이슈는 요약 정리 셋(「언제 정해졌나」 띠 삭제 · 주제 전부 · 「더 불러오기」)만 머지합니다.
- 그래프의 「다른 주제에도 속함」 점선과 「그 밖의 항목」 묶음은 하지 않습니다(하는 것 항목에서 뺌)
- 시제품 과정에서 알게 된 것: 앱 목 데이터의 관계 이름(LEADS_TO · RESOLVES · PROGRESS · ABOUT)은 ai 가 실제로 만들지 않는 옛 어휘입니다(실제: SUPPORTS · CHALLENGES · EXPLAINS · ADDRESSES · IMPLEMENTS · DETAILS · UPDATES · BELONGS_TO). 그래프를 다시 손댈 때 맞추면 됩니다
```

### 댓글 f442d6e5-5d4b-425d-9b86-e2355c71a876

```json
{
  "id": "f442d6e5-5d4b-425d-9b86-e2355c71a876",
  "attachments": [],
  "createdAt": "2026-10-12T05:16:36.069Z",
  "updatedAt": "2026-10-12T05:16:36.048Z",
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
③ 처음 계획과 다르게 갑니다 — 그래프 보기를 다듬는 대신 **마인드맵으로 바꿨습니다**(사용자 결정).

- 소속(회의 → 주제 → 항목)은 자리(왼쪽 주제 이름 + 세로 줄기)로, 항목 사이 관계만 오른쪽 곡선으로 그립니다. 항목 글자가 처음부터 읽히고, 줄이 진짜 버튼이라 키보드·화면 읽기 프로그램이 그대로 씁니다
- 관계 선 모양은 ai 정책 어휘 그대로 넷으로 묶었습니다: 실행·대응(IMPLEMENTS·ADDRESSES) 실선 / 근거·설명(SUPPORTS·EXPLAINS·DETAILS) 점선 / 반대 근거(CHALLENGES) 주황 점선 / 진행 보고(UPDATES) 점점선. 소속(BELONGS_TO)은 그리지 않습니다. 사람 검토 없이 쌓인 관계라 평소엔 옅게, 고르거나 가리키면 그 항목 관계만 진하게(사용자 결정 A)
- 앱 목 데이터의 관계 이름(LEADS_TO·RESOLVES·PROGRESS·ABOUT)은 ai 가 만들지 않는 옛 이름이라 실제 어휘로 바꿨습니다
- 그래서 힘 배치 그래프(`review-graph*`), `react-force-graph-2d` 의존성, 「다른 주제에도 속함」 처리를 지웠습니다. 「그 밖의 항목」은 마인드맵의 마지막 묶음입니다
- 「더 불러오기」는 버튼 모양은 그대로 두고 글자만 바꿨습니다(사용자 요청)
- 노트당 관계 수 분포는 server-db 에 물어 두었습니다(기본 밀도 판단용, 이 이슈를 막지 않음)
```

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1067",
  "uuid": "f802275b-9c6c-4fdb-908a-23185d1cbbb0",
  "title": "회의 뒤 요약 정리 — 「언제 정해졌나」 띠 삭제 · 주제 전부 표시 · 「더 불러오기」 · 그래프 「그 밖의 항목」",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1067/회의-뒤-요약-정리-언제-정해졌나-띠-삭제-주제-전부-표시-더-불러오기-그래프-그-밖의-항목",
  "gitBranchName": "feature/app-1067-회의-뒤-요약-정리-「언제-정해졌나」-띠-삭제-주제-전부",
  "createdAt": "2026-10-12T03:48:23.645Z",
  "updatedAt": "2026-10-12T08:12:18.849Z",
  "archivedAt": null,
  "completedAt": "2026-10-12T06:15:19.816Z",
  "startedAt": "2026-10-12T03:48:23.738Z",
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
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-12T03:48:23.645Z",
      "endedAt": "2026-10-12T06:15:19.839Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-12T06:15:19.839Z",
      "endedAt": null
    }
  ],
  "createdBy": "이민형",
  "createdById": "3977c146-6f60-4340-89c5-9d1331c41711",
  "assignee": "이민형",
  "assigneeId": "3977c146-6f60-4340-89c5-9d1331c41711",
  "project": "[PRO-36] 회의 간 연결",
  "projectId": "0cd72f77-95d1-4e57-bbdf-e08d7eba6ef4",
  "parentId": "APP-926",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "f09e9835-8f5f-4b1f-8fce-05bfd7f1139c",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1072",
        "title": "화자 지정·결과 수정·외부 실행 승인·할 일 완료 같은 핵심 행동이 분석 이벤트에 없다"
      },
      {
        "id": "APP-925",
        "title": "안건 정본과 회의 간 연결을 서버가 받거나 보여 줄 자리가 없습니다 (server)"
      },
      {
        "id": "APP-1079",
        "title": "회의 뒤 요약 맨 위 타임라인 띠와 주제 접기(앞의 몇 개 + 나머지 불러오기)가 사라졌습니다 — 되살리기"
      }
    ],
    "duplicateOf": null
  }
}
```
