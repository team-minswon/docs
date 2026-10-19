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

---

## Linear 원문 보존 (2026-10-18)

갱신: 2026-10-18

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-939/워크스페이스-외부-에이전트-허용-켜기끄기-server)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 제품 결과

워크스페이스 ADMIN 이 그 워크스페이스의 외부 에이전트 연결을 끈다. 끄는 순간 그 워크스페이스에 맺은 연결은 개인 토큰이든 OAuth 든 모두 다음 요청부터 거절되고, 각 팀원의 지난 연결에는 「워크스페이스에서 외부 에이전트를 막아 끊겼습니다」에 해당하는 사유가 남는다. 꺼져 있는 동안에는 누구도 그 워크스페이스로 새로 연결할 수 없고, 다시 켜도 끊긴 연결은 되살아나지 않는다. 아무도 끄지 않은 워크스페이스는 지금과 똑같다.

## 왜 필요한가

지금은 위임을 본인만 만들고 회수한다. ADMIN 은 자기 워크스페이스의 기록(다른 참석자의 발화 포함)이 외부 AI 로 나가는 것을 막을 방법이 없다. 워크스페이스에는 이런 설정을 담을 자리도 없다. PRD 「정한 것」 7 이 「끄면 회수, 기본 켜짐」으로 정했다.

## 하는 것

- [ ] 워크스페이스마다 외부 에이전트 허용 여부를 저장한다. 기존·새 워크스페이스 모두 켜짐으로 시작한다
- [ ] 그 워크스페이스의 ADMIN 만 켜고 끈다. MEMBER 와 워크스페이스 밖 사용자는 거절한다
- [ ] 끄면 그 워크스페이스의 살아 있는 위임을 자격 종류와 상관없이 모두 회수하고, 새 회수 사유(워크스페이스 차단)를 남긴다
- [ ] 꺼져 있는 동안 개인 토큰 발급과 OAuth 허락이 그 워크스페이스로 위임을 만들지 못한다. web 이 「막혀 있음」을 다른 실패와 구분할 수 있는 오류로 돌려준다
- [ ] web 이 워크스페이스가 막혔는지 미리 알 수 있게, 연결을 만드는 화면이 읽는 응답(워크스페이스 정보 또는 동의 요청 정보)에 허용 여부를 싣는다. 어느 응답에 둘지는 spec 에서 정한다
- [ ] 끄기와 위임 생성이 동시에 일어나도 끈 뒤에 살아 있는 위임이 남지 않는다
- [ ] 계약을 고쳤으면 docs 미러와 web 사본을 같은 흐름에 넣는다

## 안 하는 것

* 관리자용 연결 목록과 관리자 회수 — <issue id="4837f1c5-4e4a-4de5-9efa-6213a44487bb" href="https://linear.app/minswon/issue/APP-940/관리자용-외부-에이전트-연결-목록과-관리자-회수-server">APP-940</issue>
* 화면 — <issue id="fb23469f-a6d0-4c2f-958f-82446e0f5484" href="https://linear.app/minswon/issue/APP-941/워크스페이스-외부-에이전트-관리-화면과-막힘-표시-web">APP-941</issue>
* 켜는 동안만 멈추는 일시 정지, 회수 알림 — PRD 「안 하는 것」

## 완료 기준

- [ ] 시험: ADMIN 이 끄면 그 워크스페이스의 개인 토큰 위임과 OAuth 위임이 모두 회수되고, 그 자격의 다음 `/mcp` 요청이 거절된다. 회수 사유가 워크스페이스 차단으로 남는다
- [ ] 시험: 다른 워크스페이스의 위임은 영향받지 않는다
- [ ] 시험: 꺼져 있는 동안 개인 토큰 발급과 OAuth 허락이 그 워크스페이스로는 거절되고, 오류로 막힘을 구분할 수 있다
- [ ] 시험: 다시 켜도 회수된 위임은 되살아나지 않고, 새로 만든 위임은 동작한다
- [ ] 시험: MEMBER 가 켜고 끄려 하면 거절된다
- [ ] 시험: 끄기와 위임 생성(개인 토큰·OAuth 허락)이 겹쳐도 끈 뒤에 살아 있는 위임이 없다
- [ ] 기존 워크스페이스가 마이그레이션 뒤에도 켜진 상태이고, 운영 배포 뒤 개인 토큰·OAuth 연결이 그대로 동작한다

## 의존 관계

