# APP-1497 — 외부 에이전트 OAuth 토큰 재발급 실패가 로그에 남지 않음

갱신: 2026-11-11

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1497/외부-에이전트-oauth-토큰-재발급-실패가-로그에-남지-않음)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
ALB 접속 로그를 보면 11-04 에 `POST /oauth2/token` 400 이 43건 있었습니다. 모두 `codex-mcp-client` 이고, 한 클라이언트가 18:12 에 15초 동안 22번 연달아 실패했습니다. 그런데 Loki 에는 한 줄도 없습니다.

`AgentOAuthTokenEndpointHandler.onAuthenticationFailure` 는 「인가 코드 재사용」만 WARN 으로 남기고, refresh_token 의 `invalid_grant` 를 포함한 나머지 실패는 기록하지 않습니다. 그래서 어느 연결이 왜 계속 실패하는지 알 수 없습니다.

**할 일**

* 토큰 엔드포인트 실패를 INFO 한 줄로 남깁니다: `grantType=`·`reason=`(OAuth 오류 코드)·`clientId=`. 토큰 값·코드 값은 남기지 않습니다.
* 인가 코드 재사용 WARN 은 그대로 둡니다.

조사 기록: [https://claude.ai/artifact/MX7Bcm5ffixmBZG3yBbyuU](<https://claude.ai/artifact/MX7Bcm5ffixmBZG3yBbyuU>)
```

### Linear 댓글 원문

#### 댓글 8c7ada3d-0670-40eb-ad95-e2e07ec34ee3

```json
{
  "id": "8c7ada3d-0670-40eb-ad95-e2e07ec34ee3",
  "attachments": [],
  "createdAt": "2026-11-04T12:11:50.722Z",
  "updatedAt": "2026-11-04T12:11:50.649Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "710679e1-4518-4a46-b9c3-db2a9006bf78",
    "name": "김민수"
  },
  "onBehalfOf": null
}
```

```markdown
PR: https://github.com/team-minswon/heymoa-server/pull/553 (dev `d8cc28e1`) 병합했습니다. 운영 배포는 아직이고, 다음 server 배포에 함께 나갑니다. 배포 뒤 Loki 에서 `|= "외부 에이전트 OAuth 토큰 발급 거절"` 로 reason 분포를 봅니다.
```

#### 댓글 d4eb5bb8-a0b1-4ea7-b570-ee5e6446c733

```json
{
  "id": "d4eb5bb8-a0b1-4ea7-b570-ee5e6446c733",
  "attachments": [],
  "createdAt": "2026-11-04T11:17:03.431Z",
  "updatedAt": "2026-11-04T11:17:03.391Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "710679e1-4518-4a46-b9c3-db2a9006bf78",
    "name": "김민수"
  },
  "onBehalfOf": null
}
```

```markdown
워크트리 `heymoa-server/.worktrees/app-1497`(브랜치 `feature/app-1497-oauth-token-failure-log`)에 구현했습니다. 파일 둘을 고치는 일이라 plan 없이 진행했습니다. push·PR·배포는 아직 하지 않았습니다.

**된 것**
- 토큰 엔드포인트 거절을 `외부 에이전트 OAuth 토큰 발급 거절: clientId=…, grantType=…, reason=…` INFO 한 줄로 남깁니다.
- `clientId` 는 요청의 `client_id` 가 등록된 클라이언트일 때만 싣습니다. `grantType` 은 아는 값만 싣고 나머지는 `other` 로 남깁니다.
- 인가 코드 재사용 WARN 은 그대로입니다. `invalid_target` 이 두 줄로 남던 것은 핸들러 한 곳으로 모았습니다.
- `spotlessCheck`·`:api:build` 와 agentdelegation 테스트 207개가 통과했습니다. 새 IT 는 메시지와 INFO 레벨을 고정합니다.
- Codex 적대적 리뷰를 2회 받았습니다. 1회차 P2 2건(요청의 client_id 원문이 로그에 실림, 거절 로그 중복)은 반영했습니다. 2회차 P2(빈 client_id 로 조회하면 예외)는 HTTP 로 재현해 보니 401 로 끝나 핸들러까지 오지 않았지만, 빈 값을 거르는 방어를 넣었습니다.

**설계와 달라진 것**
- 처음에는 보안 컨텍스트에서 인증된 클라이언트를 읽으려 했습니다. 하지만 실패 처리 시점에는 컨텍스트가 비어 있어서, 등록 저장소에서 확인하는 방식으로 바꿨습니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1497",
  "uuid": "2bda43ec-e135-4b65-b14e-41435cb7052d",
  "title": "외부 에이전트 OAuth 토큰 재발급 실패가 로그에 남지 않음",
  "priority": {
    "value": 4,
    "name": "Low"
  },
  "url": "https://linear.app/minswon/issue/APP-1497/외부-에이전트-oauth-토큰-재발급-실패가-로그에-남지-않음",
  "gitBranchName": "feature/app-1497-외부-에이전트-oauth-토큰-재발급-실패가",
  "createdAt": "2026-11-04T11:03:04.822Z",
  "updatedAt": "2026-11-04T12:11:38.071Z",
  "archivedAt": null,
  "completedAt": "2026-11-04T12:11:38.041Z",
  "startedAt": "2026-11-04T11:03:05.137Z",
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
    "Improvement"
  ],
  "attachments": [
    {
      "id": "0c06d865-e81e-4344-b31c-2dc60e0da267",
      "title": "[APP-1497] 외부 에이전트 OAuth 토큰 발급 거절 로그 추가",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/553"
    }
  ],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-11-04T11:03:04.822Z",
      "endedAt": "2026-11-04T12:11:38.063Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-04T12:11:38.063Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "29983a57-4c58-47fe-89c7-1dca0fe11742",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [],
    "duplicateOf": null
  }
}
```
