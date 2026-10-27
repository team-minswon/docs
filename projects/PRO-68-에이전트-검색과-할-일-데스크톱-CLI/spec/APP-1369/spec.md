# 사람은 연결마다 할 일 변경을 허용할지 고르고, 외부 에이전트가 바꾼 할 일을 연결 이름과 함께 알아보고 되돌린다

- 이슈: [APP-1369](https://linear.app/minswon/issue/APP-1369) — 하위 [APP-1464](https://linear.app/minswon/issue/APP-1464)(server: 이력·목록에 연결 싣기), 선행 [APP-1461](https://linear.app/minswon/issue/APP-1461)(할 일 쓰기 도구·연결별 허용, 운영 배포됨)
- 프로젝트: [PRO-68 에이전트 검색과 할 일 관리, 데스크톱 CLI](../../prd.md)
- 영향받는 서비스: heymoa-web(APP-1369) · heymoa-server(APP-1464)
- 계약 변경: `specs/openapi3-server.yml` — 할 일 변경 이력 판의 `connection`, 할 일 목록 항목의 `externalAgentChange`(APP-1464 가 DocsTest 로 만든다). web 사본은 그 생성물과 APP-1431·1461 이후 빠진 것(`changeSource`·`allowTaskChanges`·`mcp:write` 등)을 함께 맞춘다. [`server-agent.md`](../../../../contracts/server-agent.md) §6 의 web 도구 이름 표(`TOOL_LABEL`)도 이 이슈가 채운다
- 근거 문서: [APP-1461 spec](../APP-1461/spec.md) · [APP-1460 spec](../APP-1460/spec.md) · [server-agent.md](../../../../contracts/server-agent.md) §1·§1.1·§2
- 읽은 문서: docs `origin/main @ c767423` · heymoa-server `dev @ 01cb1e8a` · heymoa-web `dev @ 23b5412b`

## 무엇이 문제인가

APP-1461 로 외부 에이전트가 「할 일 변경을 허용한 연결」에서 할 일을 만들고 고친다. server 는 운영에 나갔지만 사람 쪽 화면이 따라오지 않았다.

| 무엇 | 어디 | 사실 |
|---|---|---|
| 허용을 고르는 칸 | web 새 연결(`agent-connections-settings.tsx` `NewConnectionForm`) · OAuth 동의(`agent-oauth-consent.tsx`) | 없다. 만들기 본문은 `{workspaceId, name}`, 허락 본문은 `{state, workspaceId}` 뿐이다. server 는 `allowTaskChanges` 를 받지만 안 보내면 거짓이라, **지금 web 으로는 쓰기를 허용한 연결을 만들 수 없다** |
| 안내 문구 | `AgentAccessNotice`(두 화면이 같이 씀) | 「앱은 읽기와 화면 열기만 하고 아무것도 바꾸지 않습니다」. 동의 화면 권한 표는 `mcp:read` → 「읽기」 하나만 안다 |
| 연결 목록 | 내 연결(`DelegationRow`) · 관리자 연결(`WorkspaceDelegationRow`) | server 가 `allowTaskChanges` 를 주지만 web 사본에 그 필드가 없어 보이지 않는다. 사용 내역의 도구 이름 표(`TOOL_LABEL`)는 9개뿐이라 새 도구 8개가 영어 이름으로 보인다 |
| 할 일 변경 이력 | `task-history-sheet.tsx` `Author` | 회의 확정이면 「회의 확정으로」, 아니면 `changedBy` 사람 이름으로 「…가 바꿨습니다」. **에이전트가 바꾼 판도 그 사람이 직접 바꾼 것으로 보인다.** server 응답에는 `changeSource` 가 있지만 web 사본에 없고, 연결 이름은 server 응답에도 없다 |
| 할 일 목록 | `all-tasks.tsx` · `task-row.tsx` | 항목에 누가 마지막으로 바꿨는지가 없다(server 응답에도 없다) |
| 되돌리기 | 이력 시트 | 판마다 동작이 없다. 수정은 `PUT …/tasks/{taskId}` 가 네 값(`content`·`taskStatus`·`assignee`·`due`)과 읽은 판(`revision`)을 통째로 받고, 판이 다르면 409 `PROJECT_KNOWLEDGE_CONFLICT` 다 |
| web 계약 사본 | `heymoa-web/openapi3.yml` | APP-1431·1461 이전 상태다. `changeSource`·`allowTaskChanges`·`mcp:write` 가 없다 |

## 이렇게 만든다

```mermaid
flowchart LR
    subgraph S["server APP-1464"]
        R["이력 판 + connection{delegationId, name}"]
        L["목록 항목 + externalAgentChange{connectionName, changedAt}"]
    end
    subgraph W["web APP-1369"]
        A["허용 선택 (새 연결 · 동의)"]
        B["연결 목록에 허용 표시"]
        C["할 일 행에 「에이전트 · 연결 이름」"]
        D["이력: 누가·어느 연결이 + 되돌리기"]
    end
    R --> D
    L --> C
```

### 정한 것

| # | 결정 | 버린 안 |
|---|---|---|
| H1 | server 변경은 하위 이슈 APP-1464 로 나눠 먼저 병합하고, web 은 APP-1369 가 한다(사용자 결정) | 한 이슈에 두 레포 PR: PRO-68 의 다른 이슈처럼 레포마다 이슈를 두는 쪽이 리뷰·병합 단위가 맞다 |
| H2 | **되돌리기는 가장 최근 변경만**이다. 지금 판이 외부 에이전트 변경일 때만 그 행에 「되돌리기」를 두고, 직전 판의 네 값을 지금 판 번호로 다시 저장한다. 그사이 누가 고쳤으면 409 로 거절한다(사용자 결정) | 어느 변경이든 되돌리기: 그 뒤 사람이 한 변경까지 덮는다 |
| H3 | **할 일 목록은 지금 판이 외부 에이전트 변경이면 표시**한다. 멤버가 이어서 고치면 표시가 사라진다(사용자 결정) | 이력에서만 표시: 목록에서 에이전트가 바꾼 할 일을 찾으려면 할 일마다 이력을 열어야 한다 |
| H4 | 허용 선택은 기본 꺼짐이고, 켜면 무엇이 달라지는지를 그 자리에서 말한다. 만든 뒤에는 바꿀 수 없다는 것도 말한다(server 가 바꾸지 않는다) | 연결을 만든 뒤 허용을 바꾸는 토글: server 가 「만들 때 정하고 바뀌지 않는다」로 정했다(APP-1461). 바꾸려면 새 연결이다 |

### 1. server — APP-1464

**변경 이력 판** `GET /v1/workspaces/{ws}/projects/{p}/tasks/{t}/revisions` 의 `revisions[]` 에 `connection` 을 더한다.

- `connection: {delegationId, name} | null` — `changeSource = EXTERNAL_AGENT` 이고 그 판의 `delegation_id` 로 연결 행이 있을 때만 채운다. 멤버·앱 안 에이전트·회의 확정 판은 null 이다
- 회수된 연결도 이름은 그대로 준다(회수해도 행은 남는다). 연결 행이 없으면(워크스페이스 삭제로 같이 지워진 경우뿐이라 그 할 일도 없다) null 이다
- 이름은 연결을 만든 사람이 붙인 이름(`agent_delegations.name`, OAuth 는 등록 클라이언트 이름 50자)이다. 같은 워크스페이스 멤버에게 보인다 — 이력은 이미 바꾼 사람(`changedBy`)을 보여 준다

**할 일 목록** `GET /v1/workspaces/{ws}/tasks` · `GET /v1/workspaces/{ws}/projects/{p}/tasks` 의 항목에 `externalAgentChange` 를 더한다.

- `externalAgentChange: {connectionName, changedAt} | null` — 할 일의 **지금 판**(`revision` 과 같은 판)이 `EXTERNAL_AGENT` 변경일 때만 채운다. 연결 행이 없으면 `connectionName` 은 null 이다
- 지금 판 하나만 본다. 판 이력 표에서 그 할 일의 지금 판 행을 함께 읽고, 그 판의 연결을 왼쪽 조인한다. 목록 쿼리에 할 일마다 한 줄이 더 붙지 않게 한 번의 조인으로 읽는다
- 누가(사람) 바꿨는지는 싣지 않는다 — 목록은 「에이전트가 바꿨다」를 알리는 자리이고, 사람은 이력에 있다

**계약.** 두 응답 필드는 각 컨트롤러의 DocsTest 로 만들고, 경로 수는 그대로다. docs 미러와 web 사본은 APP-1464 병합 뒤 같은 흐름에서 옮긴다.

### 2. web — 허용 선택 (APP-1369)

**개인 토큰 새 연결**(`NewConnectionForm`)

- 「할 일 만들기·고치기 허용」 스위치를 더한다. 기본 꺼짐. 켜면 만들기 본문에 `allowTaskChanges: true` 를 싣는다
- 켜면 그 아래에 알린다: 「이 연결의 앱이 내 이름으로 할 일을 만들고 고칩니다. 바꾸기 전에 묻지 않습니다. 결정과 회의 검토는 바꾸지 않습니다.」 「허용은 연결을 만든 뒤 바꿀 수 없습니다. 바꾸려면 새로 연결합니다.」
- `AgentAccessNotice` 의 「아무것도 바꾸지 않습니다」 줄은 허용 여부를 받아 달리 말한다 — 꺼짐이면 지금 문구, 켜짐이면 「앱은 읽기·화면 열기와 할 일 만들기·고치기를 합니다.」. 나머지 줄(범위·전사·만료)은 그대로다

**OAuth 동의**(`AgentOAuthConsent`)

- 권한 표에 `mcp:write` → 「할 일 만들기·고치기」를 더한다
- 요청한 `scopes` 에 `mcp:write` 가 **있을 때만** 같은 스위치를 보인다. 없으면 보이지 않고 허락 본문에 싣지 않는다 — 요청하지 않은 쓰기를 참으로 보내면 server 가 400 이다
- 켜면 허락 본문에 `allowTaskChanges: true` 를 싣고, 안내는 새 연결과 같다

### 3. web — 연결 목록 (APP-1369)

- 내 연결 행과 관리자 연결 행에 `allowTaskChanges` 가 참이면 「할 일 변경 허용」 배지를 단다. 거짓이면 아무것도 달지 않는다(읽기 전용이 기본이다)
- 사용 내역 도구 이름 표(`TOOL_LABEL`)에 server 의 도구 17개를 모두 싣는다 — 새로 더하는 것은 `search`·`get_meeting`·`get_meeting_record`·`get_meeting_summary`·`list_meeting_agendas`·`list_meeting_links`·`create_tasks`·`update_tasks` 이고, `list_open_tasks` 는 조건 조회가 생겨 「할 일」로 고친다

### 4. web — 변경 표시 (APP-1369)

**할 일 행**(`task-row.tsx`) — `externalAgentChange` 가 있으면 내용 옆에 작은 표시 「에이전트 · {연결 이름}」를 단다. 연결 이름이 null 이면 「에이전트」만이다. 멤버가 고치면 다음 조회에서 사라진다(H3).

**변경 이력**(`task-history-sheet.tsx` `Author`) — 누가 바꿨는지를 `changeSource` 로 가른다.

| 판 | 표시 |
|---|---|
| `approvalId` 있음 | 지금처럼 「회의 확정으로 생겼습니다/바뀌었습니다」 |
| `EXTERNAL_AGENT` | 「{사람}의 에이전트({연결 이름})가 만들었습니다/바꿨습니다」. 연결이 null 이면 「{사람}의 에이전트가 …」 |
| `AGENT_CHAT` | 「{사람}이 HeyMoa 에이전트로 만들었습니다/바꿨습니다」 — 데이터가 이미 있고 같은 자리라 함께 가른다 |
| `MEMBER` · 그 밖 | 지금처럼 「{사람}이 …」 |

### 5. web — 되돌리기 (APP-1369)

- **어느 행에 두나.** 가장 최근 판(목록의 맨 위)이 `EXTERNAL_AGENT` 이고 판이 2 이상일 때만 그 행에 「되돌리기」를 둔다(H2). 에이전트가 만든 할 일(판 1)은 되돌릴 직전 값이 없다 — 지우려면 기존 「취소」로 상태를 바꾼다
- **무엇을 보내나.** 직전 판의 네 값을 지금 판 번호로 기존 수정 API 에 통째로 보낸다 — `{content, taskStatus, assignee, due, revision: 지금 판}`. 담당은 직전 판의 모양 그대로 옮긴다: 사람은 `{type, id}`, 회의 화자 라벨은 `{type: SPEAKER_LABEL, noteId, label}`(server 수정 API 가 받는다), 없으면 null
- **확인.** 누르면 무엇이 무엇으로 돌아가는지 바뀐 필드만 보여 주는 확인을 한 번 거친다 — 상태 변경처럼 되돌리면 다른 팀원에게도 바로 보이기 때문이다
- **결과.** 저장되면 새 판(멤버 변경, `changeSource = MEMBER`)이 생기고 목록의 에이전트 표시가 사라진다. 그사이 누가 고쳐 409 면 지금 쓰는 충돌 안내(`CONFLICT_MESSAGE`)를 띄우고 이력을 다시 읽는다 — 다시 읽은 맨 위가 더는 에이전트 변경이 아니면 「되돌리기」도 사라진다
- 낙관적 갱신·충돌 처리는 `useTaskUpdate` 가 지금 하는 그대로 쓴다

### 6. web — 계약 사본

- APP-1464 가 병합되고 docs 미러가 옮겨진 뒤, `node scripts/sync-openapi.mjs` 로 web 사본을 그 미러에 맞추고 `pnpm orval` 로 클라이언트를 다시 만든다. 이번에 APP-1431·1461 이후 빠진 필드도 같이 들어온다
- 생성 클라이언트(`lib/api/generated/`)는 손으로 고치지 않는다

## 무엇을 포기했나

| 대안 | 왜 안 골랐나 |
|---|---|
| 연결을 만든 뒤 허용을 켜고 끄는 토글 | H4 |
| 어느 변경이든 되돌리기 | H2 |
| 목록에 표시하지 않고 이력에서만 | H3 |
| 에이전트 변경만 모아 보는 화면·알림 | 이슈 「안 하는 것」. 목록과 이력의 표시로 시작한다 |
| 목록에 바꾼 사람까지 싣기 | 목록은 「에이전트가 바꿨다」를 알리는 자리다. 사람은 이력에 있다 |
| 에이전트 변경의 신뢰 등급 낮추기 | 화면 범위가 아니다. MCP 는 APP-1461 에서 `revisionBy` 로 쓴 쪽을 가르고 등급은 그대로 두었다 |

## 범위 밖

- 에이전트가 만든 할 일(판 1)의 삭제 — 할 일 삭제는 PRO-68 이 하지 않는다. 「취소」로 둔다
- 관리자가 남의 연결 허용을 바꾸기 — 바꾸는 길 자체가 없다(끊기만 있다)
- Desktop 전용 화면 — 같은 웹 화면을 연다
- MCP 응답·도구 — APP-1461·1463 에서 끝났다

## 어떻게 실패하나

| 실패 | 감지 | 영향 | 되돌리기 |
|---|---|---|---|
| web 이 APP-1464 보다 먼저 나간다 | 목록·이력에 새 필드가 없음 — 표시가 안 보이고 이력은 사람 이름으로만 보인다 | 지금과 같다. 오류는 없다(새 필드는 선택이다) | APP-1464 를 배포한다. 배포 순서는 server → web |
| 동의 화면이 요청하지 않은 쓰기를 참으로 보낸다 | server 400 | 허락이 안 된다 | 스위치를 `mcp:write` 가 있을 때만 보인다(§2) |
| 되돌리는 사이 누가 고쳤다 | 409 `PROJECT_KNOWLEDGE_CONFLICT` | 되돌리지 않는다 | 지금 충돌 안내와 다시 읽기 |
| 직전 판 담당이 지금은 고를 수 없는 사람(워크스페이스를 떠남) | server 400(담당 규칙) | 되돌리지 않는다 | 오류 안내. 담당을 바꿔 직접 고치게 한다 — plan 이 문구를 정한다 |

데이터를 지우는 지점이 없다. 되돌리기도 새 판을 더할 뿐이다.

## 열린 질문

- 없습니다. H1~H3 은 사용자가 정했습니다.

## 다 됐다고 판단하는 기준

- [ ] 새 연결에서 할 일 변경을 켜지 않고 만든 연결의 에이전트가 `create_tasks` 를 부르면 거절되고, 켜고 만든 연결은 만든다
- [ ] 동의 화면은 에이전트가 `mcp:write` 를 요청했을 때만 허용 스위치를 보이고, 켜고 허락한 연결의 토큰 범위에 `mcp:write` 가 있다
- [ ] 내 연결·관리자 연결 목록에 허용한 연결만 「할 일 변경 허용」으로 보이고, 사용 내역에 새 도구가 한국어 이름으로 보인다
- [ ] 허용한 연결의 에이전트가 고친 할 일은 목록에 「에이전트 · 연결 이름」, 이력에 「…의 에이전트(연결 이름)가 바꿨습니다」로 보인다
- [ ] 이력에서 그 변경을 되돌리면 직전 값으로 돌아가고, 새 판은 멤버 변경이며 목록 표시가 사라진다. 그사이 누가 고쳤으면 충돌로 거절된다
- [ ] server `./gradlew spotlessCheck build` 통과, `clean openapi3` 경로 수 그대로. web `pnpm typecheck`·`pnpm lint`·`pnpm test:run` 통과

---

<!--
규약
- 날짜를 쓰지 않는다. git이 안다.
- 상태·담당·진행률을 쓰지 않는다. Linear이 정본이다.
- 계약 스키마를 베끼지 않고 가리킨다. docs/contracts/ 가 정본이다.
- 구현 코드 블록을 쓰지 않는다. 그건 plan과 코드의 몫이다.
-->
