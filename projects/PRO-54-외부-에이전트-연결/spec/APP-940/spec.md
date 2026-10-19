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

---

## Linear 원문 보존 (2026-10-18)

갱신: 2026-10-18

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-940/관리자용-외부-에이전트-연결-목록과-관리자-회수-server)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 제품 결과

워크스페이스 ADMIN 이 그 워크스페이스에 살아 있는 외부 에이전트 연결을 본다. 위임한 사람, 에이전트 이름, 자격 종류(개인 토큰·OAuth), 연결 시각, 마지막 사용 시각까지만 보이고, 무엇을 읽었는지는 보이지 않는다. ADMIN 이 그중 하나를 회수하면 그 에이전트의 다음 요청이 거절되고, 위임한 팀원의 지난 연결에는 「관리자가 끊었습니다」에 해당하는 사유가 남는다.

## 왜 필요한가

지금 위임 조회와 회수는 본인 것만 된다. ADMIN 은 누가 어떤 외부 AI 에 팀 기록을 열었는지 모르고, 토큰이 새어 나가도 그 사람을 워크스페이스에서 내보내는 것 말고는 끊을 수 없다. PRD 「정한 것」 7 이 목록의 범위(사용 시점까지)와 관리자 회수를 정했다.

## 하는 것

- [ ] ADMIN 이 워크스페이스의 살아 있는 위임 목록을 본다. 항목은 위임한 사람·에이전트 이름·자격 종류·연결 시각·마지막 사용 시각이다. 사용 내역(도구·건수)과 토큰 앞자리는 싣지 않는다
- [ ] ADMIN 이 그 워크스페이스의 위임 하나를 회수한다. 회수 판정은 본인 회수와 같고, 새 회수 사유(관리자 회수)를 남긴다
- [ ] 그 워크스페이스의 ADMIN 만 목록을 보고 회수한다. MEMBER 와 워크스페이스 밖 사용자는 거절한다. 다른 워크스페이스의 위임을 가리키면 없는 위임과 같은 응답이다
- [ ] 이미 회수·만료된 위임을 다시 회수해도 상태와 사유가 바뀌지 않는다
- [ ] 계약을 고쳤으면 docs 미러와 web 사본을 같은 흐름에 넣는다

## 안 하는 것

* 사용 내역 열람, 대리 위임 — 정의가 제외한다
* 지난(회수·만료된) 연결 목록 — 관리자 목록은 살아 있는 통로를 보는 자리다
* 회수 알림 — PRD 「안 하는 것」
* 워크스페이스 허용 켜기·끄기 — <issue id="7363e5af-4d3a-459a-ba55-0739081903f1" href="https://linear.app/minswon/issue/APP-939/워크스페이스-외부-에이전트-허용-켜기끄기-server">APP-939</issue>
* 화면 — <issue id="fb23469f-a6d0-4c2f-958f-82446e0f5484" href="https://linear.app/minswon/issue/APP-941/워크스페이스-외부-에이전트-관리-화면과-막힘-표시-web">APP-941</issue>

## 완료 기준

- [ ] 시험: ADMIN 의 목록에 그 워크스페이스의 살아 있는 개인 토큰·OAuth 위임이 위 항목과 함께 나오고, 회수·만료된 위임과 다른 워크스페이스의 위임은 나오지 않는다
- [ ] 시험: 목록 응답에 사용 내역(도구 이름·건수)과 토큰 앞자리가 없다
- [ ] 시험: ADMIN 이 회수한 위임의 자격으로 보낸 다음 `/mcp` 요청이 거절되고, 위임한 사람의 연결 조회에 관리자 회수 사유가 보인다
- [ ] 시험: MEMBER 의 목록·회수 요청과 다른 워크스페이스 위임의 회수 요청이 거절된다
- [ ] 시험: 이미 회수된 위임을 다시 회수해도 처음 사유가 그대로다

## 의존 관계

* 선행: 없음
* 후속: <issue id="fb23469f-a6d0-4c2f-958f-82446e0f5484" href="https://linear.app/minswon/issue/APP-941/워크스페이스-외부-에이전트-관리-화면과-막힘-표시-web">APP-941</issue>

## 관련 문서

* PRD: docs `projects/PRO-54-외부-에이전트-연결/prd.md` — 「하는 것 · 2단계 보강」, 「정한 것」 7
* 제품 정의: docs `product/definition/domains/외부-연결-실행/외부-에이전트-연결.md` 「표면과 위임」

## 위험과 열린 질문

* **에이전트 이름** — 개인 토큰은 사용자가 지은 연결 이름, OAuth 는 클라이언트가 등록한 이름(<issue id="9d0a54d9-8ef2-438d-9b9d-b07a1fd84a52" href="https://linear.app/minswon/issue/APP-886/동의로-만든-위임과-oauth-access-토큰-발급-server">APP-886</issue> 이 위임 이름으로 둔 값)이다. 관리자 목록에 두 이름을 같은 칸에 보여도 되는지 spec 에서 본다

