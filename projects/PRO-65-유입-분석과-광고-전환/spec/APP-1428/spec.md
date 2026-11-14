# APP-1428 — 인앱 브라우저 → 외부 브라우저 전환 때 PostHog 익명 ID·세션 이어 붙이기

갱신: 2026-11-14

[PRD](../../linear-prd-2026-11-14.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1428/인앱-브라우저-외부-브라우저-전환-때-posthog-익명-id세션-이어-붙이기)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
## 문제

인스타그램·스레드 등 인앱 브라우저에서 Safari/Chrome으로 넘어가면 PostHog 익명 distinct_id·세션이 새로 생겨 퍼널(browser_handoff_attempted → browser_handoff_arrived → login_completed)이 끊긴다.

## 변경

* 핸드오프 목적지(자동 전환·버튼·링크 복사·직접 복사 칸)는 실행하는 순간 한 함수를 거쳐, PostHog가 켜져 있고 익명일 때만 `ph_did`·`ph_sid`를 붙인다. 식별된 userId는 넘기지 않는다.
* 도착 쪽 `initAnalytics`가 init 전에 두 값을 읽어 UUID 형식만 받아 `bootstrap`으로 넘기고, 주소에서 지운다. 이 브라우저에 이미 PostHog ID가 있으면 bootstrap을 넘기지 않는다(SDK 1.438은 익명 bootstrap이 저장된 ID를 덮어쓴다).
* 로그인 핸드오프의 returnTo에서도 두 파라미터를 지운다.
* 처리방침 문구는 바꾸지 않는다(무작위 익명 ID).
```

### Linear 댓글 원문

조회된 댓글 없음.

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1428",
  "uuid": "4ab7b317-549d-44b0-befb-ad801fad0423",
  "title": "인앱 브라우저 → 외부 브라우저 전환 때 PostHog 익명 ID·세션 이어 붙이기",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1428/인앱-브라우저-외부-브라우저-전환-때-posthog-익명-id세션-이어-붙이기",
  "gitBranchName": "feature/app-1428-인앱-브라우저-외부-브라우저-전환-때",
  "createdAt": "2026-10-24T13:18:38.559Z",
  "updatedAt": "2026-10-24T13:47:11.232Z",
  "archivedAt": null,
  "completedAt": "2026-10-24T13:47:11.207Z",
  "startedAt": null,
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
    "Improvement"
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
      "startedAt": "2026-10-24T13:18:38.559Z",
      "endedAt": "2026-10-24T13:47:11.226Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-24T13:47:11.226Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-65] 유입 분석과 광고 전환",
  "projectId": "0b725aa0-2f1a-43c4-ab0a-0745789a9b9e",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "41437c18-1da5-4b1c-8206-958bf0fc96c5",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [],
    "duplicateOf": null
  }
}
```

### 선정 당시 프로젝트·상위 이슈

```json
{
  "id": "APP-1428",
  "uuid": "4ab7b317-549d-44b0-befb-ad801fad0423",
  "title": "인앱 브라우저 → 외부 브라우저 전환 때 PostHog 익명 ID·세션 이어 붙이기",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "status": "Done",
  "statusType": "completed",
  "project": "[PRO-65] 유입 분석과 광고 전환",
  "projectId": "0b725aa0-2f1a-43c4-ab0a-0745789a9b9e",
  "parentId": null,
  "createdAt": "2026-10-24T13:18:38.559Z",
  "updatedAt": "2026-10-24T13:47:11.232Z",
  "url": "https://linear.app/minswon/issue/APP-1428/인앱-브라우저-외부-브라우저-전환-때-posthog-익명-id세션-이어-붙이기"
}
```
