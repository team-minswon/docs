# APP-1214 — 문의 새 답변 숫자를 브라우저마다 따로 기억해 다른 기기·주소에서 읽은 답변이 다시 1 로 뜹니다

갱신: 2026-10-26


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1214](https://linear.app/minswon/issue/APP-1214/문의-새-답변-숫자를-브라우저마다-따로-기억해-다른-기기주소에서-읽은-답변이-다시-1-로-뜹니다). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
## 현상

`lib/storage/user-flags.ts` 의 `feedbackSeen` 과 `components/workspace/use-feedback-answers.ts` 가 「본 답변 시각」을 localStorage 에 저장해, 운영 사이트·미리보기·데스크톱 앱·다른 브라우저마다 「문의·피드백 1」이 따로 뜹니다.

## 할 일

* server 의 `answerSeen` 으로 미읽음 수 계산, 「내 문의」 탭을 열면 읽음 API 호출 (낙관적 갱신·실패 시 되돌림·토스트 없음)
* 옛 서버(`answerSeen` 없음)면 숫자를 그리지 않음, 읽음 API 404 는 조용히 무시
* 옛 localStorage 값(`heymoa:u:{userId}:feedback-seen`, 전역 `heymoa:feedback-seen`)은 옛 키 정리 경로로 지우기만 함 (요청자 결정 — 옮기지 않음)
* `feedbackSeen` 키와 `heymoa:feedback-seen-change` 이벤트 제거
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1214",
  "uuid": "5b3b8921-8266-4859-b74c-92989b985eba",
  "title": "문의 새 답변 숫자를 브라우저마다 따로 기억해 다른 기기·주소에서 읽은 답변이 다시 1 로 뜹니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1214/문의-새-답변-숫자를-브라우저마다-따로-기억해-다른-기기주소에서-읽은-답변이-다시-1-로-뜹니다",
  "gitBranchName": "feature/app-1214-문의-새-답변-숫자를-브라우저마다-따로-기억해-다른",
  "createdAt": "2026-10-18T09:25:18.818Z",
  "updatedAt": "2026-10-18T10:21:47.721Z",
  "archivedAt": null,
  "completedAt": "2026-10-18T10:21:47.709Z",
  "startedAt": "2026-10-18T09:25:18.883Z",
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
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-18T09:25:18.818Z",
      "endedAt": "2026-10-18T10:21:47.721Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-18T10:21:47.721Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-62] 사용자 문의·피드백",
  "projectId": "1065e30e-d40e-4e52-90a4-216c00611b6c",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "f09e9835-8f5f-4b1f-8fce-05bfd7f1139c",
  "relations": {
    "blocks": [],
    "blockedBy": [
      {
        "id": "APP-1213",
        "title": "문의 답변을 읽었는지 서버가 몰라 기기·주소마다 새 답변 숫자가 다시 뜹니다"
      }
    ],
    "relatedTo": [],
    "duplicateOf": null
  },
  "projectSnapshot": {
    "id": "P-APP-70",
    "uuid": "1065e30e-d40e-4e52-90a4-216c00611b6c",
    "name": "[PRO-62] 사용자 문의·피드백",
    "status": {
      "id": "cc05a1f2-ffbc-4963-ab6d-6ed84107ae61",
      "name": "Completed",
      "type": "completed"
    },
    "completedAt": "2026-10-23T09:49:19.120Z",
    "url": "https://linear.app/minswon/project/pro-62-사용자-문의피드백-3485bfa067b9"
  }
}
```


### 댓글



#### 6368ca0a-ff99-4378-af64-e9d6b710107a


```json
{
  "id": "6368ca0a-ff99-4378-af64-e9d6b710107a",
  "attachments": [],
  "createdAt": "2026-10-18T10:21:42.752Z",
  "updatedAt": "2026-10-18T10:21:42.717Z",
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
머지: heymoa-web dev·main `1815c2c2`

**된 것**
- 새 답변 수를 server 의 `answerSeen` 으로 셉니다(답이 있고 `answerSeen` 이 false 인 항목). 사이드바와 문의 창이 같은 쿼리 캐시를 봅니다 — `useSyncExternalStore`·`heymoa:feedback-seen-change` 이벤트는 걷어 냈습니다.
- 「내 문의」 탭을 열면 `POST /v1/feedbacks/answers/seen`. 낙관적으로 캐시의 `answerSeen` 을 true 로 써서 숫자를 바로 지우고, 실패하면 그 뒤 캐시가 바뀌지 않았을 때만 되돌립니다(`meta.suppressErrorToast`, `invalidateQueries` 없음). 한 번에 하나만 보내고, 실패하면 창을 다시 열 때까지 재시도하지 않습니다. 진행 중이던 목록 조회는 멈췄다가 읽음 처리 뒤 다시 돌립니다.
- 옛 server(`answerSeen` 없음)면 숫자를 그리지 않고 읽음 API 도 부르지 않습니다.
- `feedbackSeen` 키를 지우고, 옛 값 `heymoa:u:{userId}:feedback-seen`·`heymoa:feedback-seen` 은 옛 키 한 번 정리 경로가 지웁니다.
- 숫자가 0 이 되면 마지막 숫자를 남긴 채 150ms 흐려지며 사라집니다(`motion-reduce` 면 즉시).
- 계약: docs 미러에서 문의 부분만 `openapi3.yml` 에 패치(다른 프로젝트의 미반영 변경은 끌어오지 않음) → `pnpm orval`. MSW 목·vitest 갱신. `pnpm test:run && pnpm lint && pnpm typecheck && pnpm build` 통과(lint 경고 1건은 기존 것). codex 3회 — P2 다섯 건 반영.

**안 된 것**
- **server(APP-1213) 배포가 필요합니다.** 배포 전까지 운영에서는 새 답변 숫자가 보이지 않습니다.
- 브라우저·e2e 로 직접 눌러 보지는 않았습니다.

**설계와 달라진 것**
- 옛 localStorage 값을 서버로 옮기는 단계는 요청자 결정으로 만들지 않고 지우기만 했습니다.
```
