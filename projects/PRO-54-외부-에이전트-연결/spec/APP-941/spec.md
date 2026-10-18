# 워크스페이스 ADMIN 이 설정에서 외부 에이전트를 끄고 연결을 보고 끊으며, 팀원은 끊긴 이유와 막힌 워크스페이스를 화면에서 안다

- 이슈: [APP-941](https://linear.app/minswon/issue/APP-941) — 선행 [APP-939](https://linear.app/minswon/issue/APP-939)·[APP-940](https://linear.app/minswon/issue/APP-940)(server, 운영 `d991e35a`) · 후속 [APP-933](https://linear.app/minswon/issue/APP-933)(운영 OAuth 안내 켜기)
- 프로젝트: [PRO-54 외부 에이전트 연결](../../prd.md) — 「하는 것 · 2단계 보강」, 「정한 것」 7, 「영향과 위험 (2단계 보강)」
- 영향받는 서비스: heymoa-web
- 계약 변경: 없음. web 사본 `openapi3.yml` 을 docs `contracts/specs/openapi3-server.yml`(docs#190·#196 반영)에서 다시 만들고 `pnpm orval` 을 돌린다
- 읽은 문서: docs `origin/main @ b6881f4` · heymoa-web `dev @ 0a7f8a7` · heymoa-server `dev @ d991e35a`(운영과 같음)

## 무엇이 문제인가

server 는 2026-10-08 운영에 워크스페이스 관리자 통제를 열었다(APP-939·940). 그러나 web 에는 그 화면이 없어 ADMIN 이 쓸 수 없고, 팀원 화면은 새 상태를 모른다.

| 자리 | 지금 web |
|---|---|
| 설정 대화상자 | 「워크스페이스」 아래 일반·멤버·연동, 「계정」 아래 내 계정·외부 에이전트(본인 연결, APP-804). 관리 항목 자리가 없다 |
| 역할 판정 | 멤버·연동 탭이 멤버 목록에서 내 역할을 찾아 ADMIN 여부를 가른다. 역할을 모르는 동안 관리 버튼을 그리지 않고, 연동 탭은 MEMBER 에게 상태와 「관리자만」 안내만 보인다 |
| 본인 연결 화면 | 개인 토큰 폼이 `GET /v1/workspaces` 의 워크스페이스를 선택 상자로 고른다(기본은 지금 워크스페이스). 회수는 확인창(AlertDialog)을 거친다. 회수 사유 문구 표에 `USER`·`MEMBERSHIP_ENDED`·`REFRESH_TOKEN_REUSED` 셋만 있어 새 사유는 빈 문구로 보인다 |
| 동의 화면(APP-888) | 같은 워크스페이스 목록에서 고르고, 하나면 자동으로 고른다. 오류 코드는 `errorCodeOf` 로 읽는다 |
| 계약 사본 | `agentAccessAllowed`·`PUT …/agent-access`·관리자 목록·회수 경로가 없다. 사본은 `scripts/sync-openapi.mjs` 가 docs 미러에서 `/internal/**` 를 빼고 만든다 |

server 가 이미 주는 것은 다음과 같다(운영 `d991e35a`).

- `GET /v1/workspaces`·`/{id}` 응답의 `agentAccessAllowed`
- `PUT /v1/workspaces/{id}/agent-access` `{allowed}` → 204(ADMIN). 끄면 그 워크스페이스의 연결을 모두 회수한다
- `GET /v1/workspaces/{id}/agent-delegations`(ADMIN): 살아 있는 연결의 `delegationId`·`name`·`credentialKind`·`userId`·`userName`·`createdAt`·`lastUsedAt`
- `DELETE /v1/workspaces/{id}/agent-delegations/{delegationId}` → 204(ADMIN). 살아 있는 것만 끊는다
- 개인 토큰 발급·OAuth 허락의 403 `AGENT_ACCESS_DISABLED`. 허락이 막혀도 인가 요청은 남는다
- 회수 사유 `AGENT_ACCESS_DISABLED`·`ADMIN`
- 목록·회수·켜기·끄기 모두 MEMBER 는 403 `WORKSPACE_ACCESS_DENIED`, 멤버가 아니면 404 `WORKSPACE_NOT_FOUND`

## 이렇게 만든다

### 자리 — 「워크스페이스 › 외부 에이전트」

- 설정 대화상자의 「워크스페이스」 그룹에 새 항목 「외부 에이전트」를 둔다. 「연동」(HeyMoa 가 Linear·GitHub 로 나가는 연결)과 섞지 않는다 — 외부 에이전트는 바깥에서 들어오는 연결이다.
- 「계정 › 외부 에이전트」와 이름이 같으므로 두 화면 머리말에 한 줄씩 가른다. 워크스페이스 쪽은 「팀이 외부 에이전트 연결을 허용할지 정하고 열린 연결을 관리합니다」, 계정 쪽은 기존 설명(본인 연결)을 그대로 둔다.

### 역할에 따른 표시

- 항목은 모든 멤버에게 보인다. 역할은 연동 탭과 같이 멤버 목록에서 내 역할로 가르고, 역할을 모르는 동안에는 관리 UI 를 그리지 않는다.
- **ADMIN**: 허용 토글, 살아 있는 연결 목록, 연결마다 「끊기」.
- **MEMBER**: 「켜짐」/「꺼짐」 상태(`GET /v1/workspaces/{id}` 의 `agentAccessAllowed`)와 「외부 에이전트 연결은 관리자만 바꿀 수 있습니다」 안내. 목록은 부르지 않는다 — ADMIN 전용이다.

### 관리 화면 (ADMIN)

```mermaid
flowchart TD
    A[워크스페이스 › 외부 에이전트] --> B{허용 토글}
    B -- 끄기 --> C["확인창: 지금 연결된 N개가 모두 끊기고<br/>다시 켜도 되살아나지 않습니다"]
    C -- 끄기 --> D[PUT agent-access false]
    C -- 취소 --> A
    B -- 켜기 --> E[PUT agent-access true]
    A --> F[살아 있는 연결 목록]
    F -- 끊기 --> G["확인창: 이름 · 맡긴 사람"]
    G -- 끊기 --> H[DELETE agent-delegations/id]
    D & E & H --> I[워크스페이스 · 관리자 목록 · 내 연결 다시 읽기]
```

- **끄기 확인창**: 「지금 연결된 N개가 모두 끊기고, 다시 켜도 되살아나지 않습니다. 끈 동안은 누구도 이 워크스페이스로 연결할 수 없습니다.」 N 은 같은 화면이 이미 읽은 관리자 목록의 개수다. ADMIN 본인의 연결도 N 에 들어간다. 켜기는 확인 없이 바로 켠다.
- **목록**: 행마다 이름, 자격 종류 배지(「OAuth」·「개인 토큰」), 맡긴 사람 이름, 연결 시각, 마지막 사용 시각(없으면 「아직 안 씀」)을 보인다. 사용 내역은 보이지 않는다. OAuth 이름은 에이전트가 스스로 정한 값이라 사칭될 수 있어 배지를 함께 둔다. 비면 「열린 연결이 없습니다」.
- **끊기 확인창**: 본인 회수와 같은 AlertDialog 에 이름과 맡긴 사람을 보인다.
- 끄기·켜기·끊기가 끝나면 워크스페이스 정보, 관리자 목록, 본인 연결 목록을 다시 읽는다 — ADMIN 본인의 연결도 끊겼을 수 있다.
- 꺼져 있으면 토글 옆에 「꺼짐 — 새 연결을 만들 수 없습니다」를 보인다. 끈 뒤에는 목록이 비어 「열린 연결이 없습니다」가 보인다.

### 팀원 화면

- **회수 사유 문구**: 본인 연결 화면의 지난 연결에 두 사유를 더한다. `AGENT_ACCESS_DISABLED` 는 「워크스페이스에서 외부 에이전트를 막아 끊겼습니다.」, `ADMIN` 은 「관리자가 끊었습니다.」 문구 표가 타입으로 모든 사유를 요구하므로 빠뜨리면 타입 검사가 잡는다.
- **막힌 워크스페이스**(개인 토큰 폼·동의 화면): 선택 상자에 남기되 고를 수 없게 하고 「(외부 에이전트 꺼짐)」을 붙인다. 기본값이나 자동으로 고른 워크스페이스가 막혀 있으면 「관리자가 이 워크스페이스의 외부 에이전트 연결을 꺼 두었습니다」를 띄우고 만들기·허락 버튼을 잠근다. 동의 화면의 「거절」은 그대로다. 모든 워크스페이스가 막혀 있으면 같은 안내만 남는다.
- **고르는 사이 꺼짐**: 개인 토큰 발급이나 허락이 403 `AGENT_ACCESS_DISABLED` 로 돌아오면 워크스페이스 목록을 다시 읽어 그 워크스페이스를 꺼짐으로 보이고 같은 안내를 띄운다. 동의 화면은 닫지 않는다 — 서버에 인가 요청이 남아 있어 다른 워크스페이스로 허락하거나 거절할 수 있다.

### 계약 사본과 목

- `openapi3.yml` 을 docs 미러에서 `scripts/sync-openapi.mjs` 로 다시 만들고 `pnpm orval` 을 돌린다. 생성 훅: 허용 변경, 관리자 목록·회수.
- MSW 목에 워크스페이스 `agentAccessAllowed`, 허용 변경(끄면 그 워크스페이스의 목 위임을 사유 `AGENT_ACCESS_DISABLED` 로 회수), 관리자 목록·회수, 꺼진 워크스페이스로의 발급·허락 403 을 더한다.

### 배포 순서

- server 는 이미 운영에 있어 설정값으로 감추지 않는다.
- web PRO-54 브랜치를 `dev` 에서 새로 만들고, APP 브랜치를 로컬 squash 로 PRO 에, PRO 를 rebase 로 `dev` 에 넣은 뒤 `main` 에 올린다. Vercel 이 `main` 에서 운영을 빌드한다. push 는 사용자 확인 뒤에 한다.

## 무엇을 포기했나

| 대안 | 왜 안 골랐나 |
|---|---|
| 「연동」 탭 안에 둠 | 연동은 HeyMoa 가 나가는 연결이고 외부 에이전트는 들어오는 연결이다. 섞으면 무엇을 끄는지 헷갈린다 |
| MEMBER 에게 항목을 숨김 | 단순하지만 팀원이 막힌 이유를 설정에서 찾을 수 없다. 연동 탭도 MEMBER 에게 상태를 보인다 |
| 끄기 확인창에 연결 수 없이 문구만 | 무엇이 끊기는지 감이 오지 않는다. 목록이 같은 화면에 있어 수를 보이는 데 요청이 더 들지 않는다 |
| 켜기에도 확인창 | 켜기는 아무것도 되살리지 않고 새 연결만 다시 허용한다. 되돌리기 쉬운 쪽에 확인을 두면 확인창의 무게가 흐려진다 |
| 막힌 워크스페이스를 선택 상자에서 뺌 | 내 워크스페이스가 왜 없는지 알 수 없다 |
| 403 을 일반 오류 문구로 보임 | 왜 실패했는지 모르고 같은 워크스페이스를 다시 고르게 된다 |
| 역할을 `GET /v1/workspaces/{id}` 의 `role` 로 가름 | 멤버·연동 탭이 멤버 목록으로 가르는 방식과 갈린다. 한 대화상자 안에서 같은 판정을 쓴다 |

## 범위 밖

- 사용 내역 열람, 대리 위임 — 제품 정의가 제외한다
- 회수·차단 알림 — PRD 「안 하는 것」
- OAuth 안내 켜기 — APP-933(이 이슈 운영 반영 뒤)
- 관리자 목록의 지난 연결 — APP-940 spec 이 살아 있는 연결만 싣기로 했다

## 어떻게 실패하나

| 실패 | 감지 | 영향 | 복구 |
|---|---|---|---|
| MEMBER 에게 토글·끊기가 보임 | 컴포넌트 시험(역할별 표시) | 눌러도 server 가 403 으로 막지만 화면이 거짓말을 한다 | web 을 고쳐 다시 배포한다 |
| 확인 없이 끄거나 끊음 | 컴포넌트 시험(취소하면 요청이 가지 않음) | 연결이 모두 끊기고 되살릴 수 없다 — **못 되돌리는 지점** | 팀원이 다시 연결한다 |
| 막힌 워크스페이스를 고를 수 있음 | 컴포넌트 시험 | server 가 403 으로 막으므로 연결은 생기지 않는다. 화면만 헷갈린다 | web 수정 |
| 새 사유 문구가 빠짐 | 타입 검사(문구 표가 모든 사유를 요구) | 지난 연결의 사유가 빈 칸 | web 수정 |
| 계약 사본이 server 와 어긋남 | `pnpm orval` 뒤 타입 검사, 로컬 끝-끝 | 요청·응답 모양이 틀려 기능이 동작하지 않는다 | 미러에서 다시 만든다 |

## 열린 질문

- 없습니다

## 다 됐다고 판단하는 기준

- [ ] MEMBER 에게는 관리 UI 가 보이지 않고 켜짐/꺼짐과 안내만 보인다. 역할을 모르는 동안 관리 UI 를 그리지 않는다(컴포넌트 시험)
- [ ] ADMIN 이 끄면 연결 수가 적힌 확인창을 거쳐 허용 해제 요청이 가고, 취소하면 아무 요청도 가지 않는다(컴포넌트 시험)
- [ ] 관리자 목록에 이름·자격 종류·맡긴 사람·연결 시각·마지막 사용 시각만 보이고, 끊기는 확인창을 거쳐 요청이 가며 목록이 다시 읽힌다(컴포넌트 시험)
- [ ] 팀원의 지난 연결에 두 새 사유 문구가 보인다(컴포넌트 시험)
- [ ] 막힌 워크스페이스는 개인 토큰 폼과 동의 화면에서 고를 수 없고 안내가 보이며, 403 `AGENT_ACCESS_DISABLED` 가 오면 꺼짐 안내로 바뀐다(컴포넌트 시험)
- [ ] MSW e2e: ADMIN 이 끄고 → 팀원 연결 목록에 차단 사유가 보인다
- [ ] 로컬 끝-끝: 최신 server `dev` 를 로컬 컨테이너로 띄워 끄기·목록·끊기가 동작하고, 꺼진 워크스페이스로 개인 토큰·OAuth 연결이 만들어지지 않는다
- [ ] `pnpm test:run && pnpm verify` 통과

---

## Linear 원문 보존 (2026-10-18)

갱신: 2026-10-18

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-941/워크스페이스-외부-에이전트-관리-화면과-막힘-표시-web)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 제품 결과

워크스페이스 ADMIN 이 워크스페이스 설정에서 외부 에이전트 허용을 끄고 켜고, 살아 있는 연결 목록을 보고, 연결 하나를 회수한다. 끄기 전에는 무엇이 끊기는지 확인을 받는다. 팀원은 끊긴 연결에서 왜 끊겼는지(워크스페이스 차단·관리자 회수)를 보고, 막힌 워크스페이스로는 연결을 만들 수 없으며 그 이유를 안다.

## 왜 필요한가

<issue id="7363e5af-4d3a-459a-ba55-0739081903f1" href="https://linear.app/minswon/issue/APP-939/워크스페이스-외부-에이전트-허용-켜기끄기-server">APP-939</issue>·<issue id="4837f1c5-4e4a-4de5-9efa-6213a44487bb" href="https://linear.app/minswon/issue/APP-940/관리자용-외부-에이전트-연결-목록과-관리자-회수-server">APP-940</issue>이 server 에 허용·목록·회수를 열어도, 화면이 없으면 ADMIN 이 쓸 수 없다. 팀원 쪽 화면은 새 회수 사유 둘을 모르고, 막힌 워크스페이스를 동의 화면과 개인 토큰 폼에서 고를 수 있는 것처럼 보인다.

## 하는 것

- [ ] ADMIN 에게만 보이는 워크스페이스 설정 항목에서 외부 에이전트 허용을 켜고 끈다. 끄기 전 확인에서 그 워크스페이스의 연결이 모두 끊기고 다시 켜도 되살아나지 않는다는 것을 알린다
- [ ] 같은 자리에 살아 있는 연결 목록(위임한 사람·에이전트 이름·자격 종류·연결 시각·마지막 사용 시각)을 보이고, 연결마다 회수한다. 사용 내역은 보이지 않는다
- [ ] 팀원의 연결 화면(설정 › 계정 › 외부 에이전트)이 지난 연결의 두 새 사유를 문구로 보인다
- [ ] 막힌 워크스페이스는 개인 토큰 폼과 OAuth 동의 화면에서 고를 수 없고, 막혀 있다는 안내가 보인다. 고르는 사이 막혀 server 가 거절하면 그 안내로 바꿔 보인다
- [ ] web 사본 계약과 생성 훅·목을 server 계약에 맞춘다

## 안 하는 것

* 사용 내역 열람 — 정의가 제외한다
* 회수 알림 — PRD 「안 하는 것」
* OAuth 안내 켜기 — <issue id="4018f3c0-9121-4c23-aaf6-6d96807329f1" href="https://linear.app/minswon/issue/APP-933/운영-oauth-연결-안내-켜기와-안내-한-갈래로-정리-web">APP-933</issue>

## 완료 기준

- [ ] 시험(컴포넌트): MEMBER 에게는 관리 항목이 보이지 않는다. ADMIN 이 확인을 거쳐 끄면 허용 해제 요청이 가고, 확인을 취소하면 아무 요청도 가지 않는다
- [ ] 시험(컴포넌트): 목록에 위 항목만 보이고 회수 요청이 간다. 회수 뒤 목록이 갱신된다
- [ ] 시험(컴포넌트): 팀원의 지난 연결에 두 새 사유 문구가 보인다
- [ ] 시험(컴포넌트): 막힌 워크스페이스는 개인 토큰 폼과 동의 화면에서 고를 수 없고 안내가 보인다
- [ ] MSW e2e: ADMIN 이 끄고 → 팀원 목록에 차단 사유가 보이는 흐름이 지나간다
- [ ] 로컬 끝-끝: <issue id="7363e5af-4d3a-459a-ba55-0739081903f1" href="https://linear.app/minswon/issue/APP-939/워크스페이스-외부-에이전트-허용-켜기끄기-server">APP-939</issue>·<issue id="4837f1c5-4e4a-4de5-9efa-6213a44487bb" href="https://linear.app/minswon/issue/APP-940/관리자용-외부-에이전트-연결-목록과-관리자-회수-server">APP-940</issue> 을 얹은 server 로 끄기·목록·회수가 동작하고, 꺼진 워크스페이스로 개인 토큰·OAuth 연결이 만들어지지 않는다

## 의존 관계

* 선행: <issue id="7363e5af-4d3a-459a-ba55-0739081903f1" href="https://linear.app/minswon/issue/APP-939/워크스페이스-외부-에이전트-허용-켜기끄기-server">APP-939</issue> · <issue id="4837f1c5-4e4a-4de5-9efa-6213a44487bb" href="https://linear.app/minswon/issue/APP-940/관리자용-외부-에이전트-연결-목록과-관리자-회수-server">APP-940</issue>
* 후속: <issue id="4018f3c0-9121-4c23-aaf6-6d96807329f1" href="https://linear.app/minswon/issue/APP-933/%EC%9A%B4%EC%98%81-oauth-%EC%97%B0%EA%B2%B0-%EC%95%88%EB%82%B4-%EC%BC%9C%EA%B8%B0%EC%99%80-%EC%95%88%EB%82%B4-%ED%95%9C-%EA%B0%88%EB%9E%98%EB%A1%9C-%EC%A0%95%EB%A6%AC-web">APP-933</issue> (운영 OAuth 연결 안내 켜기, web)

## 관련 문서

* PRD: docs `projects/PRO-54-외부-에이전트-연결/prd.md` — 「하는 것 · 2단계 보강」, 「정한 것」 7, 「영향과 위험 (2단계 보강)」
* 제품 정의: docs `product/definition/domains/외부-연결-실행/외부-에이전트-연결.md` 「표면과 위임」

## 위험과 열린 질문

* **관리 항목의 자리** — 워크스페이스 설정에 「외부 에이전트」를 새로 둘지, 「연동」 안에 둘지 spec 에서 정한다
* **끄기 확인에 끊길 연결 수를 보일지** — 목록과 같은 자리에 두면 수를 그대로 보일 수 있다. spec 에서 정한다

Source: PRO-54-I17 · docs `projects/PRO-54-외부-에이전트-연결/docs/issues/PRO-54-I17-web-admin-agent-controls.md` @ `eabbc52`
```

### Linear 댓글 원문

#### 댓글 bca155da-34f3-493d-adf1-ba3c85eca845

```json
{
  "id": "bca155da-34f3-493d-adf1-ba3c85eca845",
  "attachments": [],
  "createdAt": "2026-10-08T16:46:09.801Z",
  "updatedAt": "2026-10-08T17:14:03.949Z",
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
머지: [c647378](https://github.com/team-minswon/heymoa-web/commit/c6473783e27419e0fd509d9ccdea3b2a139c52f3) (web `dev`, PRO `pro-54/외부-에이전트-연결` 에 squash 한 뒤 fast-forward). `main` 도 같은 커밋으로 fast-forward 했고, Vercel Production 배포가 성공했습니다(2026-10-09 02:13 KST).

**된 것**
- 설정 › 워크스페이스 › 외부 에이전트
  - ADMIN: 허용 토글. 끌 때만 연결 수가 적힌 확인창이 뜹니다.
  - ADMIN: 열린 연결 목록(이름·자격 종류·맡긴 사람·연결·마지막 사용)과 연결마다 끊기
  - MEMBER: 켜짐·꺼짐과 「관리자만 바꿀 수 있습니다」 안내만 보입니다.
  - 역할을 모르는 동안에는 관리 UI 를 그리지 않습니다.
- 계정 › 외부 에이전트: 지난 연결에 새 사유 문구 둘이 보입니다.
  - 「워크스페이스에서 외부 에이전트를 막아 끊겼습니다.」
  - 「관리자가 끊었습니다.」
- 개인 토큰 폼과 OAuth 동의 화면
  - 꺼진 워크스페이스는 「(외부 에이전트 꺼짐)」으로 잠기고 안내가 뜹니다.
  - 고르는 사이 꺼져 403 이 오면 목록을 다시 읽어 같은 안내로 바꿉니다. 동의 화면은 닫지 않고, 거절은 그대로 됩니다.
- 검증
  - 컴포넌트 시험, MSW e2e(관리자가 끄면 → 내 지난 연결에 차단 사유)
  - 전체 관문: test:run 2,137, verify, e2e 92, OAuth e2e 4
  - 최신 server `dev`(`d991e35a`)를 일회용 DB 로 띄워 관리자·팀원 두 사람으로 끝까지 확인했습니다.
    - 끊기·끄기 뒤 해당 토큰의 `/mcp` 는 401 입니다.
    - 꺼진 워크스페이스로 개인 토큰·OAuth 허락은 403 입니다. 허락이 막혀도 요청은 남아, 다른 팀으로 허락할 수 있었습니다.
    - 다시 켜도 끊긴 연결은 되살아나지 않습니다.

**안 된 것**
- 운영에서 실제로 끄거나 끊어 보지는 않았습니다. 되돌릴 수 없는 동작이라 로컬 끝-끝으로 대신했습니다.
- 계약 사본에는 PRO-48 변경(관계 조회 경로·regions·suggestedAssignment·요약 outline/signals 삭제)이 들어가지 않았습니다. 그 작업의 web 몫입니다(위 ④).
- 다음은 [APP-933](https://linear.app/minswon/issue/APP-933)(운영 OAuth 안내 켜기)입니다.

**설계와 달라진 것**
- 꺼짐 안내에 「다시 확인」 버튼을 더했습니다.
  - 앱은 창 포커스로 다시 읽지 않아, 화면을 열어 둔 채 관리자가 켜면 잠금이 풀리지 않았습니다(codex 5회차).
- 개인 토큰 폼의 403 은 전역 토스트를 띄우지 않고 인라인 안내만 둡니다. 다른 실패는 지금처럼 토스트입니다.
- 계약 사본은 통째로 받지 않고 APP-939·940 변경만 옮겼습니다(위 ④).
```

#### 댓글 64615be8-9df6-4565-8b8c-d705cb533d5c

```json
{
  "id": "64615be8-9df6-4565-8b8c-d705cb533d5c",
  "attachments": [],
  "createdAt": "2026-10-08T16:13:23.731Z",
  "updatedAt": "2026-10-08T16:13:36.805Z",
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
codex 리뷰(`codex exec review --base pro-54/외부-에이전트-연결`, gpt-6.1-sol)를 6회차까지 돌렸습니다. 6회차에 지적이 없어 끝냈습니다. P2 9건을 모두 고쳤고, 건마다 시험을 더했습니다(고치기 전 코드에서 실패함을 확인).

- 처음엔 로컬 codex 가 401 이었습니다. refresh 토큰이 재사용돼 갱신이 안 되던 것이고, 다시 로그인하니 풀렸습니다.
- 1회차 `254ad37`
  - 관리자 목록을 열 때마다 다시 읽습니다. 계정 탭에서 만든 연결이 60초 동안 안 보였습니다.
  - 동의 화면의 403 잠금을 데이터로만 가릅니다. 관리자가 다시 켜도 잠긴 채였습니다.
- 2회차 `2d158c4`
  - 허락이 도는 동안 워크스페이스 선택을 잠급니다.
  - 다시 읽기가 실패하면 캐시가 있어도 실패를 보입니다.
  - 허용 상태도 열 때마다 다시 읽습니다.
- 3회차 `d030ed8`
  - 403 복구의 reset 이 새 허락을 끊던 경쟁을 없앴습니다.
  - 토큰 폼은 `AGENT_ACCESS_DISABLED` 만 전역 토스트에서 뺍니다. `meta.suppressErrorToast` 가 코드 목록도 받게 했습니다.
- 4회차 `7f312f5`
  - 목의 사용 내역도 본인 연결만 보입니다. 남의 연결은 404 입니다.
- 5회차 `4ecace8`
  - 꺼짐 안내에 「다시 확인」을 두었습니다. 창 포커스로 다시 읽지 않아, 열어 둔 채 관리자가 켜면 잠금이 안 풀렸습니다.
```

#### 댓글 a008f4b8-d463-41a1-96a6-705c5566cf0d

```json
{
  "id": "a008f4b8-d463-41a1-96a6-705c5566cf0d",
  "attachments": [],
  "createdAt": "2026-10-08T15:38:32.105Z",
  "updatedAt": "2026-10-08T15:38:32.061Z",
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
계약 사본을 통째로 받지 않고 APP-939·940 변경만 옮겼습니다.

- docs 미러(`226b252`)에는 web 이 아직 받지 않은 PRO-48(관계 온톨로지) 계약 변경이 먼저 들어와 있습니다.
  - 추가: `GET /v1/notes/{noteId}/relations`, 분석 흐름 `regions`(필수), 검토 항목 `suggestedAssignment`(필수)
  - 삭제: 회의 요약의 `outline`·`signals`
- `scripts/sync-openapi.mjs` 로 그대로 받으면 그 작업의 web 몫(타입·목)이 이 이슈에 섞입니다. 그래서 스크립트로 다시 만든 뒤 그 경로 다섯·스키마 넷만 옛 사본 값으로 되돌렸습니다.
- 결과: web 사본은 70 → 73경로입니다(`agent-access`·관리자 목록·관리자 회수). 남은 차이는 위 PRO-48 변경뿐입니다.
- PRO-48 web 작업이 사본을 다시 만들 때 위 변경이 함께 들어옵니다.
- 커밋: `215ec0d`(web `feat/app-941/admin-agent-controls`)
```

#### 댓글 929735d8-7174-4f29-af24-c5070030d8c9

```json
{
  "id": "929735d8-7174-4f29-af24-c5070030d8c9",
  "attachments": [],
  "createdAt": "2026-10-08T15:27:43.424Z",
  "updatedAt": "2026-10-08T15:27:43.384Z",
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
착수합니다. spec: docs `projects/PRO-54-외부-에이전트-연결/spec/APP-941/spec.md` @ `226b252`

- 순서: 계약 사본(`sync-openapi` + `pnpm orval`)과 MSW 목 → 팀원 화면(회수 사유 문구 둘, 꺼진 워크스페이스 잠금·안내·403 처리) → 설정 › 워크스페이스 「외부 에이전트」 관리 화면 → e2e → 최신 server 와 로컬 끝-끝 확인입니다.
- 브랜치는 web 에 새로 만든 `pro-54/외부-에이전트-연결`(`dev` `0a7f8a7` 에서) 아래 `feat/app-941/admin-agent-controls` 입니다.
- plan: 이 브랜치의 `docs/issues/APP-941-admin-agent-controls/plan.md`
```

#### 댓글 0584e959-b03c-4a95-afcd-9bd5089a3191

```json
{
  "id": "0584e959-b03c-4a95-afcd-9bd5089a3191",
  "attachments": [],
  "createdAt": "2026-10-08T15:19:17.728Z",
  "updatedAt": "2026-10-08T15:19:17.597Z",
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
② 설계 확정 — spec PR: https://github.com/team-minswon/docs/pull/197 (`projects/PRO-54-외부-에이전트-연결/spec/APP-941/spec.md`)

**정한 것**
- **자리**: 설정 「워크스페이스」 그룹에 새 항목 「외부 에이전트」를 둡니다. 「연동」(나가는 연결)과 섞지 않고, 「계정 › 외부 에이전트」와는 머리말 한 줄로 가릅니다.
- **역할별 표시**: 항목은 모두에게 보입니다.
  - ADMIN 에게는 허용 토글, 살아 있는 연결 목록(이름·자격 종류 배지·맡긴 사람·연결 시각·마지막 사용), 끊기가 보입니다.
  - MEMBER 에게는 켜짐/꺼짐과 「관리자만 바꿀 수 있습니다」만 보입니다.
  - 역할은 멤버·연동 탭처럼 멤버 목록으로 가립니다.
- **확인창**
  - 끄기: 「지금 연결된 N개가 모두 끊기고 다시 켜도 되살아나지 않습니다」
  - 켜기: 바로 켭니다.
  - 하나 끊기: 이름과 맡긴 사람을 보이는 확인창입니다.
  - 끄기·켜기·끊기 뒤에는 워크스페이스, 관리자 목록, 내 연결을 다시 읽습니다.
- **팀원 화면**
  - 사유 문구 둘을 넣습니다: 「워크스페이스에서 외부 에이전트를 막아 끊겼습니다」, 「관리자가 끊었습니다」.
  - 막힌 워크스페이스는 개인 토큰 폼과 동의 화면의 선택 상자에 「(외부 에이전트 꺼짐)」으로 남고, 고를 수 없으며 안내가 보입니다.
  - 403 `AGENT_ACCESS_DISABLED` 가 오면 목록을 다시 읽어 같은 안내로 바꿉니다. 동의 화면은 닫지 않습니다.
- **계약 사본**: `scripts/sync-openapi.mjs` 와 `pnpm orval` 로 맞추고, MSW 목을 늘립니다.

**일부러 안 한 것**
- MEMBER 에게 목록을 보이지 않습니다(ADMIN 전용 API).
- 켜기에는 확인창을 두지 않습니다.
- 사용 내역과 알림은 다루지 않습니다.
- OAuth 안내 켜기는 APP-933 이 합니다.

**순서**: web PRO-54(`dev` 에서 새로 만듦) → `dev` → `main`(Vercel 운영) → APP-933
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-941",
  "uuid": "fb23469f-a6d0-4c2f-958f-82446e0f5484",
  "title": "워크스페이스 외부 에이전트 관리 화면과 막힘 표시 (web)",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-941/워크스페이스-외부-에이전트-관리-화면과-막힘-표시-web",
  "gitBranchName": "feature/app-941-워크스페이스-외부-에이전트-관리-화면과-막힘-표시-web",
  "createdAt": "2026-10-07T07:36:24.106Z",
  "updatedAt": "2026-10-09T05:50:56.080Z",
  "archivedAt": null,
  "completedAt": "2026-10-08T16:46:11.184Z",
  "startedAt": "2026-10-08T15:19:12.438Z",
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
    "Feature"
  ],
  "attachments": [
    {
      "id": "af0c4978-3014-40d0-a763-2b1f14fc585b",
      "title": "[APP-941] 워크스페이스 외부 에이전트 관리 화면과 막힘 표시 설계",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/197"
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
      "startedAt": "2026-10-07T07:36:24.106Z",
      "endedAt": "2026-10-08T15:12:00.007Z"
    },
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-08T15:12:00.007Z",
      "endedAt": "2026-10-08T15:19:12.438Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-08T15:19:12.438Z",
      "endedAt": "2026-10-08T15:22:44.158Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-08T15:22:44.158Z",
      "endedAt": "2026-10-08T15:23:11.185Z"
    },
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-08T15:23:11.185Z",
      "endedAt": "2026-10-08T15:27:42.160Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-08T15:27:42.160Z",
      "endedAt": "2026-10-08T16:46:11.200Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-08T16:46:11.200Z",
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
        "id": "APP-933",
        "title": "운영 OAuth 연결 안내 켜기와 안내 한 갈래로 정리 (web)"
      }
    ],
    "blockedBy": [
      {
        "id": "APP-940",
        "title": "관리자용 외부 에이전트 연결 목록과 관리자 회수 (server)"
      },
      {
        "id": "APP-939",
        "title": "워크스페이스 외부 에이전트 허용 켜기·끄기 (server)"
      }
    ],
    "relatedTo": [
      {
        "id": "APP-1040",
        "title": "외부 에이전트 동의·초대 화면의 옛 머리글과 설정 메뉴 이름 정리 (web)"
      }
    ],
    "duplicateOf": null
  }
}
```
