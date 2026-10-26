# APP-1410 — 문의 답변 메일에 원래 문의를 보이고 글줄 폭을 넓힌다

갱신: 2026-10-26


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1410](https://linear.app/minswon/issue/APP-1410/문의-답변-메일에-원래-문의를-보이고-글줄-폭을-넓힌다). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
## 배경

<issue id="cf17adfb-12bb-4417-9535-be78b9b4aff2" href="https://linear.app/minswon/issue/APP-1404/문의-답변-메일에-답변-내용이-없어-메일만으로는-답을-볼-수-없다">APP-1404</issue> 로 답변 전문을 실었지만 실제 수신 화면(Gmail 데스크톱)에서 회색 답변 상자가 카드 안 여백을 한 번 더 가져 글줄이 약 30자로 좁고, 빈 줄 둘이 큰 공백이 되고, 끝맺음 문장이 셋 겹친다. 어떤 질문에 대한 답인지도 안 보인다.

## 할 일

* 답변 위에 원래 문의를 인용으로 보인다: 「보내 주신 문의」 + 종류·날짜 + 본문(줄바꿈 유지, web 이 붙이는 `---\n화면: …\n환경: …` 꼬리 제외, 600자 넘으면 앞 600자 + 「… 서비스에서 전체 보기」). 그 아래 「HeyMoa 답변」 + 답변
* 회색 상자의 이중 여백 제거, 카드 안쪽 여백 축소, 공통 틀 폭 확인
* 렌더링에서 연속 빈 줄을 하나로 접기(저장값 그대로)
* 틀의 「더 궁금한 점은 이 메일에 답장하지 말고…」 줄 제거, 푸터 「발신 전용…」만
* 문의·답변 본문은 로그에 남기지 않는다(발송 시점 DB 읽기 유지)
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1410",
  "uuid": "cb8ce8a9-fe3e-462c-be23-10f25d70b2dc",
  "title": "문의 답변 메일에 원래 문의를 보이고 글줄 폭을 넓힌다",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1410/문의-답변-메일에-원래-문의를-보이고-글줄-폭을-넓힌다",
  "gitBranchName": "feature/app-1410-문의-답변-메일에-원래-문의를-보이고-글줄-폭을",
  "createdAt": "2026-10-23T04:49:43.706Z",
  "updatedAt": "2026-10-23T05:09:31.835Z",
  "archivedAt": null,
  "completedAt": "2026-10-23T05:09:31.809Z",
  "startedAt": "2026-10-23T04:49:43.817Z",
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
      "id": "642b9729-f18d-4813-96b4-2a2ec0e21d40",
      "title": "[APP-1410] 문의 답변 메일에 원래 문의를 인용하고 글줄 폭을 넓힘",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/529"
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
      "startedAt": "2026-10-23T04:49:43.706Z",
      "endedAt": "2026-10-23T05:09:31.827Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-23T05:09:31.827Z",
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
  "cycleId": "41437c18-1da5-4b1c-8206-958bf0fc96c5",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1404",
        "title": "문의 답변 메일에 답변 내용이 없어 메일만으로는 답을 볼 수 없다"
      }
    ],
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



#### c9fe1161-91b2-4666-91b7-cc273ed737b1


```json
{
  "id": "c9fe1161-91b2-4666-91b7-cc273ed737b1",
  "attachments": [],
  "createdAt": "2026-10-23T05:09:41.853Z",
  "updatedAt": "2026-10-23T05:09:41.830Z",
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
PR #529 dev 병합(5400dccc). 배포 안 함 — 모아서 배포 예정.
- 답변 위 「보내 주신 문의 · 종류 · 날짜」 인용(화면·환경 꼬리 제외, 600자 넘으면 「… 서비스에서 전체 보기」), 아래 「HeyMoa 답변」
- 회색 상자 제거, 문단 간격 고정, 연속 빈 줄 하나로
- 「답장하지 말고…」 줄 제거, 푸터 「발신 전용…」만
- 공통 틀 480 → 600px(전 메일 종류), 카드 안쪽 32 → 28px. 답변 글줄 378 → 542px(데스크톱), 375폭 241 → 285px
```
