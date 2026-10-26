# APP-1435 — 채팅 진행 안내 문구가 답 본문에 쌓임 (ai)

갱신: 2026-10-26


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1435](https://linear.app/minswon/issue/APP-1435/채팅-진행-안내-문구가-답-본문에-쌓임-ai). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
## 현상

「회의록에서 찾아볼게요」 같은 진행 안내 문구가 본문 `token`으로 흘러 답 본문에 문단으로 쌓이고, 저장되는 답(`message_end.content`)에도 섞입니다. <issue id="61d1e1c5-763c-4749-91d1-c7d87f8cee42" href="https://linear.app/minswon/issue/APP-1057/채팅-진행-문장이-이벤트로-가고-승인-카드에-수정-내용이-안-보임-ai">APP-1057</issue>이 진행 문구를 본문 `token`으로 바꾼 결과입니다.

## 바꾸는 것 (제품 결정, 2026-10-24)

* 진행 안내 문구(오케스트레이터·쓰기 agent·탐색 agent)를 문장 단위로, 순서대로 `thinking_delta`로 보냅니다. 웹은 마지막 문장을 「지금 하는 일」 한 줄로 보여 줍니다.
* 저장되는 답(`TURN_CONTENT` → `message_end.content`)에서 진행 문구를 뺍니다.
* <issue id="61d1e1c5-763c-4749-91d1-c7d87f8cee42" href="https://linear.app/minswon/issue/APP-1057/채팅-진행-문장이-이벤트로-가고-승인-카드에-수정-내용이-안-보임-ai">APP-1057</issue>의 「진행 문구를 본문 token으로」만 되돌립니다. 승인 카드·단계 줄 변경은 그대로 둡니다.

## 범위 밖

* 옛 대화 데이터 이관 없음
* server·계약 변경 없음(`thinking_delta`와 THINKING 행 저장이 이미 있음)

## 기준

* 진행 문구가 `thinking_delta`로만 나가고 `token`·저장 답에 없습니다(하위 agent 포함)
* 본문 없는 턴(도구만, 승인 카드만)도 깨지지 않습니다
* 문장 순서가 유지됩니다
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1435",
  "uuid": "5801f727-e91d-4a13-8537-bf1ba63145ac",
  "title": "채팅 진행 안내 문구가 답 본문에 쌓임 (ai)",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1435/채팅-진행-안내-문구가-답-본문에-쌓임-ai",
  "gitBranchName": "feature/app-1435-채팅-진행-안내-문구가-답-본문에-쌓임-ai",
  "createdAt": "2026-10-24T15:01:16.375Z",
  "updatedAt": "2026-10-24T15:18:19.175Z",
  "archivedAt": null,
  "completedAt": "2026-10-24T15:18:19.146Z",
  "startedAt": "2026-10-24T15:01:16.452Z",
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [
    "heymoa-ai",
    "Improvement"
  ],
  "attachments": [
    {
      "id": "5f8fecfb-1efc-43df-bbbb-65563ac09406",
      "title": "[APP-1435] 진행 안내 문장의 진행 줄 전환",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-ai/pull/288"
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
      "startedAt": "2026-10-24T15:01:16.375Z",
      "endedAt": "2026-10-24T15:18:19.167Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-24T15:18:19.167Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "41437c18-1da5-4b1c-8206-958bf0fc96c5",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [],
    "duplicateOf": null
  },
  "projectSnapshot": null
}
```


### 댓글



#### 2aae8452-8a4d-4656-bd86-b622f0362530


```json
{
  "id": "2aae8452-8a4d-4656-bd86-b622f0362530",
  "attachments": [],
  "createdAt": "2026-10-24T15:18:23.513Z",
  "updatedAt": "2026-10-24T15:18:23.485Z",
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
PR: https://github.com/team-minswon/heymoa-ai/pull/288 · dev 9a6f00ab (배포 안 함)

**된 것**
- 계획 문장(하위 agent 포함)이 문장마다 `thinking_delta {text: "문장\n"}` 하나로, 순서대로 나갑니다. 본문 `token`과 `message_end.content`에는 없습니다
- 탐색 답에 문장을 싣던 `NARRATION` 경로를 걷어 탐색 agent 문장도 호출 확정 즉시 흐릅니다
- 검증: ruff·mypy·lint-imports·pytest 5333 passed

**안 된 것**
- pair F2 기대는 되돌렸지만 로컬 pair 환경(`ai-prompts` 컨테이너가 `scripts.activate_prompts`를 못 찾음) 때문에 실행 못 했습니다
- server·계약 변경 없음(확인), 옛 대화 이관 없음
```
