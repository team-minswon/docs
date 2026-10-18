# APP-804 — 설정에서 외부 에이전트 연결을 만들고, 사용 내역을 보고, 회수한다 (web)

갱신: 2026-10-18

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-804/설정에서-외부-에이전트-연결을-만들고-사용-내역을-보고-회수한다-web)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 배경

제품 정의 「외부 에이전트 연결」의 「표면과 위임」이 정한 연결 화면이 없다. IA 는 설정 다이얼로그 아래 「MCP → 인증 토큰 설정」 자리를 두었다. 지금 설정 다이얼로그에는 워크스페이스(일반·멤버·연동)와 계정(내 계정) 묶음이 있다. 위임은 팀원 본인이 만들고 본인만 보므로 계정 쪽에 둔다.

## 하는 것

- [ ] 설정 다이얼로그에 「외부 에이전트」 항목
- [ ] 새 연결 — 워크스페이스를 고른다. 위임 뒤 생기는 프로젝트도 열린다는 것과, 이 연결은 읽기와 화면 열기만 하고 아무것도 바꾸지 않는다는 것을 알린다(PRD 「정한 것」 1·4)
- [ ] 토큰을 **한 번만** 보여 주고 복사하게 한다. 닫으면 다시 볼 수 없다고 알린다. Claude Code·Codex CLI 에 넣는 명령 예시를 함께 보여 준다
- [ ] 연결 목록 — 워크스페이스, 토큰 앞자리, 만든 시각, 최근 사용, 만료 여부. 최근 사용 내역은 본문 없이(시각·도구 이름)
- [ ] 회수 — 확인 뒤 즉시 목록에서 회수됨으로 바뀐다
- [ ] 계약이 바뀌면 `openapi3.yml` 사본 → `pnpm orval`. MSW 핸들러는 명시적 응답으로 만든다(rule `api-data`)

## 완료 기준

- [ ] e2e: 연결을 만들고 토큰을 복사한 뒤 닫으면 목록에는 앞자리만 보이고 원문은 다시 나오지 않는다
- [ ] e2e: 회수하면 그 연결이 회수됨으로 바뀐다
- [ ] 연결이 하나도 없을 때 빈 상태가 실패처럼 보이지 않는다

---

* 선행: <issue id="9047ecc1-12f3-4b77-8163-0a6d56c77594" href="https://linear.app/minswon/issue/APP-801/워크스페이스-위임과-개인-토큰을-만들고-회수한다-server">APP-801</issue>(위임 API 계약)
* PRD: docs `projects/PRO-54-외부-에이전트-연결/prd.md`
* 이슈 지도: docs `projects/PRO-54-외부-에이전트-연결/docs/issue-map.md`

