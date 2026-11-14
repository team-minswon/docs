# APP-1616 — 결제 운영 명령 다섯 경로의 REST 문서 시험 추가 — 계약에 싣기

갱신: 2026-11-14

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1616/결제-운영-명령-다섯-경로의-rest-문서-시험-추가-계약에-싣기)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

결제 운영 API 다섯(`/v1/billing/operator/**`)은 운영 중이지만 REST 문서 시험(`XxxControllerDocsTest`)이 없어 `./gradlew clean openapi3` 계약에 실리지 않습니다. 2026-11-14 운영자 권한 공통화(<issue id="7c820485-0418-4a45-a565-bced7fc33f71" label="APP-1615" href="https://linear.app/minswon/issue/APP-1615/운영자-권한-공통화-이메일-기준-판정-사용자-목록-조회-문의-목록-조회" />) 뒤 운영자가 이 경로를 쓸 수 있게 됐는데, 경로·본문·응답을 확인할 정본이 서버 코드뿐입니다.

## 하는 것

- [ ] `BillingOperatorController` 다섯 경로의 문서 시험을 저장소의 기존 문서 시험 방식대로 추가합니다: `GET /v1/billing/operator/reviews`, `POST /v1/billing/operator/payments/{paymentId}/refunds`, `POST /v1/billing/operator/attempts/{attemptId}/resolution`, `POST /v1/billing/operator/refunds/{refundId}/resolution`, `POST /v1/billing/operator/reviews/{kind}/{id}/acknowledgement`.
- [ ] 요청 필드(필수·길이·선택값)와 응답 필드, 비운영자 404 를 문서에 적습니다.
- [ ] `./gradlew clean openapi3` 로 계약을 다시 만들고 docs 미러와 web 사본을 맞춥니다(web 은 이 경로를 부르지 않습니다).

## 안 하는 것

* 동작 변경. 경로·본문·응답은 그대로입니다.
* 운영자 화면.

## 완료 기준

- [ ] 계약에 다섯 경로가 있습니다(172 → 177경로, 삭제 0).
- [ ] `./gradlew build` 통과.

---

* 선행: <issue id="7c820485-0418-4a45-a565-bced7fc33f71" label="APP-1615" href="https://linear.app/minswon/issue/APP-1615/운영자-권한-공통화-이메일-기준-판정-사용자-목록-조회-문의-목록-조회" />
* 사용자 2026-11-14 「결제 운영 API 5개를 계약 문서에 올리기 ㄱㄱ」
```

### Linear 댓글 원문

#### 댓글 705f838a-efa2-4aa1-a7f7-090d5c7d1435

```json
{
  "id": "705f838a-efa2-4aa1-a7f7-090d5c7d1435",
  "attachments": [],
  "createdAt": "2026-11-14T08:41:19.086Z",
  "updatedAt": "2026-11-14T08:41:19.043Z",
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
PR: [team-minswon/heymoa-server#571](https://github.com/team-minswon/heymoa-server/pull/571) → dev `4c241753`, docs [#331](https://github.com/team-minswon/docs/pull/331) `d5b577d2`, web `ff816d50`(origin/main)

**된 것**
- `BillingOperatorControllerDocsTest` 26건으로 `/v1/billing/operator/**` 다섯 경로가 계약에 실렸습니다. `clean openapi3` 172 → 177경로, 삭제 0.
- 새로 노출되는 enum 넷을 `ExposedEnumContractTest` 에 고정했습니다.
- docs 미러와 README 수치를 고쳤고(APP-1615 때 「push 전」으로 남은 web 사본 줄도), web 사본은 114경로로 맞췄습니다(검토 목록 목 응답 추가). 전체 빌드·web 게이트·e2e 312·11·27건 통과.

**안 된 것**
- 런타임 코드 변화가 없어 서버 배포는 하지 않았습니다.
- `kind` 경로 변수에 없는 값을 보냈을 때의 400 은 문서화하지 않았습니다.

**설계와 달라진 것**
- 없습니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1616",
  "uuid": "e8dee9f3-5b50-4834-ab4d-86a8d190e16c",
  "title": "결제 운영 명령 다섯 경로의 REST 문서 시험 추가 — 계약에 싣기",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1616/결제-운영-명령-다섯-경로의-rest-문서-시험-추가-계약에-싣기",
  "gitBranchName": "feature/app-1616-결제-운영-명령-다섯-경로의-rest",
  "createdAt": "2026-11-14T08:16:54.499Z",
  "updatedAt": "2026-11-14T08:41:19.043Z",
  "archivedAt": null,
  "completedAt": "2026-11-14T08:36:21.067Z",
  "startedAt": "2026-11-14T08:16:54.587Z",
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
      "id": "33546f5d-a761-4479-95f1-8e2a9e188fc8",
      "title": "[APP-1616] 결제 운영 명령 다섯 경로의 REST 문서 시험 추가 — 계약에 싣기",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/571"
    },
    {
      "id": "87541b13-577e-4880-b819-fd63dda2b3f1",
      "title": "[APP-1616] 결제 운영 명령 다섯 경로를 REST 계약 미러에 반영",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/331"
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
      "startedAt": "2026-11-14T08:16:54.499Z",
      "endedAt": "2026-11-14T08:36:21.082Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-14T08:36:21.082Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "a0895d69-f625-433c-ac35-3d79516c0bb5",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1615",
        "title": "운영자 권한 공통화 — 이메일 기준 판정 · 사용자 목록 조회 · 문의 목록 조회"
      }
    ],
    "duplicateOf": null
  }
}
```

### 선정 당시 프로젝트·상위 이슈

```json
{
  "id": "APP-1616",
  "uuid": "e8dee9f3-5b50-4834-ab4d-86a8d190e16c",
  "title": "결제 운영 명령 다섯 경로의 REST 문서 시험 추가 — 계약에 싣기",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "status": "Done",
  "statusType": "completed",
  "project": null,
  "projectId": null,
  "parentId": null,
  "createdAt": "2026-11-14T08:16:54.499Z",
  "updatedAt": "2026-11-14T08:41:19.043Z",
  "url": "https://linear.app/minswon/issue/APP-1616/결제-운영-명령-다섯-경로의-rest-문서-시험-추가-계약에-싣기"
}
```
