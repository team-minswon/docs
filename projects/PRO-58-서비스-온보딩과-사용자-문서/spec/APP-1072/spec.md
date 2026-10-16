# APP-1072 — 화자 지정·결과 수정·외부 실행 승인·할 일 완료 같은 핵심 행동이 분석 이벤트에 없다

갱신: 2026-10-16

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1072/화자-지정결과-수정외부-실행-승인할-일-완료-같은-핵심-행동이-분석-이벤트에-없다)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Done`, 우선순위 `Medium`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

```markdown
## 현상

web은 API 변경 요청 53개 가운데 12개만 분석 이벤트로 바꿉니다. 제품 지표(`product/definition/metrics.md`)를 재는 데 필요한 사람의 행동 가운데 아래는 이벤트가 없습니다.

* 화자 지정
* 정리 결과 수정
* 챗봇 외부 실행 승인 · 거절
* 할 일 완료
* 다시 분석
* 연결 끊기

## 하는 일

`lib/analytics/track.ts`의 mutation → 이벤트 표에 일곱 이벤트를 더합니다. 후보는 docs `projects/PRO-58-…/docs/analytics-and-search.md` 3절에 있습니다(<issue id="912f89e5-82a6-4370-8718-c3a2c2b3f7a0" href="https://linear.app/minswon/issue/APP-1070/분석-이벤트utm검색용-공개-페이지가-팀-문서에-정리돼-있지-않다">APP-1070</issue>).

| 이벤트 | 요청 | 속성 |
| -- | -- | -- |
| `speaker_assigned` | `assignNoteSpeaker` · `assignSegmentSpeaker` — 누군가를 연결할 때만 | — |
| `review_item_edited` | `createMeetingReviewItem` · `updateMeetingReviewItem` | `action` (created · updated) |
| `tool_call_resolved` | `resolveToolApproval` | `decision` (APPROVED · REJECTED) |
| `task_completed` | `updateProjectTask` 중 상태를 COMPLETED로 저장할 때 | `workspace_id` |
| `analysis_requested` | `requestAnalysis` | — |
| `agent_disconnected` | `revokeAgentDelegation` | — |
| `integration_disconnected` | `disconnectWorkspaceIntegration` | `workspace_id`, `provider` |

속성은 지금 처리방침이 적은 범위(회원 · 워크스페이스 식별자, 사용한 기능)를 넘지 않게 enum만 씁니다. note_id · chat_id 같은 새 식별자는 보내지 않습니다.

## 하지 않는 것

* 서버 이벤트(<issue id="8e542d6c-d53c-4ece-878b-1913182bc099" href="https://linear.app/minswon/issue/APP-1071/서버만-아는-사건분석-완료화자-분리녹음-끊김가입이-posthog에-없다">APP-1071</issue>)
* 화자 일괄 지정(`assignNoteSpeakers`). web이 아직 부르지 않습니다

## 완료 기준

