# 워크스페이스 ADMIN 이 외부 에이전트 연결을 끄면 그 워크스페이스의 연결이 모두 끊기고, 꺼진 동안 새 연결이 만들어지지 않는다

- 이슈: [APP-939](https://linear.app/minswon/issue/APP-939) — 후속 [APP-941](https://linear.app/minswon/issue/APP-941)(관리 화면과 막힘 표시) · 나란히 [APP-940](https://linear.app/minswon/issue/APP-940)(관리자용 목록과 회수)
- 프로젝트: [PRO-54 외부 에이전트 연결](../../prd.md) — 「하는 것 · 2단계 보강」, 「정한 것」 7
- 영향받는 서비스: heymoa-server. 화면은 APP-941 이 그린다
- 계약 변경: `contracts/specs/openapi3-server.yml` 에 `PUT /v1/workspaces/{workspaceId}/agent-access` 가 생기고, 워크스페이스 응답(`WorkspaceResponse`)에 `agentAccessAllowed`, 회수 사유 enum(`AgentDelegationRevokeReason`)에 `AGENT_ACCESS_DISABLED` 가 더해진다. 오류 코드 `AGENT_ACCESS_DISABLED`(403)가 생긴다. 요약은 구현 PR 과 함께 [`contracts/server-agent.md`](../../../../contracts/server-agent.md) 「동의」 절에 더한다. MCP 계약은 바뀌지 않는다
- 읽은 문서: docs `origin/main @ f31501d` · heymoa-server `dev @ 18e63d7e` · heymoa-web `dev @ 9eece1c`(동의 화면·연결 화면이 워크스페이스를 고르는 자리)

## 무엇이 문제인가

위임은 팀원 본인만 만들고 본인만 회수한다. ADMIN 은 자기 워크스페이스의 기록(다른 참석자의 발화 포함)이 외부 AI 로 열리는 것을 막을 수단이 없다. 2026-10-07 운영 OAuth 를 켠 뒤로는 claude.ai·ChatGPT 같은 웹 서비스도 주소만으로 붙는다. 워크스페이스(`workspaces`)에는 이름과 설명뿐이고, 이런 설정을 담을 칸이 없다.

지금 코드가 이미 갖춘 것은 다음과 같다.

| 자리 | 지금 |
|---|---|
| 위임 만들기 두 경로 | 개인 토큰 발급(`CreateAgentDelegationService`)과 OAuth 허락(`ApproveAgentOAuthConsentService`)이 모두 워크스페이스 행을 비관적 잠금(`WorkspaceMemberChangeHandler.lock` → `findByIdForUpdate`)으로 잡은 뒤 멤버를 확인하고 위임을 저장한다 |
| 멤버 이탈 회수 | 내보내기·탈퇴가 같은 잠금 안에서 동기 리스너(`RevokeAgentDelegationsOnMembershipEnded`)로 그 사람의 회수되지 않은 위임을 행 잠금으로 읽어 회수한다. 역할 변경도 같은 잠금을 잡는다 |
| 요청마다 판정 | `/mcp` 는 자격 → 위임으로 찾아 회수·유휴 만료·멤버십을 본다. 회수된 위임의 OAuth refresh 는 `invalid_grant` 다 |
| 회수 사유 | `USER`·`MEMBERSHIP_ENDED`·`REFRESH_TOKEN_REUSED`. 열은 `VARCHAR(20)` 이고, 검사 제약으로 회수 시각과 함께만 채워진다. 연결 목록 응답과 `ExposedEnumContractTest` 에 노출된 계약이다 |
| web 이 워크스페이스를 고르는 자리 | 동의 화면과 개인 토큰 폼이 모두 `GET /v1/workspaces` 응답에서 고른다. 동의 요청 조회(`GET /v1/agent-oauth/consent`)에는 워크스페이스가 없다 — 허락할 때 처음 정한다 |
| 워크스페이스 수정 | `PUT /v1/workspaces/{id}` 는 ADMIN 전용이고 이름과 설명을 통째로 바꾼다 |
| web 회수 사유 문구 | 세 값만 담은 표다. 모르는 값이 오면 문구가 비어 보인다 |

## 이렇게 만든다

```mermaid
sequenceDiagram
    participant A as ADMIN(web)
    participant T as 팀원(web·에이전트)
    participant S as heymoa-server
    A->>S: PUT /v1/workspaces/{id}/agent-access {allowed: false}
    S->>S: 워크스페이스 행 잠금 · ADMIN 확인
    S->>S: 허용 여부 저장 · 회수 안 된 위임을 행 잠금으로 모두 회수(AGENT_ACCESS_DISABLED)
    S-->>A: 204
    T->>S: POST /v1/agent-delegations · POST /v1/agent-oauth/consent/approve
    S->>S: 워크스페이스 행 잠금(끄기가 끝날 때까지 기다림) · 멤버 확인 · 허용 여부 확인
    S-->>T: 403 AGENT_ACCESS_DISABLED (인가 요청은 남는다)
    T->>S: /mcp (끄기 전에 받은 토큰)
    S-->>T: 401 (위임이 회수됨)
```

### 허용 여부를 저장한다

- `workspaces` 에 `agent_access_allowed BOOLEAN NOT NULL DEFAULT TRUE` 를 더한다. 기존 행과 새 워크스페이스가 모두 켜짐으로 시작한다. 마이그레이션은 칸을 더하기만 하고 기존 값을 덮지 않는다.
- 엔티티 `Workspace` 의 값은 도메인 메서드로만 바꾼다.

### 켜고 끈다 — `PUT /v1/workspaces/{workspaceId}/agent-access`

- 본문은 `{"allowed": bool}`, 응답은 204 다. 같은 값을 다시 보내도 204 다.
- 유스케이스 하나(`ChangeWorkspaceAgentAccessService`)가 맡는다. 워크스페이스 행을 잠근 뒤 ADMIN 인지 확인한다. 멤버가 아니면 404 `WORKSPACE_NOT_FOUND`, MEMBER 면 403 `WORKSPACE_ACCESS_DENIED` 로, 워크스페이스 수정과 같다.
- 끄면 같은 트랜잭션에서 그 워크스페이스의 회수되지 않은 위임을 자격 종류와 상관없이 행 잠금으로 읽어 사유 `AGENT_ACCESS_DISABLED` 로 회수한다. 유휴 만료가 지났어도 회수되지 않은 것은 같이 회수한다 — 멤버 이탈 회수와 같은 기준이다. 이미 꺼져 있으면 회수할 것이 없다.
- 켜면 허용 여부만 바꾼다. 회수된 위임은 회수된 채다.
- INFO 로그 한 줄에 `userId`·`workspaceId`·허용 여부·회수 수(`count`)를 남긴다. 누가 언제 껐는지는 이 로그로만 남긴다.

### 꺼진 동안 위임을 만들지 않는다

- 개인 토큰 발급과 OAuth 허락은 지금처럼 워크스페이스 행을 잠그고 멤버를 확인한 **뒤** 허용 여부를 본다. 꺼져 있으면 403 `AGENT_ACCESS_DISABLED`(「이 워크스페이스는 외부 에이전트 연결이 꺼져 있습니다.」)이고 아무것도 저장하지 않는다.
- 멤버 확인이 먼저라, 멤버가 아닌 사람은 지금처럼 404 를 받고 그 워크스페이스의 설정을 알 수 없다.
- 허락이 이 오류로 실패하면 트랜잭션이 되돌아가 진행 중 인가 요청이 그대로 남는다. 동의 화면에서 다른 워크스페이스를 고르거나 거절해 에이전트에 `access_denied` 를 돌려줄 수 있다. 화면에 무엇을 보일지는 APP-941 이 정한다.
- 끄기와 생성이 같은 워크스페이스 행 잠금을 잡으므로 하나씩 지난다. 생성이 먼저 끝나면 끄기가 그 위임까지 회수하고, 끄기가 먼저 끝나면 생성은 꺼진 값을 읽고 거절된다.
- 잠금 순서는 회수 경로 모두 「워크스페이스 → 위임 행」이다. 본인 회수와 재사용 회수는 위임 행만 잡으므로 순서가 거꾸로 되는 경로가 없다.
- 끄기 직전에 허락해 받은 인가 코드는 끈 뒤에도 토큰으로 바꿀 수 있다. 하지만 그 위임이 회수됐으므로 `/mcp` 는 401, refresh 는 `invalid_grant` 다. 본인 회수와 같다.
- `/mcp` 요청마다 워크스페이스 허용 여부를 다시 보지 않는다. 「꺼진 워크스페이스에는 회수되지 않은 위임이 없다」는 조건을 위 잠금과 시험이 지킨다.

### web 이 미리 안다

- `WorkspaceResponse` 에 `agentAccessAllowed` 를 더한다. `GET /v1/workspaces` 와 `GET /v1/workspaces/{id}` 가 같은 응답을 쓰므로 둘 다 실린다. 막힘을 표시해야 하므로 MEMBER 에게도 보인다.

### 회수 사유

- `AgentDelegationRevokeReason.AGENT_ACCESS_DISABLED` 를 더하고 `ExposedEnumContractTest` 의 값 집합을 고친다.
- 이름이 21자라 `agent_delegations.revoke_reason` 과 엔티티 열 길이를 `VARCHAR(32)` 로 넓힌다. PostgreSQL 은 varchar 길이를 늘리는 변경에 테이블을 다시 쓰지 않는다.

### 계약 미러와 배포 순서

- docs `contracts/specs/openapi3-server.yml` 미러는 server APP PR 병합 전에 옮긴다. `contracts/server-agent.md` 「동의」 절에 403 과 새 회수 사유를 더하는 것은 `projects/` 밖이라 별도 docs PR 로 한다.
- web 사본(`openapi3.yml`)과 `pnpm orval` 은 APP-941 이 한다.
- APP-939·APP-940 을 server PRO 브랜치(`pro-54/외부-에이전트-연결`)에 squash 로 넣고, PRO → `dev` PR 한 번과 운영 배포 한 번으로 나간다. 그 뒤 APP-941(web)이다. 배포 직후에는 아무도 끄지 않은 상태라 동작이 지금과 같다.

## 무엇을 포기했나

| 대안 | 왜 안 골랐나 |
|---|---|
| `/mcp` 요청마다 워크스페이스 허용 여부 확인 | 매 요청 조인이 하나 는다. 끄기가 같은 트랜잭션에서 모두 회수하고 생성이 같은 잠금 뒤에서 거절되므로, 꺼진 워크스페이스에 살아 있는 위임은 잠금이 깨질 때만 생긴다. 그 경우는 경합 시험이 잡는다 |
| 끄기용 잠금을 새로 둠 | 생성과 이탈 회수가 이미 워크스페이스 행 잠금으로 줄을 선다. 잠금을 하나 더 두면 잠금 순서를 하나 더 지켜야 한다 |
| 기존 `PUT /v1/workspaces/{id}` 에 칸을 더함 | 통째로 바꾸는 요청이라 web 설정 폼이 새 칸을 늘 보내야 하고, 이름 바꾸기와 되돌릴 수 없는 회수가 한 요청에 섞인다 |
| 동의 요청 응답에 허용 여부를 실음 | 동의 요청은 워크스페이스를 고르기 전이다. 워크스페이스 목록에 있어야 동의 화면과 개인 토큰 폼이 같은 값을 쓴다 |
| 허락이 막히면 곧바로 `access_denied` 로 돌려보냄 | 사용자가 이유를 못 본 채 에이전트로 넘어가고, 다른 워크스페이스를 고를 기회가 사라진다 |
| 끈 사람과 시각을 칼럼으로 남김 | 지금 어느 화면도 보이지 않고, 사고 재구성은 INFO 로그로 된다. 화면이 요구하면 그때 더한다 |
| 회수 사유 이름을 20자 안으로 줄임(`WORKSPACE_BLOCKED` 등) | 오류 코드와 같은 이름이라 web 문구 표와 로그에서 읽기 쉽다. 열을 넓히는 비용은 마이그레이션 한 줄이고 테이블을 다시 쓰지 않는다 |
| 끄는 동안만 멈추고 켜면 되살림 | PRD 「정한 것」 7 이 「끄면 회수, 켜도 되살아나지 않음」으로 정했다. 되살리면 ADMIN 이 모르는 사이 예전 연결이 다시 열린다 |

## 범위 밖

- 관리자용 연결 목록, 관리자 회수와 그 회수 사유 — APP-940
- 관리 화면, 끄기 확인창, 동의 화면·개인 토큰 폼의 막힘 표시, 새 회수 사유 문구, web 계약 사본 — APP-941
- 회수·차단 알림, 켜는 동안만 멈추는 일시 정지 — PRD 「안 하는 것」
- OAuth 안내 켜기 — APP-933(APP-941 운영 반영 뒤)

## 어떻게 실패하나

| 실패 | 감지 | 영향 | 복구 |
|---|---|---|---|
| 끈 뒤에도 회수되지 않은 위임이 남음(경합) | 시험: 끄기와 개인 토큰 발급·OAuth 허락을 동시에 돌려 끈 뒤 회수되지 않은 위임이 0 인지 본다 | ADMIN 이 막았다고 믿는 워크스페이스가 열려 있다 | 다시 끄면 남은 것을 회수한다 |
| 마이그레이션 실패, 또는 기존 워크스페이스가 꺼짐으로 읽힘 | 배포 뒤 Flyway 적용 로그, 기존 워크스페이스 `agentAccessAllowed=true`, 개인 토큰·OAuth `/mcp` 200 | 모든 연결 만들기가 403 이 된다 | 직전 이미지 SHA 로 다시 배포한다. 칸이 남아도 옛 코드는 읽지 않는다 |
| 운영 롤백 뒤 꺼진 워크스페이스에서 연결이 만들어짐 | 롤백할 때 `agent_access_allowed = false` 인 워크스페이스 수를 센다 | 옛 코드는 허용 여부를 몰라 막지 않는다 | 다시 배포한 뒤 다시 끈다. APP-941 전에는 API 를 직접 부르는 것 말고 끌 방법이 없어 드물다 |
| ADMIN 이 실수로 끔 | INFO 로그 | 그 워크스페이스의 연결이 모두 끊기고 되살릴 수 없다 — **못 되돌리는 지점** | 팀원이 다시 연결한다. 확인창은 APP-941 이 둔다 |
| web 이 새 회수 사유를 모름 | APP-941 시험 | 지난 연결의 사유 문구가 비어 보인다 | APP-941 이 문구를 더한다. 그 전에는 끄는 화면이 없어 드러나지 않는다 |

## 열린 질문

- 없습니다

## 다 됐다고 판단하는 기준

- [ ] ADMIN 이 끄면 그 워크스페이스의 개인 토큰 위임과 OAuth 위임이 모두 사유 `AGENT_ACCESS_DISABLED` 로 회수되고, 그 자격의 다음 `/mcp` 요청이 401 이다(시험)
- [ ] 다른 워크스페이스의 위임은 회수되지 않는다(시험)
- [ ] 꺼진 동안 개인 토큰 발급과 OAuth 허락이 403 `AGENT_ACCESS_DISABLED` 이고 위임·자격이 남지 않는다. 허락이 거절된 인가 요청은 다시 조회된다(시험)
- [ ] 다시 켜도 회수된 위임은 회수된 채이고, 새로 만든 위임은 `/mcp` 200 이다(시험)
- [ ] MEMBER 가 켜고 끄면 403 `WORKSPACE_ACCESS_DENIED`, 멤버가 아니면 404 `WORKSPACE_NOT_FOUND` 다(시험)
- [ ] 끄기와 위임 생성이 겹쳐도 끈 뒤 회수되지 않은 위임이 0 이다(시험)
- [ ] `GET /v1/workspaces`·`GET /v1/workspaces/{id}` 응답에 `agentAccessAllowed` 가 있다(DocsTest)
- [ ] 운영 배포 뒤 기존 워크스페이스가 켜짐이고, 개인 토큰·OAuth 연결이 그대로 동작한다
