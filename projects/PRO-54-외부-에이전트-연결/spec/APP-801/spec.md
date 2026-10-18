# APP-801 — 워크스페이스 위임과 개인 토큰을 만들고 회수한다 (server)

갱신: 2026-10-18

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-801/워크스페이스-위임과-개인-토큰을-만들고-회수한다-server)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 배경

외부 에이전트가 붙으려면 「누가 어느 워크스페이스를 맡겼나」와 「그걸 무엇으로 증명하나」가 있어야 한다. 지금 server 에는 둘 다 없다. PRD 의 「정한 것」대로 위임은 워크스페이스 단위이고, 오래 쓰지 않으면 만료되며, 요청 종류는 고르지 않는다. 2단계 OAuth 가 이 모델을 다시 만들지 않도록 **위임과 연결 자격을 따로 둔다**(PRD 「연결 방식」).

## 하는 것

- [ ] 위임을 저장한다 — 위임한 사람, 워크스페이스, 만든 시각, 마지막 사용 시각, 회수 시각과 사유
- [ ] 연결 자격을 위임과 따로 저장한다 — 종류(이번엔 개인 토큰), 토큰 해시, 표시용 앞자리. 원문은 저장하지 않는다
- [ ] 위임 만들기 API — 위임한 사람이 그 워크스페이스의 현재 멤버인지 확인하고, 토큰 원문을 응답에서 **한 번만** 돌려준다
- [ ] 내 위임 목록 API — 본인 것만. 토큰 원문은 다시 나가지 않는다
- [ ] 회수 API — 본인 것만. 남의 위임은 없는 것과 같은 404
- [ ] 멤버십이 끝나면 그 워크스페이스의 위임을 회수한다 — `WorkspaceMembershipEndedEvent`(<issue id="8ad5fbea-d0eb-4a4b-a2c9-b4a472fe5f97" href="https://linear.app/minswon/issue/APP-782/워크스페이스에서-나가거나-추방된-사람의-연동-토큰을-워크스페이스가-계속-쓰는-문제">APP-782</issue>)를 구독한다
- [ ] 마지막 사용 뒤 만료 기간이 지난 위임을 「만료」로 판정한다. 기간 값과 마지막 사용 시각을 몇 초 단위로 갱신할지(요청마다 쓰지 않게)를 여기서 정한다
- [ ] 토큰 원문과 해시를 로그에 남기지 않는다(rule `logging`)
- [ ] `./gradlew clean openapi3` 로 계약을 만들어 docs 미러와 web 사본을 옮긴다

## 완료 기준

- [ ] 저장소 어디에도 토큰 원문이 없다 — 저장 직후 행을 읽어 확인하는 시험
- [ ] 회수·멤버십 종료·만료 셋 각각 뒤에 그 토큰으로 위임을 찾으면 거절된다
- [ ] 남의 위임을 조회·회수하면 404 이고 존재를 드러내지 않는다
- [ ] 위임 만들기와 멤버 내보내기가 동시에 일어나도 내보낸 사람의 살아 있는 위임이 남지 않는다

---

* 선행: 없음
* PRD: docs `projects/PRO-54-외부-에이전트-연결/prd.md`
* 이슈 지도: docs `projects/PRO-54-외부-에이전트-연결/docs/issue-map.md`