Source: PRO-54-I16 · docs `projects/PRO-54-외부-에이전트-연결/docs/issues/PRO-54-I16-admin-connection-list-and-revoke.md` @ `eabbc52`
```

### Linear 댓글 원문

#### 댓글 32a72de1-22a8-4ec9-af3a-2696b86cb1ed

```json
{
  "id": "32a72de1-22a8-4ec9-af3a-2696b86cb1ed",
  "attachments": [],
  "createdAt": "2026-10-08T15:11:37.801Z",
  "updatedAt": "2026-10-08T15:11:37.558Z",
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
⑤ 완료 — PR: https://github.com/team-minswon/heymoa-server/pull/431 (PRO) → https://github.com/team-minswon/heymoa-server/pull/432 (`dev`, Rebase and merge `d991e35a`). 운영 배포 `d991e35a`(10/8 12:52 UTC). 계약 미러 docs https://github.com/team-minswon/docs/pull/196.

**된 것**
- **목록** `GET /v1/workspaces/{id}/agent-delegations`
  - ADMIN 이 살아 있는 연결을 누가 맡겼든 연결 시각 최근 순으로 봅니다.
  - 항목은 `delegationId`·`name`·`credentialKind`·`userId`·`userName`·`createdAt`·`lastUsedAt` 입니다. 토큰 앞자리·사용 내역·만료 시각은 싣지 않습니다.
- **회수** `DELETE …/{delegationId}`
  - 살아 있는 연결만 사유 `ADMIN` 으로 끊습니다.
  - 이미 회수됐거나 만료된 연결은 바꾸지 않습니다. 다른 워크스페이스의 연결은 404 입니다.
- **권한**: MEMBER 403, 멤버가 아니면 404 입니다. 계약에 권한 오류를 모두 문서화했습니다(codex 봇 P2 반영).
- **운영 확인**: 배포 정상입니다(Flyway·기동·오류 0, 기존 경로 정상). 새 경로는 화면이 없어 아직 쓰이지 않습니다.

**안 된 것**
- 관리 화면, 회수 확인창, 「관리자가 끊었습니다」 문구, web 계약 사본은 [APP-941](https://linear.app/minswon/issue/APP-941) 이 합니다.
- 롤백 경계는 APP-939 와 같습니다(#431 Impact).

**설계와 달라진 것**
- 없습니다. 목록과 회수는 같은 컨트롤러를 고쳐 커밋 하나로 묶었습니다.
```

#### 댓글 6dff1ec4-37f8-41cd-8f80-c7b1c66aff93

```json
{
  "id": "6dff1ec4-37f8-41cd-8f80-c7b1c66aff93",
  "attachments": [],
  "createdAt": "2026-10-08T11:58:21.342Z",
  "updatedAt": "2026-10-08T11:58:21.290Z",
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
PR https://github.com/team-minswon/heymoa-server/pull/431 이 PRO 브랜치 `pro-54/외부-에이전트-연결` 에 squash 로 병합됐습니다(`2fd0845a`). 계약 미러는 docs https://github.com/team-minswon/docs/pull/196(`b6881f4a`)입니다.

APP-939 와 같이 Done 이 아니라 In Progress 로 둡니다. PRO → `dev` 로 올라가고 운영에 배포된 뒤 완료 댓글(⑤)을 달고 닫겠습니다.

- 검증: `--continue spotlessCheck build` 에서 시험 3,112 중 3 실패입니다. 실패 3건은 리눅스 나노초 시각 비교 시험으로, `dev` 에서도 같은 환경에서 똑같이 실패합니다.
- codex 봇 P2 두 건(권한 오류 404·403 문서화)을 반영했습니다(`a22e5ff3`).
```

#### 댓글 e8e7602d-a1f4-421b-9cef-1c4fe1555e0c

```json
{
  "id": "e8e7602d-a1f4-421b-9cef-1c4fe1555e0c",
  "attachments": [],
  "createdAt": "2026-10-08T09:34:42.687Z",
  "updatedAt": "2026-10-08T09:34:42.645Z",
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
① 착수 — 브랜치 `feat/app-940/admin-agent-connections` ← `pro-54/외부-에이전트-연결`(`02171371`, APP-939 포함)

plan: server `docs/issues/APP-940-admin-agent-connections/plan.md`(spec @ `fa257c4`). 순서는 다음과 같습니다.
1. 회수 사유 `ADMIN`
2. 관리자 목록 `GET /v1/workspaces/{id}/agent-delegations`(조회 서비스, 사용자 조인 조회, 응답 DTO)
3. 관리자 회수 `DELETE …/{delegationId}`(살아 있는 것만 끊음)
4. 계약 생성과 docs 미러

서비스와 포트는 `core`, 조회 구현은 `persistence`, 경로는 `api` 의 `WorkspaceAgentAccessController` 에 둡니다.
```

#### 댓글 335b9451-e3fd-463f-a016-88e8fb28ba5d

```json
{
  "id": "335b9451-e3fd-463f-a016-88e8fb28ba5d",
  "attachments": [],
  "createdAt": "2026-10-08T09:29:35.173Z",
  "updatedAt": "2026-10-08T09:29:35.098Z",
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
② 설계 확정 — spec PR: https://github.com/team-minswon/docs/pull/195 (`projects/PRO-54-외부-에이전트-연결/spec/APP-940/spec.md`)

**정한 것**
- **목록** `GET /v1/workspaces/{workspaceId}/agent-delegations`
  - 회수·만료되지 않은 위임만 연결 시각 최근 순으로 싣고, 페이지는 나누지 않습니다.
  - 항목은 `delegationId`·`name`·`credentialKind`·`userId`·`userName`·`createdAt`·`lastUsedAt` 입니다.
  - 토큰 앞자리, 사용 내역, 만료 시각은 싣지 않습니다.
- **이름**: 본인 목록과 같은 `name` 한 칸입니다. 개인 토큰은 사용자가 지은 이름, OAuth 는 등록 이름이고, `credentialKind` 로 가립니다.
- **회수** `DELETE /v1/workspaces/{workspaceId}/agent-delegations/{delegationId}` → 204
  - 살아 있는 위임만 사유 `ADMIN` 으로 끊습니다.
  - 이미 회수됐거나 만료된 위임은 204 이고 아무것도 바꾸지 않습니다.
  - 위임 행만 잠급니다. 본인 회수와 같습니다.
- **권한**: MEMBER 는 403 `WORKSPACE_ACCESS_DENIED`, 멤버가 아니면 404 `WORKSPACE_NOT_FOUND`, 다른 워크스페이스나 없는 위임은 404 `AGENT_DELEGATION_NOT_FOUND` 입니다.
- **기록**: 누가 끊었는지는 INFO 로그로만 남깁니다(`userId`=관리자, `targetUserId`=위임한 사람). 마이그레이션은 없습니다.

**일부러 안 한 것**
- 돌아갈 호스트, 이메일·사진, 지난 연결은 목록에 싣지 않습니다.
- 회수한 관리자를 칸으로 남기지 않습니다.
- 관리자 회수가 워크스페이스 행을 잠그지 않습니다.
- 화면과 문구는 APP-941 이 합니다.

**순서**: APP-940 → server PRO(APP-939 와 같은 브랜치) → `dev` → 운영 배포 → APP-941
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-940",
  "uuid": "4837f1c5-4e4a-4de5-9efa-6213a44487bb",
  "title": "관리자용 외부 에이전트 연결 목록과 관리자 회수 (server)",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-940/관리자용-외부-에이전트-연결-목록과-관리자-회수-server",
  "gitBranchName": "feature/app-940-관리자용-외부-에이전트-연결-목록과-관리자-회수",
  "createdAt": "2026-10-07T07:36:22.274Z",
  "updatedAt": "2026-10-08T15:11:44.992Z",
  "archivedAt": null,
  "completedAt": "2026-10-08T15:11:44.929Z",
  "startedAt": "2026-10-08T09:29:29.254Z",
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
      "id": "112aadf9-038a-4193-9461-df3b3b22a642",
      "title": "[APP-940] 관리자용 외부 에이전트 연결 목록과 관리자 회수",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/431"
    },
    {
      "id": "90276d22-ab6d-44ee-9c16-080702c4e974",
      "title": "[APP-940] 관리자용 외부 에이전트 연결 목록과 관리자 회수 설계",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/195"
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
      "startedAt": "2026-10-07T07:36:22.274Z",
      "endedAt": "2026-10-08T09:29:29.254Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-08T09:29:29.254Z",
      "endedAt": "2026-10-08T09:30:42.386Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-08T09:30:42.386Z",
      "endedAt": "2026-10-08T09:31:05.724Z"
    },
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-08T09:31:05.724Z",
      "endedAt": "2026-10-08T09:34:40.980Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-08T09:34:40.980Z",
      "endedAt": "2026-10-08T11:57:19.347Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-08T11:57:19.347Z",
      "endedAt": "2026-10-08T11:58:19.219Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-08T11:58:19.219Z",
      "endedAt": "2026-10-08T15:11:44.977Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-08T15:11:44.977Z",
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
        "id": "APP-886",
        "title": "동의로 만든 위임과 OAuth access 토큰 발급 (server)"
      },
      {
        "id": "APP-939",
        "title": "워크스페이스 외부 에이전트 허용 켜기·끄기 (server)"
      }
    ],
    "duplicateOf": null
  }
}
```
