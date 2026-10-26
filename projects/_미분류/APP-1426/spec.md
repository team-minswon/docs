# APP-1426 — 채팅 답변의 mermaid 도표 렌더링과 크게 보기

갱신: 2026-10-26


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1426](https://linear.app/minswon/issue/APP-1426/채팅-답변의-mermaid-도표-렌더링과-크게-보기). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
## 무엇

에이전트 채팅 답변에 \`\`\`mermaid 코드 블록이 오면 코드 대신 도표로 그리고, 「크게 보기」로 큰 모달에서 볼 수 있게 합니다.

## 할 일

* `components/chat/markdown.tsx`의 `pre`에서 언어가 `mermaid`이면 도표 블록으로 그립니다. 다른 언어는 지금처럼 둡니다
* `mermaid`는 정확한 버전으로 넣고 `import()`로 처음 도표가 나올 때만 불러옵니다(초기 번들 제외)
* 스트리밍 중에는 그리지 않고 코드 블록으로 둡니다(토큰마다 다시 그리지 않음)
* 문법 오류면 코드 블록으로 되돌리고 「도표를 그리지 못했어요」 한 줄을 붙입니다
* `securityLevel: 'strict'`, `startOnLoad: false`, HTML 라벨 끔. 결과 SVG만 넣습니다
* 라이트/다크 테마에 맞춥니다
* 레일 안: 폭에 맞춰 축소(가로 스크롤 없음), 최대 높이 약 320px에서 자르고 아래 페이드. 머리에 「mermaid」 라벨, 코드 보기 토글, 복사, 크게 보기
* 크게 보기 모달: 약 90vw×85vh, 처음엔 화면 맞춤, +/−/맞춤 줌. 확대했을 때만 모달 안에서 스크롤

## 완료 기준

* 도표 블록이 동적 로딩 뒤 SVG가 되고, 스트리밍 중에는 코드로 남고, 실패 시 폴백되는 테스트
* `pnpm lint`·`pnpm typecheck`·`pnpm test:run`·`pnpm build` 통과, 초기 번들에 mermaid가 없는 것을 build 결과로 확인
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1426",
  "uuid": "4a84396f-78e0-41a4-98b4-10b68ce5a5a7",
  "title": "채팅 답변의 mermaid 도표 렌더링과 크게 보기",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1426/채팅-답변의-mermaid-도표-렌더링과-크게-보기",
  "gitBranchName": "feature/app-1426-채팅-답변의-mermaid-도표-렌더링과-크게-보기",
  "createdAt": "2026-10-24T12:57:50.998Z",
  "updatedAt": "2026-10-24T14:08:07.693Z",
  "archivedAt": null,
  "completedAt": "2026-10-24T13:47:07.068Z",
  "startedAt": "2026-10-24T12:57:51.077Z",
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
  "attachments": [
    {
      "id": "11625a3f-dc81-4955-ba8c-8fbb1803fde3",
      "title": "[APP-1430] 채팅 제목·회의 길이·화자 띠·채팅 도표·인앱 전환 통계 기록 (APP-1426~1433)",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/296"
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
      "startedAt": "2026-10-24T12:57:50.998Z",
      "endedAt": "2026-10-24T13:47:07.086Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-24T13:47:07.086Z",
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



#### cdbccac6-bfc9-4e1a-a980-c19be113da59


```json
{
  "id": "cdbccac6-bfc9-4e1a-a980-c19be113da59",
  "attachments": [],
  "createdAt": "2026-10-24T13:04:23.678Z",
  "updatedAt": "2026-10-24T13:04:23.636Z",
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
로컬 `dev`에 squash 커밋 `2638b19b`로 반영했습니다(push 전).

- 의존성: `mermaid` 11.17.2 (2026-08-25 릴리스). `import()`로만 불러옵니다. build의 `route-bundle-stats.json`을 확인해 보니 mermaid 본체 청크는 어느 경로의 first-load에도 들어 있지 않습니다
- 스트리밍: `Markdown`에 `streaming` prop을 추가했습니다. `AssistantText`가 `streaming || shown !== content`를 넘기고, 그동안에는 코드블록으로 둡니다
- CSP: 지금은 `frame-ancestors`만 있어서 바꾸지 않았습니다
- 레일에서는 비율을 유지한 채 칸에 맞춥니다(최대 높이 320px). 모달은 transform으로 줌과 이동을 합니다
- 검증: `pnpm lint`·`typecheck`·`test:run`(3179건)·`build` 통과. e2e와 브라우저 확인은 아직 하지 않았습니다
```