Source: PRO-54-I01 · docs `projects/PRO-54-외부-에이전트-연결/docs/issues/PRO-54-I01-delegation-and-personal-token.md` @ `7745dc1`
```

### Linear 댓글 원문

#### 댓글 bb56e1d0-19f1-4c64-a89c-89e1b49e7273

```json
{
  "id": "bb56e1d0-19f1-4c64-a89c-89e1b49e7273",
  "attachments": [],
  "createdAt": "2026-10-01T07:04:08.651Z",
  "updatedAt": "2026-10-01T07:04:08.598Z",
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
PR: https://github.com/team-minswon/heymoa-server/pull/319 (dev `6633d7fe`) · 계약 미러: https://github.com/team-minswon/docs/pull/138 (`25fb942`)

**된 것**
- 위임(`agent_delegations`)과 연결 자격(`agent_credentials`)을 다른 표로 둡니다. 토큰은 `hm_` + 32바이트 난수이고 저장은 SHA-256 digest 와 앞자리 10글자뿐입니다 — 두 표의 모든 열에 원문이 없는지 시험으로 확인했습니다
- `POST·GET /v1/agent-delegations`, `DELETE /v1/agent-delegations/{delegationId}`. 원문은 만들기 응답에서 한 번만 나가고, 남의 위임은 404 로 없는 것과 같습니다
- 만료는 마지막 사용 뒤 90일, 사용 기록은 1시간에 한 번. 나가기·내보내기는 `WorkspaceMembershipEndedEvent` 로 같은 트랜잭션에서 회수합니다
- APP-803 이 쓸 `ResolveAgentDelegationHandler` — 토큰 → 살아 있는 위임. 회수·만료·멤버 아님은 같은 null 이고 멤버십을 요청마다 다시 봅니다
- 경합 셋(만들기↔내보내기, 사용↔회수, 본인 회수↔떠나기)을 락으로 막고 `commitBehind` 시험으로 재현했습니다. 락을 빼면 각 시험이 실패하는 것을 확인했습니다
- 검증: 전체 시험 2,418 중 2,417 통과(실패 1건 `DeleteNoteServiceIT` 는 기존 정밀도 문제로 무관), codex 리뷰 3회(P1·P2 처리, 3회차 지적 없음)

**안 된 것**
- web 사본(`openapi3.yml` + `pnpm orval`)은 APP-804 에서 옮깁니다(위 댓글)
- `DeleteNoteServiceIT` 실패(나노초 `Instant` vs DB 마이크로초)는 이 이슈 밖이라 그대로입니다. 같은 이유로 `openapi3` 생성이 막혀 계약은 `test --tests '*DocsTest' openapi3` 로 만들었습니다
- 위임 개수 상한은 두지 않았습니다 — 이슈 범위에 없고, 요청 상한은 APP-803 이 위임 단위로 겁니다

**설계와 달라진 것**
- web 사본을 APP-804 로 넘겼습니다
- 리뷰에서 위임 행을 바꾸는 세 길(사용 판정·본인 회수·떠날 때 회수)을 모두 잠그고 읽게 했습니다. 처음엔 만들기만 워크스페이스 락을 잡았습니다
```

#### 댓글 6bd628a5-5edc-43a4-ae3e-34f8dda1a45d

```json
{
  "id": "6bd628a5-5edc-43a4-ae3e-34f8dda1a45d",
  "attachments": [],
  "createdAt": "2026-10-01T07:02:48.983Z",
  "updatedAt": "2026-10-01T07:02:48.939Z",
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
**설계와 다르게 간 것 — web 사본은 APP-804 에서 옮깁니다**

이슈의 「계약을 만들어 docs 미러와 web 사본을 옮긴다」 중 docs 미러만 이 이슈에서 했습니다(team-minswon/docs#138, 먼저 병합). web 사본(`openapi3.yml` + `pnpm orval`)은 이 API 를 실제로 쓰는 APP-804(연결 화면)에서 함께 옮깁니다. web 은 PR 없이 dev 에 직접 넣고 게이트 다섯을 도는 흐름이라, 생성 코드만 담은 커밋을 따로 넣으면 쓰는 곳 없는 훅만 먼저 들어갑니다.

**리뷰에서 바뀐 것** — codex 가 경합 둘을 잡아 셋 다 위임 행을 잠그고 읽게 했습니다.
- 사용 판정과 회수가 겹치면 사용 기록이 행 전체를 다시 써 회수가 지워졌습니다(토큰 부활)
- 본인 회수와 떠나기가 겹치면 회수 사유가 뒤집혔습니다
둘 다 `commitBehind` 시험으로 재현하고, 락을 빼면 실패하는 것을 확인했습니다. 자세한 건 server PR 에 있습니다.
```

#### 댓글 4951e0fc-d2ec-4773-ac43-2ff66dc79095

```json
{
  "id": "4951e0fc-d2ec-4773-ac43-2ff66dc79095",
  "attachments": [],
  "createdAt": "2026-10-01T06:25:01.748Z",
  "updatedAt": "2026-10-01T06:25:01.686Z",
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
착수합니다. 브랜치 `feature/app-801-워크스페이스-위임과-개인-토큰을-만들고-회수한다` (dev `45455f59`). plan 문서는 따로 쓰지 않습니다 — 새 도메인 하나 안에서 끝나고 순서가 단순합니다.

**이슈가 「여기서 정한다」고 남긴 값**
- 만료: 마지막 사용 뒤 **90일**(사용한 적 없으면 만든 시각부터). 마지막 사용 시각은 요청마다 쓰지 않고 1시간에 한 번만 갱신합니다 — 만료 판정이 최대 1시간 늦을 뿐이라 90일 앞에서 무시할 만합니다
- 연결 이름은 **필수**입니다(예: 「노트북 Claude Code」). 개인 토큰은 어느 에이전트가 쓰는지 server 가 모르므로, 정의의 「연결한 에이전트」 표시와 회수할 연결 구분을 이 이름으로 합니다

**순서**
1. 위임·연결 자격 두 테이블과 엔티티(토큰은 초대 토큰과 같은 방식 — 32바이트 난수, SHA-256 digest 만 저장, 표시용 앞자리)
2. 만들기·목록·회수 API — 만들기는 APP-782 처럼 워크스페이스 락을 잡고 멤버를 확인해 멤버 내보내기와 경합하지 않게 합니다
3. `WorkspaceMembershipEndedEvent` 구독으로 회수
4. APP-803 이 쓸 「토큰 → 살아 있는 위임」 판정(회수·만료·멤버 아님 거절)과 마지막 사용 갱신
5. 계약 생성 → docs 미러 → web 사본

API 는 사용자 소유 자원이라 `/v1/agent-delegations` 아래에 둡니다(만들기는 본문에 워크스페이스). 연결 화면(APP-804)이 계정 설정에서 내 연결을 워크스페이스와 상관없이 한 번에 보여야 해서입니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-801",
  "uuid": "9047ecc1-12f3-4b77-8163-0a6d56c77594",
  "title": "워크스페이스 위임과 개인 토큰을 만들고 회수한다 (server)",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-801/워크스페이스-위임과-개인-토큰을-만들고-회수한다-server",
  "gitBranchName": "feature/app-801-워크스페이스-위임과-개인-토큰을-만들고-회수한다",
  "createdAt": "2026-10-01T06:16:52.216Z",
  "updatedAt": "2026-10-01T19:27:17.140Z",
  "archivedAt": null,
  "completedAt": "2026-10-01T07:03:36.265Z",
  "startedAt": "2026-10-01T06:21:01.876Z",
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
      "id": "eafa8974-b0c8-4fa2-97ab-2691c4395d78",
      "title": "[APP-801] 워크스페이스 위임과 개인 토큰을 만들고 회수한다",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/319"
    },
    {
      "id": "238d35f6-aca0-4f0e-836a-51572098d596",
      "title": "[APP-801] 외부 에이전트 위임 계약 미러",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/138"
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
      "startedAt": "2026-10-01T06:16:52.216Z",
      "endedAt": "2026-10-01T06:21:01.890Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-01T06:21:01.890Z",
      "endedAt": "2026-10-01T07:03:36.290Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-01T07:03:36.290Z",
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
        "id": "APP-804",
        "title": "설정에서 외부 에이전트 연결을 만들고, 사용 내역을 보고, 회수한다 (web)"
      },
      {
        "id": "APP-803",
        "title": "MCP 엔드포인트를 열고 개인 토큰으로 위임을 찾아 요청마다 권한을 다시 판정한다 (server)"
      }
    ],
    "blockedBy": [],
    "relatedTo": [],
    "duplicateOf": null
  }
}
```