* 일곱 이벤트가 표대로 나가는 것을 단위 테스트가 지킨다.
* 운영 PostHog Activity에서 하나 이상 확인한다.
```

## 댓글 원문

### 댓글 4d4ac3ee-099c-4dff-ac8d-12182c498890

```json
{
  "id": "4d4ac3ee-099c-4dff-ac8d-12182c498890",
  "attachments": [],
  "createdAt": "2026-10-12T06:03:11.380Z",
  "updatedAt": "2026-10-12T06:03:11.326Z",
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
머지: [4e83bb3](https://github.com/team-minswon/heymoa-web/commit/4e83bb3)(dev·main)

**된 것**
- `lib/analytics/track.ts`의 `MUTATION_EVENTS`가 operationId마다 요청 내용을 보고 이벤트와 속성을 고를 수 있게 했습니다.
- 일곱 이벤트를 더했습니다.
  - `speaker_assigned`: 누군가에게 이을 때만 셉니다
  - `review_item_edited`: `action`
  - `tool_call_resolved`: `decision`
  - `task_completed`: COMPLETED로 저장할 때만 셉니다
  - `analysis_requested`
  - `agent_disconnected`
  - `integration_disconnected`: `provider`
- 이제 web 이벤트는 28개이고, API 변경 요청 53개 가운데 21개를 이벤트로 바꿉니다.
- 거르는 조건(화자 연결 지움, 완료가 아닌 할 일 수정)과 속성을 단위 테스트가 지킵니다. 게이트 5종을 통과했고 codex 리뷰에서 지적이 없었습니다.
- docs#209 이벤트 표에도 반영했습니다.

**안 된 것**
- 운영 PostHog Activity에서 새 이벤트가 들어오는지는 아직 보지 않았습니다. 누군가 운영에서 해당 행동을 해야 처음 나타납니다.
- `task_completed`는 이미 완료된 할 일의 내용만 고쳐도 다시 셉니다. 바뀌기 전 상태가 요청 변수에 없어서입니다(코드에 `ponytail` 주석).
- 화자 연결을 지우는 것과 「참석자 중에 없다」로 확정하는 것은 요청 모양이 같아 둘 다 세지 않습니다.

**설계와 달라진 것**
- 없습니다.
```

### 댓글 1dcae4d4-aa3b-4126-9a10-8dc3de133f61

```json
{
  "id": "1dcae4d4-aa3b-4126-9a10-8dc3de133f61",
  "attachments": [],
  "createdAt": "2026-10-12T05:59:28.058Z",
  "updatedAt": "2026-10-12T05:59:27.985Z",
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
착수합니다. 브랜치는 `feature/app-1072-more-events`이고 dev에서 땄습니다.

1. `MUTATION_EVENTS` 표가 operationId마다 이벤트와 속성을 만들 수 있게 넓힙니다. 요청 내용으로 걸러야 하는 것이 둘 있습니다.
   - 화자 연결을 지울 때는 세지 않습니다.
   - 할 일은 완료로 저장할 때만 셉니다.
2. 일곱 이벤트를 넣고 단위 테스트로 지킵니다. 게이트 5종과 codex 리뷰를 거쳐 dev·main에 올립니다.
3. docs#209의 이벤트 표를 같이 고칩니다.
```

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1072",
  "uuid": "6b27d248-534e-47e1-8985-008660b56882",
  "title": "화자 지정·결과 수정·외부 실행 승인·할 일 완료 같은 핵심 행동이 분석 이벤트에 없다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1072/화자-지정결과-수정외부-실행-승인할-일-완료-같은-핵심-행동이-분석-이벤트에-없다",
  "gitBranchName": "feature/app-1072-화자-지정결과-수정외부-실행-승인할-일-완료-같은",
  "createdAt": "2026-10-12T05:59:18.984Z",
  "updatedAt": "2026-10-12T06:15:21.131Z",
  "archivedAt": null,
  "completedAt": "2026-10-12T06:03:12.966Z",
  "startedAt": "2026-10-12T05:59:19.051Z",
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [
    "heymoa-web"
  ],
  "attachments": [],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-12T05:59:18.984Z",
      "endedAt": "2026-10-12T06:03:12.983Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-12T06:03:12.983Z",
      "endedAt": null
    }
  ],
  "createdBy": "한지원",
  "createdById": "9fc83db1-4485-4e07-8473-a56682c5e20e",
  "assignee": "한지원",
  "assigneeId": "9fc83db1-4485-4e07-8473-a56682c5e20e",
  "project": "[PRO-58] 서비스 온보딩과 사용자 문서",
  "projectId": "47278488-4a39-48a7-83e3-f376bd2852fa",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "f09e9835-8f5f-4b1f-8fce-05bfd7f1139c",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1070",
        "title": "분석 이벤트·UTM·검색용 공개 페이지가 팀 문서에 정리돼 있지 않다"
      },
      {
        "id": "APP-1034",
        "title": "제품 분석(PostHog)이 없어 가입에서 첫 요약까지 이탈 지점을 모른다"
      },
      {
        "id": "APP-1071",
        "title": "서버만 아는 사건(분석 완료·화자 분리·녹음 끊김·가입)이 PostHog에 없다"
      },
      {
        "id": "APP-1067",
        "title": "회의 뒤 요약 정리 — 「언제 정해졌나」 띠 삭제 · 주제 전부 표시 · 「더 불러오기」 · 그래프 「그 밖의 항목」"
      }
    ],
    "duplicateOf": null
  }
}
```
