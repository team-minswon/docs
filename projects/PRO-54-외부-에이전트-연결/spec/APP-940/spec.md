# 워크스페이스 ADMIN 이 살아 있는 외부 에이전트 연결을 사용 내역 없이 보고, 하나를 끊는다

- 이슈: [APP-940](https://linear.app/minswon/issue/APP-940) — 후속 [APP-941](https://linear.app/minswon/issue/APP-941)(관리 화면) · 나란히 [APP-939](https://linear.app/minswon/issue/APP-939)(허용 켜기·끄기)
- 프로젝트: [PRO-54 외부 에이전트 연결](../../prd.md) — 「하는 것 · 2단계 보강」, 「정한 것」 7
- 영향받는 서비스: heymoa-server. 화면은 APP-941 이 그린다
- 계약 변경: `contracts/specs/openapi3-server.yml` 에 `GET /v1/workspaces/{workspaceId}/agent-delegations`·`DELETE /v1/workspaces/{workspaceId}/agent-delegations/{delegationId}` 가 생기고, 회수 사유 enum(`AgentDelegationRevokeReason`)에 `ADMIN` 이 더해진다. 요약은 구현 PR 과 함께 [`contracts/server-agent.md`](../../../../contracts/server-agent.md) §1 의 회수 문단에 더한다. MCP 계약은 바뀌지 않는다
- 읽은 문서: docs `origin/main @ 2701a06` · heymoa-server `pro-54/외부-에이전트-연결 @ 02171371`(APP-939 포함, Gradle 모듈·영속 분리 구조)

## 무엇이 문제인가

위임 조회와 회수는 맡긴 본인 것만 된다. ADMIN 은 누가 어떤 외부 AI 에 팀 기록을 열었는지 모르고, 토큰이 새어 나가도 그 사람을 워크스페이스에서 내보내거나(멤버십 종료 회수) 워크스페이스 전체를 끄는 것(APP-939) 말고는 하나만 끊을 수 없다.

지금 코드가 이미 갖춘 것은 다음과 같다.

| 자리 | 지금 |
|---|---|
| 본인 연결 목록 | `GET /v1/agent-delegations` 가 위임·워크스페이스·자격을 조인해 `name`·`credentialKind`·`tokenHint`·연결 시각·마지막 사용·만료·회수 사유를 보인다. 연결 시각 최근 순이고 페이지를 나누지 않는다. 상태(`ACTIVE`·`EXPIRED`·`REVOKED`)는 조회 시각으로 계산한다 |
| 이름 | `agent_delegations.name` 한 칸이다. 개인 토큰은 사용자가 지은 이름, OAuth 는 클라이언트가 스스로 등록한 이름(50자에서 자름)이다 |
| 본인 회수 | `DELETE /v1/agent-delegations/{id}` 가 맡긴 사람 것만 잠가 읽고 바꾼 뒤 저장한다. 이미 회수된 것은 처음 사유를 둔다. 남의 위임은 없는 위임과 같은 404 다 |
| 멤버 정보 | `GET /v1/workspaces/{id}/members` 로 멤버라면 누구나 이름·이메일·사진을 본다 |
| 회수 사유 | `USER`·`MEMBERSHIP_ENDED`·`REFRESH_TOKEN_REUSED`·`AGENT_ACCESS_DISABLED`(APP-939). 열은 `VARCHAR(32)` 로 넓어 있다 |
| 관리자 경로 | APP-939 가 워크스페이스 경로 아래 ADMIN 전용 컨트롤러(`WorkspaceAgentAccessController`)를 두었다 |

## 이렇게 만든다

### 관리자 목록 — `GET /v1/workspaces/{workspaceId}/agent-delegations`

- 그 워크스페이스의 **살아 있는** 위임만 싣는다. 회수되지 않았고 만료 시각이 조회 시각보다 뒤인 것이다. 만료됐지만 회수되지 않은 것은 뺀다.
- 항목은 `delegationId`·`name`·`credentialKind`·`userId`·`userName`·`createdAt`·`lastUsedAt` 이다.
  - `name` 은 본인 목록과 같은 값이고, `credentialKind` 로 개인 토큰 이름인지 OAuth 등록 이름인지 가린다.
  - 위임한 사람은 `userId` 와 이름만 싣는다. 사진·이메일은 web 이 멤버 목록에서 `userId` 로 붙인다.
  - 토큰 앞자리(`tokenHint`), 사용 내역(도구·건수), 만료 시각은 싣지 않는다. 제품 정의와 PRD 「정한 것」 7 이 목록을 「마지막 사용 시각까지」로 정했다.
- 연결 시각 최근 순이고 페이지를 나누지 않는다. 본인 목록과 같다.
- ADMIN 자신의 위임도 같은 목록에 있다.

### 관리자 회수 — `DELETE /v1/workspaces/{workspaceId}/agent-delegations/{delegationId}`

- 응답은 204 다.
- 그 워크스페이스의 ADMIN 인지 확인한 뒤, 위임 행을 잠가 읽는다(본인 회수와 같은 잠금). 위임이 없거나 다른 워크스페이스의 것이면 404 `AGENT_DELEGATION_NOT_FOUND` 로, 없는 위임과 같은 응답이다.
- **살아 있는 위임만 끊는다.** 사유 `ADMIN` 으로 회수하고 저장한다. 이미 회수됐거나 만료된 위임은 204 이고 아무것도 바꾸지 않는다 — 처음 사유와 만료 상태가 그대로다. 본인 회수는 만료된 위임도 회수로 바꾸지만, 관리자 회수는 이슈의 「상태와 사유가 바뀌지 않는다」를 따른다.
- 회수 판정은 본인 회수와 같다. 그 위임에 묶인 개인 토큰·OAuth 자격의 다음 `/mcp` 요청은 401, OAuth refresh 는 `invalid_grant` 다.
- INFO 로그 한 줄에 `userId`(관리자)·`targetUserId`(위임한 사람)·`workspaceId`·`delegationId`·`reason=admin` 을 남긴다. 누가 끊었는지는 이 로그로만 남긴다.

### 권한과 오류

| 경우 | 목록 | 회수 |
|---|---|---|
| 그 워크스페이스의 ADMIN | 200 | 204 |
| MEMBER | 403 `WORKSPACE_ACCESS_DENIED` | 403 `WORKSPACE_ACCESS_DENIED` |
| 멤버가 아님 | 404 `WORKSPACE_NOT_FOUND` | 404 `WORKSPACE_NOT_FOUND` |
| 없는 위임·다른 워크스페이스의 위임 | — | 404 `AGENT_DELEGATION_NOT_FOUND` |

### 회수 사유

- `AgentDelegationRevokeReason.ADMIN` 을 더하고 `ExposedEnumContractTest` 와 본인 목록 문서의 사유 설명을 고친다. web 문구는 「관리자가 끊었습니다」(APP-941)다.
- 기존 사유처럼 원인을 한 단어로 쓴다. 열은 APP-939 가 32 로 넓혀 마이그레이션이 없다.

### 배치

- 서비스 둘(`GetWorkspaceAgentDelegationsService`·`RevokeWorkspaceAgentDelegationService`)과 조회 포트는 `core` 의 `agentdelegation/application`, 조회 구현과 투영 행은 `persistence`, 경로 둘은 `api` 의 `WorkspaceAgentAccessController` 에 둔다.
- 위임한 사람 이름은 조회 구현이 사용자 표를 조인해 읽는다. 영속 모듈 안의 조인이라 도메인 경계 규칙에 걸리지 않는다.

### 계약 미러와 배포 순서

- docs `contracts/specs/openapi3-server.yml` 미러는 server APP PR 병합 전에 옮긴다. 미러에 APP-927 경로가 먼저 들어와 있어 통째로 덮지 않고 바뀐 경로·스키마 블록만 옮긴다(APP-939 와 같다).
- `contracts/server-agent.md` 의 회수 문단에 관리자 회수를 더하는 것은 `projects/` 밖이라 별도 docs PR 로 한다.
- web 사본과 `pnpm orval` 은 APP-941 이 한다.
- APP-940 을 PRO 브랜치(`pro-54/외부-에이전트-연결`)에 squash 로 넣은 뒤, APP-939 와 함께 PRO → `dev` PR 한 번, 운영 배포 한 번으로 나간다.

## 무엇을 포기했나

| 대안 | 왜 안 골랐나 |
|---|---|
| OAuth 이름 옆에 돌아갈 호스트를 함께 실음 | 사칭을 가리는 데 도움이 되지만 등록 클라이언트 표까지 조인해야 한다. 회수 판단에 호스트가 필요하다는 근거가 아직 없고, 팀원이 자기 화면에서 보는 것과 같은 값을 ADMIN 도 보는 편이 일관된다 |
| 위임한 사람의 이메일·사진을 함께 실음 | 멤버 목록에 이미 있어 같은 정보가 두 곳에 생긴다. web 이 `userId` 로 붙인다 |
| 지난(회수·만료된) 연결도 관리자 목록에 실음 | 관리자 목록은 지금 열린 통로를 보는 자리다. 지난 연결의 사유는 팀원이 자기 화면에서 본다 |
| 마지막 사용 최근 순 | 지금 쓰이는 통로가 위로 오지만 본인 목록과 순서가 갈린다. 화면이 요구하면 그때 바꾼다 |
| 회수한 관리자를 칸으로 남김 | PRD 「정한 것」 7 이 「관리자 회수는 사유만 남긴다」로 정했다. 사고 재구성은 INFO 로그로 된다 |
| 사유 이름 `ADMIN_REVOKED` | 뜻은 더 분명하지만 다른 사유가 모두 원인을 쓰는데 이것만 동작을 쓴다 |
| 만료된 위임도 관리자 회수로 바꿈(본인 회수와 같게) | 이슈가 「이미 회수·만료된 위임을 다시 회수해도 상태와 사유가 바뀌지 않는다」로 정했다. 목록에도 없는 위임의 사유를 관리자 회수로 덮을 이유가 없다 |
| 관리자 회수도 워크스페이스 행을 잠금 | 관리자가 강등되는 순간과 겹친 회수 한 번을 막을 수 있지만, 그 결과는 회수일 뿐이다. 본인 회수와 같은 위임 행 잠금으로 둔다 |

## 범위 밖

- 사용 내역 열람, 대리 위임, 팀 전체 위임 — 제품 정의가 제외한다
- 지난 연결 목록, 회수 알림 — PRD 「안 하는 것」
- 관리 화면, 회수 확인창, 「관리자가 끊었습니다」 문구, web 계약 사본 — APP-941
- 워크스페이스 허용 켜기·끄기 — APP-939

## 어떻게 실패하나

| 실패 | 감지 | 영향 | 복구 |
|---|---|---|---|
| 목록에 사용 내역이나 토큰 앞자리가 실림 | 시험: 응답 필드 집합을 단언하고 DocsTest 가 문서화하지 않은 필드를 실패로 본다 | ADMIN 이 정의가 막은 정보를 본다 | 응답 DTO 를 고쳐 다시 배포한다 |
| 다른 워크스페이스의 위임이 보이거나 끊김 | 시험: 다른 워크스페이스 위임이 목록에 없고, 그 id 로 회수하면 404 이며 위임이 그대로다 | 남의 팀 연결을 끊는다 — **못 되돌리는 지점** | 팀원이 다시 연결한다 |
| ADMIN 이 실수로 끊음 | INFO 로그 | 그 연결이 다음 요청부터 막히고 되살릴 수 없다 — **못 되돌리는 지점** | 팀원이 다시 연결한다. 확인창은 APP-941 이 둔다 |
| 운영 롤백 뒤 `ADMIN` 사유를 옛 이미지가 못 읽음 | 롤백할 때 `revoke_reason = 'ADMIN'` 인 행 수를 센다 | 그 행을 읽는 연결 목록과 회수된 토큰의 `/mcp` 가 500 | 앞으로 고쳐 배포한다. 꼭 롤백해야 하면 APP-939 PR 의 「롤백 경계」 절차(백업 → 옛 값으로 치환 → 재배포 뒤 복원)를 같은 방식으로 쓴다. 이 값은 APP-941 화면이 나간 뒤에야 생겨 그 뒤의 직전 이미지는 모두 이 값을 안다 |
| web 이 새 사유를 모름 | APP-941 시험 | 지난 연결의 사유 문구가 비어 보인다 | APP-941 이 문구를 더한다 |

## 열린 질문

- 없습니다

## 다 됐다고 판단하는 기준

- [ ] ADMIN 의 목록에 그 워크스페이스의 살아 있는 개인 토큰·OAuth 위임이 위임한 사람·이름·자격 종류·연결 시각·마지막 사용 시각과 함께 나오고, 회수·만료된 위임과 다른 워크스페이스의 위임은 나오지 않는다(시험)
- [ ] 목록 응답에 사용 내역(도구 이름·건수)·토큰 앞자리·만료 시각이 없다(시험, DocsTest)
- [ ] ADMIN 이 회수한 위임의 자격으로 보낸 다음 `/mcp` 요청이 401 이고, 위임한 사람의 연결 목록에 사유 `ADMIN` 이 보인다(시험)
- [ ] MEMBER 의 목록·회수는 403, 멤버가 아니면 404, 다른 워크스페이스 위임의 회수는 404 이고 그 위임이 그대로다(시험)
- [ ] 이미 회수된 위임을 다시 회수해도 처음 사유가 그대로이고, 만료된 위임을 회수해도 상태가 바뀌지 않는다(시험)
