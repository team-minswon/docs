# APP-1404 — 문의 답변 메일에 답변 내용이 없어 메일만으로는 답을 볼 수 없다

갱신: 2026-10-26


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1404](https://linear.app/minswon/issue/APP-1404/문의-답변-메일에-답변-내용이-없어-메일만으로는-답을-볼-수-없다). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
## 현상

<issue id="0dd08ca7-3c67-4029-8387-06c3cc821028" href="https://linear.app/minswon/issue/APP-1398/운영자가-문의-답변을-등록할-api가-없고-답변이-등록돼도-사용자에게-알림메일이-가지-않습니다">APP-1398</issue> 의 문의 답변 메일(`INQUIRY_ANSWERED`)은 문의 종류·시각과 「답변 보기」 버튼만 담는다. 메일로도 답을 읽을 수 있어야 한다.

## 할 일

* 답변 전문을 메일 본문에 넣는다. 줄바꿈 유지(HTML 은 이스케이프 후 줄마다 `<br>`), 텍스트 파트도 같은 내용
* 원래 문의 내용은 넣지 않는다. 「보내 주신 문의(종류, 보낸 날짜)」 한 줄만
* 버튼은 「서비스에서 보기」로 유지, 「이 메일에 답장하지 말고 문의하기로 남겨 달라」 한 줄
* 메일 틀·로고·수신거부 그대로
* 답변 본문은 로그에 남기지 않는다. 아웃박스 봉투에는 지금처럼 문의 id 만 싣고 발송 시점에 DB 에서 읽는다
* 미리보기(`MailPreviewExportTest`)·메일 내용 테스트 갱신(긴 답변·`<`·`&`·빈 줄)

메일 시험 발송은 하지 않는다(첫 실발송은 감독).
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1404",
  "uuid": "cf17adfb-12bb-4417-9535-be78b9b4aff2",
  "title": "문의 답변 메일에 답변 내용이 없어 메일만으로는 답을 볼 수 없다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1404/문의-답변-메일에-답변-내용이-없어-메일만으로는-답을-볼-수-없다",
  "gitBranchName": "feature/app-1404-문의-답변-메일에-답변-내용이-없어-메일만으로는",
  "createdAt": "2026-10-23T02:39:59.309Z",
  "updatedAt": "2026-10-23T04:49:44.030Z",
  "archivedAt": null,
  "completedAt": "2026-10-23T03:18:25.220Z",
  "startedAt": "2026-10-23T02:39:59.420Z",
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
      "id": "7c60ab28-fda7-4c6c-8676-cf2a15458463",
      "title": "[APP-1404·1405] 문의 답변 메일에 답변 전문, 메일 사이트 링크, 회원 탈퇴 운영 알림",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/525"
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
      "startedAt": "2026-10-23T02:39:59.309Z",
      "endedAt": "2026-10-23T03:18:25.243Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-23T03:18:25.243Z",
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
        "id": "APP-1398",
        "title": "운영자가 문의 답변을 등록할 API가 없고, 답변이 등록돼도 사용자에게 알림·메일이 가지 않습니다"
      },
      {
        "id": "APP-1410",
        "title": "문의 답변 메일에 원래 문의를 보이고 글줄 폭을 넓힌다"
      },
      {
        "id": "APP-1405",
        "title": "계정 탈퇴가 일어나도 운영 Slack 에 알림이 오지 않는다"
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



#### 8efe4521-1057-487a-bab2-5c49e67bdccc


```json
{
  "id": "8efe4521-1057-487a-bab2-5c49e67bdccc",
  "attachments": [],
  "createdAt": "2026-10-23T03:46:01.896Z",
  "updatedAt": "2026-10-23T03:46:01.729Z",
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
완료. server PR #525(APP-1405 와 묶음) 병합 → 운영 배포 359510f9(deploy run 39895636309 성공, 배포 뒤 server ERROR 0건). web b8be706b main push, Vercel 배포 완료.

- 메일: 답변 전문을 줄바꿈 그대로(줄마다 이스케이프 후 `<br>`), 텍스트 파트 동일. 원래 문의 내용 대신 「보내 주신 문의(종류, 날짜)」 한 줄, 버튼 「서비스에서 보기」, 답장 대신 문의하기 안내 한 줄. http·https 주소만 링크(끝 문장부호·뒤 한글 제외, 다른 스킴은 글자). 봉투는 문의 id 만, 본문은 발송 시점에 DB 에서 읽고 로그에 안 남음
- 모든 메일: 로고를 heymoa.app 링크로, 푸터 맨 아래 「HeyMoa · heymoa.app」
- web 내 문의: 답변 주소 링크화(같은 규칙), 문의·답변에 `overflow-wrap:anywhere`
- 확인: 약 1,700자 예시로 메일 600px 라이트·다크, web 1440·1024 렌더. 가로 넘침 없음, 「내 문의」 스크롤은 목록 하나뿐. 알림 모달 항목은 제목만이라 손대지 않음. 답변 상한은 기존 3,000자(요청 검증+DB)
- 안 한 것: 메일 시험 발송(첫 실발송은 감독)
```


#### 9262e3c3-86e1-4f47-a5c1-c45d614e759c


```json
{
  "id": "9262e3c3-86e1-4f47-a5c1-c45d614e759c",
  "attachments": [],
  "createdAt": "2026-10-23T02:40:08.413Z",
  "updatedAt": "2026-10-23T02:40:08.392Z",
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
착수. `feature/app-1404-inquiry-answer-body` 에서 진행합니다.
1. 발송 서비스가 이미 봉투(문의 id)만 받고 DB 에서 문의를 다시 읽으므로, 그 자리에서 `answer` 를 메일 메시지에 실어 렌더링합니다(아웃박스 payload 변경 없음).
2. 템플릿은 정보 표 대신 「보내 주신 문의(종류, 날짜)」 한 줄 + 답변 상자(줄마다 `th:text` 후 `<br>`) + 버튼 「서비스에서 보기」 + 버튼 아래 답장 안내 한 문장.
3. 미리보기·메일 내용 테스트(긴 답변·`<`·`&`·빈 줄) 추가.
```
