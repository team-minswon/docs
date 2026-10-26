# APP-1347 — 노트 목록의 「전체 / 중지됨」 필터 칩을 걷는다

갱신: 2026-10-26


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1347](https://linear.app/minswon/issue/APP-1347/노트-목록의-전체-중지됨-필터-칩을-걷는다). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
## 배경

<issue id="9514db4d-b375-431a-b118-173c5243f2a9" href="https://linear.app/minswon/issue/APP-1313/노트-목록-중지됨-필터와-중지-기간-안내">APP-1313</issue> 이 노트 목록 머리에 「전체 / 중지됨」 칩을 더했다. 2026-10-22 사용자 결정으로 목록 필터는 두지 않는다(「굳이 필터를 안해도 될 것 같아」). 중지된 회의는 행의 「N일째 중지됨」 표시와 노트 상단 「N일째 중지 상태입니다」 띠로 충분히 드러난다.

## 하는 것

- [ ] 노트 목록 위 「전체 / 중지됨」 칩과 「중지된 회의가 없습니다.」 빈 상태를 걷는다
- [ ] 목록 요청에 `meetingStatus` 쿼리를 싣던 코드(`useNoteListPages`의 옵션·쿼리 키, 새 회의 낙관 갱신의 필터 목록 건너뛰기)와 필터 상태·테스트를 정리한다
- [ ] 행의 「N일째 중지됨」, 노트 상단 띠는 그대로 둔다
- [ ] docs PRO-67 의 I28·userflow 에서 필터 UI 문장을 「목록 필터 없음(2026-10-22 사용자 결정), 행 표시·노트 띠만」으로 고친다

## 안 하는 것

* server 의 목록 `meetingStatus` 필터(<issue id="39bb6670-f0ac-453c-82bb-19f17fc92ace" href="https://linear.app/minswon/issue/APP-1310/노트-목록-중지됨-필터와-중지-기간-서버">APP-1310</issue>)는 그대로 둔다. 목(MSW) 서버의 같은 필터도 server 를 따라 둔다

## 완료 기준

- [ ] 목록 화면에 필터 칩이 없고, 목록 요청에 `meetingStatus` 가 실리지 않는다(테스트)
- [ ] 행 표시와 노트 띠 테스트가 그대로 통과한다
- [ ] 게이트 5종 통과

---

* 관련: <issue id="9514db4d-b375-431a-b118-173c5243f2a9" href="https://linear.app/minswon/issue/APP-1313/노트-목록-중지됨-필터와-중지-기간-안내">APP-1313</issue>(이 칩을 더한 이슈)
* PRD: docs `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/prd.md`
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1347",
  "uuid": "f451049f-d78a-4d57-bdf7-ce646f1684a6",
  "title": "노트 목록의 「전체 / 중지됨」 필터 칩을 걷는다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1347/노트-목록의-전체-중지됨-필터-칩을-걷는다",
  "gitBranchName": "feature/app-1347-노트-목록의-「전체-중지됨」-필터-칩을-걷는다",
  "createdAt": "2026-10-21T23:50:15.271Z",
  "updatedAt": "2026-10-22T00:02:39.511Z",
  "archivedAt": null,
  "completedAt": "2026-10-22T00:02:39.475Z",
  "startedAt": "2026-10-21T23:50:15.563Z",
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
      "startedAt": "2026-10-21T23:50:15.271Z",
      "endedAt": "2026-10-22T00:02:39.504Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-22T00:02:39.504Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-67] 알림·메일 개편과 중지 회의 후속 조치",
  "projectId": "e674d366-83d9-404f-84d9-c9182df53b11",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "41437c18-1da5-4b1c-8206-958bf0fc96c5",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1310",
        "title": "노트 목록 중지됨 필터와 중지 기간 (서버)"
      },
      {
        "id": "APP-1313",
        "title": "노트 목록 「중지됨」 필터와 중지 기간 안내"
      }
    ],
    "duplicateOf": null
  },
  "projectSnapshot": {
    "id": "P-APP-75",
    "uuid": "e674d366-83d9-404f-84d9-c9182df53b11",
    "name": "[PRO-67] 알림·메일 개편과 중지 회의 후속 조치",
    "status": {
      "id": "ec53fb0d-6101-4681-a6dc-d6b80eb59fba",
      "name": "Backlog",
      "type": "backlog"
    },
    "completedAt": null,
    "url": "https://linear.app/minswon/project/pro-67-알림메일-개편과-중지-회의-후속-조치-1a88112faf34"
  }
}
```


### 댓글



#### 75594d62-c8f0-4a24-8976-a45efd6623a8


```json
{
  "id": "75594d62-c8f0-4a24-8976-a45efd6623a8",
  "attachments": [],
  "createdAt": "2026-10-22T00:02:36.327Z",
  "updatedAt": "2026-10-22T00:02:36.282Z",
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
머지: `pro-67/timeline-hint-events` 의 `8b675654` (로컬, 아직 dev·운영 미반영 — push 는 server 배포 뒤 감독이 합니다)

**된 것**
- 노트 목록 위 「전체 / 중지됨」 칩, 「N개의 중지된 회의」 문구, 「중지된 회의가 없습니다.」 빈 상태를 걷었습니다
- `useNoteListPages` 의 `meetingStatus` 옵션·쿼리 키 칸·`isMeetingStatusFilteredKey`, 새 회의 낙관 갱신의 필터 목록 건너뛰기를 걷었습니다. 목록 요청은 다시 `limit`(+커서)만 싣습니다
- 행 「N일째 중지됨」, 노트 상단 띠, `pausedAt`, server·목 서버의 `meetingStatus` 필터는 그대로입니다
- `workspace-page.test.tsx`: 필터 줄·「중지됨」 버튼이 없고 목록 요청에 `meetingStatus` 가 없다는 검사로 바꿨습니다
- docs: PR #260(squash `d89f4d22`)에서 I28·userflow·PRD·issue-map 을 「목록 필터 없음(2026-10-22 사용자 결정), 행 표시·노트 띠만」으로 고쳤습니다
- 게이트 5종 통과(e2e `meeting-review.spec.ts:147` 이 병렬에서만 흔들리고 `--workers=1` 단독 16건 통과)

**안 된 것**
- 없습니다

**설계와 달라진 것**
- 이 이슈 자체가 APP-1313 설계 변경입니다(APP-1313 ③ 댓글)
```


#### e902fc38-140c-4c22-a205-d8659dcd1965


```json
{
  "id": "e902fc38-140c-4c22-a205-d8659dcd1965",
  "attachments": [],
  "createdAt": "2026-10-21T23:50:25.036Z",
  "updatedAt": "2026-10-21T23:50:24.919Z",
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
착수합니다. 브랜치 `feature/app-1347-remove-paused-filter`(묶음 `pro-67/timeline-hint-events`).

1. APP-1313 커밋(9bc89183)의 필터 부분만 되돌립니다: `workspace-page.tsx` 칩·빈 상태·범위 키, `use-note-list-pages.ts` 의 `meetingStatus` 옵션과 `isMeetingStatusFilteredKey`, `use-create-meeting.ts` 의 건너뛰기
2. `workspace-page.test.tsx` 는 「필터 줄이 없다」 검사로 되돌리고 필터 테스트 둘을 지웁니다
3. 행 표시·띠·`pausedAt`·목 서버 필터는 건드리지 않습니다
4. docs I28·userflow 문장을 docs PR 로 고칩니다
```