Source: PRO-54-I06 · docs `projects/PRO-54-외부-에이전트-연결/docs/issues/PRO-54-I06-web-connection-settings.md` @ `7745dc1`
```

### Linear 댓글 원문

#### 댓글 0008e2e2-0959-48e9-a754-98743a8c386c

```json
{
  "id": "0008e2e2-0959-48e9-a754-98743a8c386c",
  "attachments": [],
  "createdAt": "2026-10-01T17:21:03.465Z",
  "updatedAt": "2026-10-01T17:21:03.317Z",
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
머지: https://github.com/team-minswon/heymoa-web/commit/66b1d4f

**된 것**
- 설정 › 계정 › 「외부 에이전트」 — 연결 목록(이름·워크스페이스·토큰 앞자리·연결 시각·최근 사용·만료 예정·상태 연결됨/만료됨/회수됨), 확인 뒤 회수, 연결이 없을 때 실패처럼 보이지 않는 빈 상태
- 새 연결 — 워크스페이스·이름을 고르고, 프로젝트 전체(뒤에 생기는 것 포함)가 열린다는 것과 읽기·화면 열기만 한다는 것, 90일 미사용 만료를 알립니다. 워크스페이스 목록을 못 읽으면 실패·재시도를 보이고 만들지 못하게 합니다
- 토큰은 만든 응답에서 한 번만 보이고 Claude Code 명령과 Codex CLI(터미널·`~/.codex/config.toml`) 안내를 함께 보입니다. 닫으면 버리고 mutation 캐시에도 남기지 않으며, 요청이 도는 동안에는 설정 창이 닫히거나 섹션이 바뀌지 않습니다
- 계약 사본을 docs 미러(`25fb942`)에서 다시 만들고 `pnpm orval` — 위임 API 셋과, 그사이 web 사본이 놓친 채팅 503·초대 429 가 함께 들어왔습니다
- MSW: 목록·만들기·회수(명시적 응답), 시드 셋, 조회 시점 만료·탈퇴 회수, 잘못된 이름 400
- 완료 기준: e2e 둘(만들고 닫으면 앞자리만 남고 원문은 다시 안 나옴 · 회수하면 회수됨) + 빈 상태는 컴포넌트 시험(목 시드에 연결이 있어서). 게이트 5종 통과(vitest 1958 · lint · typecheck · build · e2e 76). codex 리뷰 4회

**안 된 것**
- **도구 이름까지의 사용 내역** — 그 기록을 읽는 server API 가 없어 이번엔 마지막 사용 시각까지입니다. 후속: APP-825(server 조회 API) → APP-826(web 화면)
- 실제 server 에 붙여 만들기·회수를 밟지는 않았습니다(목 환경 e2e). 위임 API 는 server `dev` 에 있습니다
- `main` 승격은 하지 않았습니다

**설계와 달라진 것**
- 이슈의 「최근 사용 내역(시각·도구 이름)」을 최근 사용 시각으로 줄였습니다(위 이유)
- 토큰 요청 중 설정 창 잠금은 이슈에 없던 것인데, 응답 전에 닫히면 토큰을 다시 볼 길이 없어 더했습니다
```

#### 댓글 521bb8a8-b0b8-4232-a561-d7500353517b

```json
{
  "id": "521bb8a8-b0b8-4232-a561-d7500353517b",
  "attachments": [],
  "createdAt": "2026-10-01T16:33:32.285Z",
  "updatedAt": "2026-10-01T16:33:32.217Z",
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
착수합니다. 브랜치 `feature/app-804-설정에서-외부-에이전트-연결을-만들고-사용-내역을` (web dev `c2523aa`). plan 문서는 따로 쓰지 않습니다.

**코드와 대조한 것**
- 위임 API(APP-801)는 server `dev` 에 이미 있습니다 — 목록 `GET /v1/agent-delegations`(이름·워크스페이스·토큰 앞자리·만든 시각·마지막 사용·만료 시각·상태·회수 시각/사유), 만들기 `POST`, 회수 `DELETE /{id}`. web 사본에는 아직 없어 docs 미러(`25fb942`)에서 `/internal` 을 걷어 다시 만들고 `pnpm orval` 을 돌렸습니다. 그사이 web 사본이 놓친 server 계약 둘(채팅 503 `AGENT_CHAT_AI_BUSY`, 초대 429)도 함께 들어옵니다
- **도구 이름까지의 사용 내역을 읽는 API 는 없습니다.** APP-803 이 `agent_delegation_usages` 에 남기기만 합니다. 그래서 이번엔 **최근 사용 시각**(`lastUsedAt`)까지 보여 주고, 도구 이름이 있는 사용 내역은 server API 와 함께 후속으로 나눕니다

**하는 것**: 설정 다이얼로그 계정 묶음에 「외부 에이전트」 → 연결 목록(빈 상태 포함) · 새 연결(워크스페이스·이름, 읽기·화면 열기만 한다는 안내) · 토큰 한 번 보이기와 Claude Code·Codex CLI 명령 예시 · 회수 확인

**순서**: 계약 사본·orval → MSW 핸들러(명시적 응답) → 화면 → vitest·e2e → 게이트 5종 → codex 리뷰 → (확인 받고) dev squash
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-804",
  "uuid": "418d930e-f5ab-4879-966b-6c6470a16866",
  "title": "설정에서 외부 에이전트 연결을 만들고, 사용 내역을 보고, 회수한다 (web)",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-804/설정에서-외부-에이전트-연결을-만들고-사용-내역을-보고-회수한다-web",
  "gitBranchName": "feature/app-804-설정에서-외부-에이전트-연결을-만들고-사용-내역을",
  "createdAt": "2026-10-01T06:17:25.226Z",
  "updatedAt": "2026-10-09T05:50:56.090Z",
  "archivedAt": null,
  "completedAt": "2026-10-01T17:21:01.207Z",
  "startedAt": "2026-10-01T16:31:48.390Z",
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
  "attachments": [],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "1a84957b-42f3-41b0-a825-cb56849ce7b3",
        "name": "Backlog",
        "type": "backlog"
      },
      "startedAt": "2026-10-01T06:17:25.226Z",
      "endedAt": "2026-10-01T16:31:48.421Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-01T16:31:48.421Z",
      "endedAt": "2026-10-01T17:21:01.234Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-01T17:21:01.234Z",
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
    "blocks": [
      {
        "id": "APP-888",
        "title": "외부 에이전트 연결 동의 화면 (web)"
      }
    ],
    "blockedBy": [
      {
        "id": "APP-801",
        "title": "워크스페이스 위임과 개인 토큰을 만들고 회수한다 (server)"
      }
    ],
    "relatedTo": [
      {
        "id": "APP-803",
        "title": "MCP 엔드포인트를 열고 개인 토큰으로 위임을 찾아 요청마다 권한을 다시 판정한다 (server)"
      },
      {
        "id": "APP-1040",
        "title": "외부 에이전트 동의·초대 화면의 옛 머리글과 설정 메뉴 이름 정리 (web)"
      },
      {
        "id": "APP-889",
        "title": "외부 에이전트 연결 화면의 OAuth 연결 목록과 안내 전환 (web)"
      },
      {
        "id": "APP-826",
        "title": "외부 에이전트 연결 화면에서 에이전트가 언제 무엇을 했는지 볼 수 없다 (web)"
      },
      {
        "id": "APP-825",
        "title": "외부 에이전트 연결의 사용 내역(도구 이름·건수·성공 여부)을 읽는 API 가 없다 (server)"
      }
    ],
    "duplicateOf": null
  }
}
```
