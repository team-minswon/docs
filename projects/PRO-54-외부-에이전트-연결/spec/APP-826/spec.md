# APP-826 — 외부 에이전트 연결 화면에서 에이전트가 언제 무엇을 했는지 볼 수 없다 (web)

갱신: 2026-10-18

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-826/외부-에이전트-연결-화면에서-에이전트가-언제-무엇을-했는지-볼-수-없다-web)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 배경

설정 › 외부 에이전트(<issue id="418d930e-f5ab-4879-966b-6c6470a16866" href="https://linear.app/minswon/issue/APP-804/설정에서-외부-에이전트-연결을-만들고-사용-내역을-보고-회수한다-web">APP-804</issue>)는 연결마다 마지막 사용 시각만 보여 준다. 제품 정의 「표면과 위임」의 **최근 사용 내역** — 그 연결로 에이전트가 언제 어느 도구를 불러 몇 건을 받았는지 — 은 읽을 server API 가 없어 빠졌다.

## 하는 것

- [ ] 연결 행에서 그 연결의 최근 사용 내역을 펼쳐 본다 — 시각 · 도구 이름(사람이 읽는 이름으로) · 결과 건수 · 성공/실패
- [ ] 내역이 없으면 실패처럼 보이지 않는 빈 상태
- [ ] 계약 사본 갱신 → `pnpm orval`, MSW 핸들러는 명시적 응답

## 완료 기준

- [ ] e2e: 연결의 사용 내역을 펼치면 시각·도구 이름·건수가 보이고 질문·답 본문은 어디에도 없다

---

* 선행: <issue id="70c41d86-4d23-47cd-b80f-0b8b2ac565c6" href="https://linear.app/minswon/issue/APP-825/외부-에이전트-연결의-사용-내역도구-이름건수성공-여부을-읽는-api-가-없다-server">APP-825</issue>(사용 내역 조회 API)
* 관련: <issue id="418d930e-f5ab-4879-966b-6c6470a16866" href="https://linear.app/minswon/issue/APP-804/설정에서-외부-에이전트-연결을-만들고-사용-내역을-보고-회수한다-web">APP-804</issue>(연결 화면)
```

### Linear 댓글 원문

#### 댓글 a00e0b12-bde7-4953-a4df-3e8840cdcbe1

```json
{
  "id": "a00e0b12-bde7-4953-a4df-3e8840cdcbe1",
  "attachments": [],
  "createdAt": "2026-10-01T18:51:42.747Z",
  "updatedAt": "2026-10-01T18:51:42.671Z",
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
머지: web `dev` `093e14f` ([커밋](https://github.com/team-minswon/heymoa-web/commit/093e14f))

**된 것**
- 설정 › 외부 에이전트의 연결 행마다 「사용 내역」 펼치기 — 시각 · 도구 이름(사람이 읽는 말, 모르는 이름은 그대로) · 결과 건수 · 「실패」. 한 쪽 20개, 「더 보기」로 직전 응답의 커서 둘을 실어 이어 읽습니다
- 내역이 없으면 경고 없는 빈 상태, 처음 조회 실패는 재시도. **다음 쪽 실패는 읽어 둔 목록을 가리지 않고** 아래 한 줄로 알리며 「더 보기」가 그 쪽을 다시 읽습니다
- 계약 사본(63경로) → `pnpm orval`. MSW 시드: 한 쪽을 넘는 연결 · 몇 줄뿐인 연결 · 빈 연결(커서·건수 nullable 양쪽 표본)
- 검증: 게이트 5종 통과(unit 1963 · e2e 77). e2e 에서 응답 한 줄이 `usageId`·`toolName`·`outcome`·`resultCount`·`occurredAt` 다섯 키뿐인 것(본문 없음)까지 봤습니다. 뮤테이션 — 커서 짝·다음 쪽 실패 분기를 빼면 해당 시험이 빨개집니다
- codex 2회 — 1회 P2(다음 쪽 실패가 목록을 가림) 수정, 2회 지적 없음

**안 된 것**
- 실제 서버로 붙여 보지 않았습니다 — 다음 단계(실제 에이전트로 끝까지 써 보기)에서 봅니다
- web `main` 승격 전입니다(server 운영 배포 뒤)

**설계와 달라진 것**
- 없습니다
```

#### 댓글 f5e92650-177a-46cc-b1b3-995bd67bddfd

```json
{
  "id": "f5e92650-177a-46cc-b1b3-995bd67bddfd",
  "attachments": [],
  "createdAt": "2026-10-01T18:42:15.415Z",
  "updatedAt": "2026-10-01T18:42:15.384Z",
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
착수합니다. APP-825(server `dev` `a36b0b2c`)의 `GET /v1/agent-delegations/{delegationId}/usages` 를 씁니다.

1. 계약 사본(docs 미러에서 `/internal` 제외) → `pnpm orval`
2. 연결 행에 「사용 내역」 펼치기 — 시각 · 도구 이름(사람이 읽는 말, 모르는 이름은 그대로) · 건수 · 실패. 한 쪽 20개, 「더 보기」로 이어 읽기
3. 내역 없음은 경고 없는 빈 상태, 조회 실패는 재시도
4. MSW 시드(한 쪽을 넘는 연결 · 몇 줄뿐인 연결 · 빈 연결)와 시험, e2e 에서 응답에 다섯 필드 외 본문이 없는지까지 봅니다
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-826",
  "uuid": "1aff6312-d3bc-4fa8-bef5-709af679fb94",
  "title": "외부 에이전트 연결 화면에서 에이전트가 언제 무엇을 했는지 볼 수 없다 (web)",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-826/외부-에이전트-연결-화면에서-에이전트가-언제-무엇을-했는지-볼-수-없다-web",
  "gitBranchName": "feature/app-826-외부-에이전트-연결-화면에서-에이전트가-언제-무엇을",
  "createdAt": "2026-10-01T17:20:34.198Z",
  "updatedAt": "2026-10-01T19:27:17.140Z",
  "archivedAt": null,
  "completedAt": "2026-10-01T18:51:36.502Z",
  "startedAt": "2026-10-01T18:36:57.551Z",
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
      "startedAt": "2026-10-01T17:20:34.198Z",
      "endedAt": "2026-10-01T18:36:57.573Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-01T18:36:57.573Z",
      "endedAt": "2026-10-01T18:51:36.523Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-01T18:51:36.523Z",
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
    "blocks": [],
    "blockedBy": [
      {
        "id": "APP-825",
        "title": "외부 에이전트 연결의 사용 내역(도구 이름·건수·성공 여부)을 읽는 API 가 없다 (server)"
      }
    ],
    "relatedTo": [
      {
        "id": "APP-804",
        "title": "설정에서 외부 에이전트 연결을 만들고, 사용 내역을 보고, 회수한다 (web)"
      }
    ],
    "duplicateOf": null
  }
}
```