* 선행: 없음
* 후속: <issue id="fb23469f-a6d0-4c2f-958f-82446e0f5484" href="https://linear.app/minswon/issue/APP-941/워크스페이스-외부-에이전트-관리-화면과-막힘-표시-web">APP-941</issue>

## 관련 문서

* PRD: docs `projects/PRO-54-외부-에이전트-연결/prd.md` — 「하는 것 · 2단계 보강」, 「정한 것」 7
* 제품 정의: docs `product/definition/domains/외부-연결-실행/외부-에이전트-연결.md` 「표면과 위임」
* 경계 문서: docs `contracts/server-agent.md`

## 위험과 열린 질문

* **끄기와 생성의 경합** — 개인 토큰 발급, OAuth 허락, 끄기가 같은 순서를 따라야 한다. 어느 행을 잠글지(워크스페이스 행 등)는 spec 에서 정한다
* **동의 화면을 연 채 꺼짐** — 사용자가 동의 화면을 보는 사이 ADMIN 이 끄면 허락이 거절돼야 한다. 그때 에이전트에 무엇을 돌려줄지(`access_denied` 등)는 spec 에서 정한다

Source: PRO-54-I15 · docs `projects/PRO-54-외부-에이전트-연결/docs/issues/PRO-54-I15-workspace-agent-access-toggle.md` @ `eabbc52`
```

### Linear 댓글 원문

#### 댓글 c4fcd1a7-8ace-4da3-9e05-f6a595566de0

```json
{
  "id": "c4fcd1a7-8ace-4da3-9e05-f6a595566de0",
  "attachments": [],
  "createdAt": "2026-10-08T15:11:36.101Z",
  "updatedAt": "2026-10-08T15:11:36.049Z",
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
⑤ 완료 — PR: https://github.com/team-minswon/heymoa-server/pull/427 (PRO) → https://github.com/team-minswon/heymoa-server/pull/432 (`dev`, Rebase and merge `b011a77a`). 운영 배포 `d991e35a`(10/8 12:52 UTC, 태스크 정의 88).

**된 것**
- ADMIN 이 `PUT /v1/workspaces/{id}/agent-access` 로 외부 에이전트 연결을 켜고 끕니다.
- 끄면 그 워크스페이스의 위임을 개인 토큰·OAuth 모두 회수합니다(사유 `AGENT_ACCESS_DISABLED`).
- 꺼진 동안 개인 토큰 발급과 OAuth 허락은 403 `AGENT_ACCESS_DISABLED` 입니다.
- 워크스페이스 응답에 `agentAccessAllowed` 를 더했습니다.
- 끄기와 이름 수정, 끄기와 생성이 겹치지 않게 같은 워크스페이스 잠금을 씁니다.
- **운영 확인**
  - Flyway 가 `v20261007.1658` 을 적용했습니다(0.127초).
  - 두 태스크 모두 기동했고, 배포 뒤 ERROR 는 0입니다(WARN 은 Flyway outOfOrder 안내뿐).
  - 배포 뒤 2시간 동안 `/mcp` 200·202 와 `/v1/workspaces` 200 이 정상이고 5xx 는 0입니다.
- **검증**: `--continue spotlessCheck build`(dev 위로 rebase 한 상태) 시험 3,108 중 3 실패입니다. 3건은 리눅스 나노초 시각 비교 시험으로, 변경 없는 `dev` 도 같은 환경에서 똑같이 실패합니다.

**안 된 것**
- **web 쪽**: 화면과 계약 사본·`pnpm orval`, 새 사유 문구는 [APP-941](https://linear.app/minswon/issue/APP-941) 이 합니다. 그 전까지 끄는 화면은 없습니다.
- **롤백 경계**: 끈 워크스페이스가 생긴 뒤 이 배포 이전 이미지로 롤백하면 500 이 납니다. 절차는 #427 Impact 에 있습니다.
- **나노초 시각 시험 3건**: 별도 작업으로 고칩니다.

**설계와 달라진 것**
- 이름 수정(`UpdateWorkspaceService`)도 같은 워크스페이스 잠금으로 읽게 했습니다. spec 에 없던 호출자입니다(첫 구현 codex 리뷰 P1).
- 경로는 새 `WorkspaceAgentAccessController` 에 두었습니다.
- PRO 브랜치가 지워져 Gradle 모듈·영속 분리 구조에 다시 구현했습니다(#359 → #427). 설계는 같습니다.
```

#### 댓글 0191c646-d73a-4074-bdea-4e5be216cce0

```json
{
  "id": "0191c646-d73a-4074-bdea-4e5be216cce0",
  "attachments": [],
  "createdAt": "2026-10-08T08:04:47.993Z",
  "updatedAt": "2026-10-08T08:04:47.941Z",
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
다시 구현한 PR https://github.com/team-minswon/heymoa-server/pull/427 이 PRO 브랜치 `pro-54/외부-에이전트-연결` 에 squash 로 병합됐습니다(`02171371`).

이번에는 Done 으로 두지 않고 In Progress 로 둡니다. 첫 구현은 PRO 에만 들어간 채 브랜치가 지워져 `dev` 에 닿지 못했습니다. 그래서 APP-940 과 함께 PRO → `dev` 로 올라간 뒤에 완료 댓글(⑤)을 달고 닫겠습니다.

- 검증: `--continue spotlessCheck build` 에서 시험 3,101 중 3 실패입니다. 3건은 모두 리눅스 컨테이너의 나노초 시각 비교 시험으로, 변경 없는 `dev` 도 같은 환경에서 똑같이 실패합니다.
- 계약은 다시 만들어 docs#190 미러와 같은 것을 확인했습니다.
```

#### 댓글 a1a87c3a-6201-4550-90c8-c858054427a9

```json
{
  "id": "a1a87c3a-6201-4550-90c8-c858054427a9",
  "attachments": [],
  "createdAt": "2026-10-08T07:08:02.507Z",
  "updatedAt": "2026-10-08T07:08:02.449Z",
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
④ 우회 — Done 에서 In Progress 로 되돌립니다. #359 로 병합한 코드가 지금 살아 있는 브랜치 어디에도 없습니다.

**무엇이 막혔나**
- #359 의 squash 커밋 `1c85a69c` 는 PRO 브랜치 `pro-54/외부-에이전트-연결` 에만 있었습니다. 그 브랜치가 10/7 저녁 원격에서 지워졌습니다. 누가 지웠는지는 GitHub 이벤트 기록에 남지 않았습니다.
- 그 사이 `dev` 가 Gradle 모듈 구조로 바뀌었습니다(PRO-57, APP-943~1011). 도메인 모델도 JPA 를 모르게 갈렸습니다(「영속 분리」, APP-997·999).
  - 그래서 #359 가 그대로 얹히지 않습니다. 파일 위치 충돌 5건, 내용 충돌 3건이 납니다.
  - 또 #359 는 영속성 컨텍스트의 자동 반영에 기대어 쓰여 있었는데, 새 구조에서는 상태를 바꾼 뒤 `save` 를 직접 불러야 합니다.

**어떻게 돌아가나**
- 최신 `dev`(`972c310d`)에서 PRO 브랜치를 다시 만들었습니다.
- 같은 APP 브랜치 이름으로 새 구조에 맞춰 다시 구현합니다. spec(@ `7ef03b2`), plan, 시험 설계는 그대로 씁니다. 바뀌는 것은 다음과 같습니다.
  - 파일 위치: `core`·`persistence`·`api`·루트 시험
  - 명시 저장: 허용 여부를 바꾼 뒤와 회수 루프에서 `save`
  - 엔티티 매핑: `WorkspaceEntity`·`AgentDelegationEntity`
- 계약 미러(docs#190)는 이미 병합돼 있습니다. 다시 생성해 달라진 것이 없는지 대조합니다.

**다시 밟지 않으려면**: PRO 브랜치는 PR 의 base 로 쓰는 동안에도 정리 대상이 될 수 있습니다. 브랜치를 정리하기 전에 `dev` 에 없는 커밋이 있는지 확인해야 합니다.
```

#### 댓글 f12e5b89-97d8-4328-a8a9-2964fad4711e

```json
{
  "id": "f12e5b89-97d8-4328-a8a9-2964fad4711e",
  "attachments": [],
  "createdAt": "2026-10-07T08:51:04.324Z",
  "updatedAt": "2026-10-07T08:51:04.258Z",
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
⑤ 완료 — PR: https://github.com/team-minswon/heymoa-server/pull/359 (PRO 브랜치 `pro-54/외부-에이전트-연결` 에 squash `1c85a69c`) · 계약 미러 docs https://github.com/team-minswon/docs/pull/190 (`403c4feb`)

**된 것**
- `PUT /v1/workspaces/{workspaceId}/agent-access` 로 ADMIN 이 켜고 끕니다.
  - 응답은 204 이고 멱등입니다. MEMBER 는 403 `WORKSPACE_ACCESS_DENIED`, 멤버가 아니면 404 입니다.
- 끄면 같은 트랜잭션에서 그 워크스페이스의 위임을 누가 맡겼든, 개인 토큰이든 OAuth 든 모두 회수합니다.
  - 사유는 `AGENT_ACCESS_DISABLED` 입니다. 다시 켜도 되살리지 않습니다.
- 꺼진 동안 개인 토큰 발급과 OAuth 허락은 403 `AGENT_ACCESS_DISABLED` 입니다. 허락이 막혀도 인가 요청은 남아 다른 워크스페이스로 허락할 수 있습니다.
- `GET /v1/workspaces`·`/{id}` 응답에 `agentAccessAllowed` 를 더했습니다.
- **검증**
  - `./gradlew spotlessCheck build`: 시험 2,937 통과
  - 경합 시험: 끄는 중의 개인 토큰 발급, 끄는 중의 OAuth 허락, 만드는 중의 끄기, 이름 수정 중의 끄기
  - `/mcp` 401 시험
- **리뷰**
  - 로컬 codex 1회차 P1 은 이름 수정이 끄기를 덮는 문제였고, 고쳤습니다. 2회차는 지적 없음입니다.
  - GitHub codex 봇 P2 두 건은 코드 변경 없이 답했습니다(plan 위치, 롤백 경계).

**안 된 것**
- **운영 배포 전입니다.** APP-940 이 PRO 에 들어간 뒤 PRO → `dev` PR 과 운영 배포를 한 번에 합니다.
- **web 쪽은 APP-941 이 합니다.** 계약 사본, `pnpm orval`, 관리 화면, 새 회수 사유 문구가 남았습니다. 그 전까지 web 은 새 사유를 빈 문구로 보입니다.
- **롤백 경계**: 끈 워크스페이스가 생긴 뒤 APP-939 이전 이미지로 롤백하면, 옛 enum 이 새 사유를 읽지 못해 500 이 납니다. 절차는 PR Impact 에 적었습니다. APP-940 의 관리자 회수 사유도 같습니다.

**설계와 달라진 것**
- **추가**: spec 에 없던 이름 수정(`UpdateWorkspaceService`)도 같은 워크스페이스 잠금으로 읽게 했습니다. 잠그지 않고 읽으면 끄기를 켜짐으로 덮기 때문입니다.
- **배치**: 경로는 `AgentDelegationController` 가 아니라 새 `WorkspaceAgentAccessController` 에 두었습니다. 위임 컨트롤러는 워크스페이스 경로를 두지 않는 자리이기 때문입니다.
- 그 밖에는 spec 그대로입니다.
```

#### 댓글 cded6b95-0fc3-4e6c-9c85-dc1a3584b506

```json
{
  "id": "cded6b95-0fc3-4e6c-9c85-dc1a3584b506",
  "attachments": [],
  "createdAt": "2026-10-07T07:58:28.486Z",
  "updatedAt": "2026-10-07T07:58:28.446Z",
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
① 착수 — 브랜치 `feat/app-939/workspace-agent-access-toggle` ← `pro-54/외부-에이전트-연결`(`dev` `18e63d7e` 로 맞춤)

plan: server `docs/issues/APP-939-workspace-agent-access-toggle/plan.md`(spec @ `7ef03b2`). 순서는 다음과 같습니다.
1. 마이그레이션(허용 칸, 회수 사유 열 32자)과 새 회수 사유
2. 워크스페이스 응답의 `agentAccessAllowed`
3. 꺼진 워크스페이스에서 개인 토큰 발급·OAuth 허락 거절(403)
4. 켜기·끄기 API 와 끄면 회수(경합 시험 포함)
5. 계약 생성과 docs 미러

켜기·끄기 서비스와 경로는 `agentdelegation` 에 둡니다. 위임 만들기와 같은 의존 방향(`agentdelegation → workspace`)을 지키려는 것입니다.
```

#### 댓글 68ba6c20-69b1-4333-8511-8043ed2b17cb

```json
{
  "id": "68ba6c20-69b1-4333-8511-8043ed2b17cb",
  "attachments": [],
  "createdAt": "2026-10-07T07:52:06.268Z",
  "updatedAt": "2026-10-07T07:52:06.213Z",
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
② 설계 확정 — spec PR: https://github.com/team-minswon/docs/pull/189 (`projects/PRO-54-외부-에이전트-연결/spec/APP-939/spec.md`)

**정한 것**
- **켜기·끄기**: `PUT /v1/workspaces/{workspaceId}/agent-access` `{"allowed": bool}` → 204, 멱등입니다. ADMIN 만 쓸 수 있고, MEMBER 는 403 `WORKSPACE_ACCESS_DENIED`, 멤버가 아니면 404 입니다.
- **끄면**: 같은 트랜잭션에서 그 워크스페이스의 회수 안 된 위임을 자격 종류와 상관없이 모두 회수합니다. 사유는 `AGENT_ACCESS_DISABLED` 입니다. 다시 켜도 되살아나지 않습니다.
- **경합**: 개인 토큰 발급·OAuth 허락이 이미 잡는 워크스페이스 행 잠금을 끄기도 잡습니다. `/mcp` 요청마다 허용 여부를 다시 보지 않습니다.
- **꺼진 동안**: 개인 토큰 발급과 OAuth 허락은 잠금과 멤버 확인 뒤 403 `AGENT_ACCESS_DISABLED` 를 돌려줍니다. 허락이 막혀도 인가 요청은 남아, 다른 워크스페이스를 고르거나 거절(`access_denied`)할 수 있습니다.
- **노출**: `WorkspaceResponse.agentAccessAllowed`(목록·단건)에 싣습니다. 동의 화면과 개인 토큰 폼이 둘 다 이 응답에서 워크스페이스를 고르기 때문입니다.
- **데이터**
  - `workspaces.agent_access_allowed` 를 더합니다(기본 켜짐).
  - 회수 사유 열을 `VARCHAR(20)` → `VARCHAR(32)` 로 넓힙니다. 새 사유가 21자이기 때문입니다.
  - 끈 사람과 시각은 INFO 로그로만 남깁니다.

**일부러 안 한 것**
- 관리자 목록과 회수는 APP-940 이 맡습니다.
- 화면, 확인창, 막힘 표시, 새 사유 문구, web 계약 사본은 APP-941 이 맡습니다.
- 알림과 일시 정지는 하지 않습니다.

**순서**: APP-939·940 → server PRO → `dev` → 운영 배포 → APP-941
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-939",
  "uuid": "7363e5af-4d3a-459a-ba55-0739081903f1",
  "title": "워크스페이스 외부 에이전트 허용 켜기·끄기 (server)",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-939/워크스페이스-외부-에이전트-허용-켜기끄기-server",
  "gitBranchName": "feature/app-939-워크스페이스-외부-에이전트-허용-켜기끄기-server",
  "createdAt": "2026-10-07T07:36:20.567Z",
  "updatedAt": "2026-10-09T02:29:25.451Z",
  "archivedAt": null,
  "completedAt": "2026-10-08T15:11:41.199Z",
  "startedAt": "2026-10-07T07:51:55.630Z",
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
      "id": "b700c472-511c-438c-ae28-672fa95cd1e9",
      "title": "[APP-939] 워크스페이스 외부 에이전트 허용 켜기·끄기",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/427"
    },
    {
      "id": "6107945d-8a53-452a-b87c-d46d91f70b88",
      "title": "[APP-939] 워크스페이스 외부 에이전트 허용 켜기·끄기",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/359"
    },
    {
      "id": "2fea3cda-67c6-47cb-bd0c-01828855f42f",
      "title": "[APP-939] 워크스페이스 외부 에이전트 허용 켜기·끄기 설계",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/189"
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
      "startedAt": "2026-10-07T07:36:20.567Z",
      "endedAt": "2026-10-07T07:51:55.630Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-07T07:51:55.630Z",
      "endedAt": "2026-10-07T07:53:15.526Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-07T07:53:15.526Z",
      "endedAt": "2026-10-07T07:53:45.526Z"
    },
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-07T07:53:45.526Z",
      "endedAt": "2026-10-07T07:58:27.246Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-07T07:58:27.246Z",
      "endedAt": "2026-10-07T08:50:14.805Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-07T08:50:14.805Z",
      "endedAt": "2026-10-08T07:08:00.387Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-08T07:08:00.387Z",
      "endedAt": "2026-10-08T08:04:20.276Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-08T08:04:20.276Z",
      "endedAt": "2026-10-08T08:04:46.562Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-08T08:04:46.562Z",
      "endedAt": "2026-10-08T15:11:41.230Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-08T15:11:41.230Z",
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
  "cycleId": "696183c3-d16d-46db-be01-647f95ad40f6",
  "relations": {
    "blocks": [
      {
        "id": "APP-941",
        "title": "워크스페이스 외부 에이전트 관리 화면과 막힘 표시 (web)"
      }
    ],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-940",
        "title": "관리자용 외부 에이전트 연결 목록과 관리자 회수 (server)"
      }
    ],
    "duplicateOf": null
  }
}
```
