# APP-825 — 외부 에이전트 연결의 사용 내역(도구 이름·건수·성공 여부)을 읽는 API 가 없다 (server)

갱신: 2026-10-18

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-825/외부-에이전트-연결의-사용-내역도구-이름건수성공-여부을-읽는-api-가-없다-server)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 배경

제품 정의 「외부 에이전트 연결」의 「표면과 위임」은 연결 화면에 **최근 사용 내역**을 보여 주라고 한다 — 맡긴 에이전트가 내 워크스페이스에서 무엇을 읽었는지 본인이 확인할 수 있어야 한다.

기록은 이미 쌓인다. <issue id="33a64189-c0d9-49cc-8d77-873bb63a0001" href="https://linear.app/minswon/issue/APP-803/mcp-엔드포인트를-열고-개인-토큰으로-위임을-찾아-요청마다-권한을-다시-판정한다-server">APP-803</issue> 이 요청마다 `agent_delegation_usages` 에 도구 이름·결과 건수·소요 ms·성공 여부·시각을 남긴다(본문 없음). 그러나 **그 기록을 읽어 돌려주는 API 가 없어**, <issue id="418d930e-f5ab-4879-966b-6c6470a16866" href="https://linear.app/minswon/issue/APP-804/설정에서-외부-에이전트-연결을-만들고-사용-내역을-보고-회수한다-web">APP-804</issue>(web 연결 화면)는 위임의 마지막 사용 시각(`lastUsedAt`)까지만 보여 준다.

## 하는 것

- [ ] 내 연결 하나의 최근 사용 내역 조회 — 시각·도구 이름·결과 건수·성공 여부. 최근 것부터, 상한과 이어 읽기
- [ ] 본인 위임만 — 남의 위임 ID 는 없는 위임과 같은 응답(ADMIN 도 남의 내역을 못 본다 — 제품 정의)
- [ ] 질문·답·인자·결과 본문은 응답에 없다(표에도 없다)
- [ ] REST 계약 미러(docs)와 web 사본

## 완료 기준

- [ ] 남의 위임 내역을 요청하면 「없음」과 같은 응답이다 — 시험으로 확인한다
- [ ] 응답 어디에도 도구 인자·결과 본문이 없다

---

* 선행: <issue id="33a64189-c0d9-49cc-8d77-873bb63a0001" href="https://linear.app/minswon/issue/APP-803/mcp-엔드포인트를-열고-개인-토큰으로-위임을-찾아-요청마다-권한을-다시-판정한다-server">APP-803</issue>(사용 내역 표). 화면은 web 짝 이슈
* PRD: docs `projects/PRO-54-외부-에이전트-연결/prd.md`
```

### Linear 댓글 원문

#### 댓글 fa3882c4-ad69-4d29-8379-819477bc8f7f

```json
{
  "id": "fa3882c4-ad69-4d29-8379-819477bc8f7f",
  "attachments": [],
  "createdAt": "2026-10-01T18:51:44.116Z",
  "updatedAt": "2026-10-01T18:51:44.085Z",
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
계약 미러가 한 커밋 늦게 병합됐습니다. docs#143 이 PR 봇 리뷰 수정(커서 파라미터의 `date-time` 형식·TSID 패턴, server `0bf2fdbc`) push 전 커밋으로 병합돼 docs `main` 에 그 부분이 빠졌습니다. 같은 커밋을 team-minswon/docs#144 로 옮겼습니다. web 사본(APP-826)은 이미 고친 내용으로 만들었습니다.
```

#### 댓글 81badc64-7d4a-4b68-824e-506250f5be21

```json
{
  "id": "81badc64-7d4a-4b68-824e-506250f5be21",
  "attachments": [],
  "createdAt": "2026-10-01T18:34:07.897Z",
  "updatedAt": "2026-10-01T18:34:07.860Z",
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
## 완료

server `dev` `a36b0b2c` (heymoa-server#327) · 계약 미러 docs `main` `6dbe7c6` (docs#143)

**한 것**
- `GET /v1/agent-delegations/{delegationId}/usages` — 내 연결로 에이전트가 부른 도구 호출을 최근 것부터 한 쪽 20개. 한 줄은 `usageId`·`toolName`·`outcome`(SUCCEEDED/FAILED)·`resultCount`·`occurredAt`
- 맡긴 사람 본인만. 같은 워크스페이스 ADMIN 이 남의 연결을 요청해도 없는 연결과 같은 404 `AGENT_DELEGATION_NOT_FOUND` — 시험으로 확인
- 응답 어디에도 도구 인자·결과 본문이 없다(표에도 없다)
- 커서 `(afterOccurredAt, afterUsageId)` · `hasMore` · `nextOccurredAt` · `nextUsageId` — 알림 목록과 같은 모양. 같은 시각 호출이 쪽 경계에 걸려도 빠짐·겹침 없음을 시험으로 확인
- 회수·만료된 연결의 내역도 보인다

**설계에서 정한 것**
- 연결 확인·도구 목록처럼 도구 이름이 없는 요청은 내역에서 뺐다(요청 상한은 여전히 센다)
- 소요 ms 는 내보내지 않는다 — 표에는 남아 있다

**남은 것**
- web 사본·`pnpm orval`·화면은 APP-826
- 실제 서버로 부르는 확인은 아직 — APP-826 뒤 실제 에이전트로 끝까지 써 볼 때 함께
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-825",
  "uuid": "70c41d86-4d23-47cd-b80f-0b8b2ac565c6",
  "title": "외부 에이전트 연결의 사용 내역(도구 이름·건수·성공 여부)을 읽는 API 가 없다 (server)",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-825/외부-에이전트-연결의-사용-내역도구-이름건수성공-여부을-읽는-api-가-없다-server",
  "gitBranchName": "feature/app-825-외부-에이전트-연결의-사용-내역도구-이름건수성공",
  "createdAt": "2026-10-01T17:20:20.016Z",
  "updatedAt": "2026-10-05T02:26:41.869Z",
  "archivedAt": null,
  "completedAt": "2026-10-01T18:33:37.520Z",
  "startedAt": "2026-10-01T17:59:36.657Z",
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
      "id": "d82ffa42-e579-46da-9532-bd3b48313c8e",
      "title": "[APP-825] 사용 내역 커서 파라미터의 형식을 미러에 반영한다",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/144"
    },
    {
      "id": "f42aded6-2285-4b3a-9e27-31a0eb321a4e",
      "title": "[APP-825] 외부 에이전트 연결의 도구 호출 내역을 맡긴 사람에게만 최근 것부터 돌려준다",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/327"
    },
    {
      "id": "538e1426-2ee4-4812-afe5-c3da318ebfda",
      "title": "[APP-825] 외부 에이전트 연결의 도구 호출 내역 조회를 server 계약에 미러한다",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/143"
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
      "startedAt": "2026-10-01T17:20:20.016Z",
      "endedAt": "2026-10-01T17:59:36.677Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-01T17:59:36.677Z",
      "endedAt": "2026-10-01T18:33:37.537Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-01T18:33:37.537Z",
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
        "id": "APP-826",
        "title": "외부 에이전트 연결 화면에서 에이전트가 언제 무엇을 했는지 볼 수 없다 (web)"
      }
    ],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-803",
        "title": "MCP 엔드포인트를 열고 개인 토큰으로 위임을 찾아 요청마다 권한을 다시 판정한다 (server)"
      },
      {
        "id": "APP-804",
        "title": "설정에서 외부 에이전트 연결을 만들고, 사용 내역을 보고, 회수한다 (web)"
      }
    ],
    "duplicateOf": null
  }
}
```
