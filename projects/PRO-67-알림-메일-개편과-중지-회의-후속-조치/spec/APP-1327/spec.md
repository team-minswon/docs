# APP-1327 — 메일 로고 글꼴·초대 문구·회의 결과/공유 메일이 새 틀과 어긋난다

갱신: 2026-10-26


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1327](https://linear.app/minswon/issue/APP-1327/메일-로고-글꼴초대-문구회의-결과공유-메일이-새-틀과-어긋난다). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
## 문제

* 로고 「HeyMoa」가 EB Garamond 세리프 지정이라, 웹폰트가 없는 메일 클라이언트(Gmail 등)에서 기기 기본 세리프로 대체돼 의도와 다르게 보인다
* 초대 메일 문구 「…회원님을 이 워크스페이스로 부릅니다. 수락하면 바로 합류합니다.」가 어색하다
* 회의 결과 공유(`note-result.html`)·회의록 공유(`note-share.html`) 메일이 <issue id="2c71d998-c283-4156-a856-d6075ae3dd4b" href="https://linear.app/minswon/issue/APP-1323/시스템-메일-틀-왼쪽-정렬-버튼-아래-문장-자리-푸터-종류-설명과-순서-큰-제목-h1">APP-1323</issue>·1324 의 새 공통 틀(흰 카드·왼쪽 정렬·푸터 규칙)이 아닌 옛 틀을 쓴다

## 할 일

1. 로고를 본문과 같은 고딕 스택(Inter,-apple-system,'Apple SD Gothic Neo','Malgun Gothic','맑은 고딕',sans-serif)·굵게·ink 색으로. Outlook mso 조건 스타일의 Georgia 예외도 맞춘다
2. 초대 문구: 「{초대자}님이 회원님을 {워크스페이스 이름} 워크스페이스에 초대했습니다.」 / 「초대를 수락하면 바로 참여할 수 있습니다.」 — HTML(`th:text` 이스케이프)·평문(한 줄 접기) 둘 다
3. 회의 결과·회의록 공유 메일을 공통 틀로 이전. 제목줄(요청자가 정한 것)·Reply-To(요청자)·「회신하면 {요청자}님에게 전달됩니다」 의미 유지, 본문 이스케이프·줄바꿈 보존, 수신거부 링크 없음(외부 수신자일 수 있음)

## 완료 조건

* 미리보기 6종이 600·360 폭에서 정상
* 시험 갱신, `./gradlew spotlessCheck build` 통과
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1327",
  "uuid": "29c67c8d-bb98-4204-8667-8b31374771a0",
  "title": "메일 로고 글꼴·초대 문구·회의 결과/공유 메일이 새 틀과 어긋난다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1327/메일-로고-글꼴초대-문구회의-결과공유-메일이-새-틀과-어긋난다",
  "gitBranchName": "feature/app-1327-메일-로고-글꼴초대-문구회의-결과공유-메일이-새-틀과",
  "createdAt": "2026-10-21T18:29:53.050Z",
  "updatedAt": "2026-10-21T18:47:45.992Z",
  "archivedAt": null,
  "completedAt": "2026-10-21T18:47:45.950Z",
  "startedAt": "2026-10-21T18:29:53.112Z",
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
  "attachments": [],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-21T18:29:53.050Z",
      "endedAt": "2026-10-21T18:47:45.983Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-21T18:47:45.983Z",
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
        "id": "APP-1326",
        "title": "자동 종료 안내 메일 본문에 템플릿 원문이 그대로 찍힌다"
      },
      {
        "id": "APP-1323",
        "title": "시스템 메일 틀 — 왼쪽 정렬 · 버튼 아래 문장 자리 · 푸터 종류 설명과 순서 · 큰 제목 h1"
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



#### a4f0d6bb-c18a-4e1f-9287-4de019de13d6


```json
{
  "id": "a4f0d6bb-c18a-4e1f-9287-4de019de13d6",
  "attachments": [],
  "createdAt": "2026-10-21T18:47:42.882Z",
  "updatedAt": "2026-10-21T18:47:42.852Z",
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
머지: https://github.com/team-minswon/heymoa-server/commit/2f442b87 (dev, PR #500). 운영 배포 전입니다.

**된 것**
- 로고 고딕(700, ink), 초대 문구 「{초대자}님이 회원님을 {워크스페이스} 워크스페이스에 초대했습니다. / 초대를 수락하면 바로 참여할 수 있습니다.」, 회의 결과·회의록 공유 메일을 공통 틀로 이전(`MailFooter.OnBehalf`, 회의록 공유는 버튼 없음), 수신거부 링크 「이 메일 받지 않기」. 메일 시험 67건 통과

**안 된 것**
- 워크스페이스 이름이 「…워크스페이스」로 끝나면 단어가 두 번 나옵니다(후속 종합 점검에서 처리)
- 실제 메일 앱(Outlook·Gmail·Apple Mail) 확인 전

**설계와 달라진 것**
- 없습니다
```


#### 437da7bb-7f0a-45b2-a2d5-3ab113cc16bc


```json
{
  "id": "437da7bb-7f0a-45b2-a2d5-3ab113cc16bc",
  "attachments": [],
  "createdAt": "2026-10-21T18:43:51.098Z",
  "updatedAt": "2026-10-21T18:43:51.073Z",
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
PR 을 올렸습니다(병합 전): https://github.com/team-minswon/heymoa-server/pull/500

작업 중 추가 결정 반영: 선택 메일 수신거부 링크 문구를 「이 종류의 메일 받지 않기」→「이 메일 받지 않기」로 바꿨습니다(HTML·평문 같은 상수). 회의록 공유 메일은 첨부가 본문이라 버튼이 없어, 공통 틀의 버튼을 생략할 수 있게 했습니다.
```


#### a22c5456-c1b6-4c71-bc7e-86f26149ae75


```json
{
  "id": "a22c5456-c1b6-4c71-bc7e-86f26149ae75",
  "attachments": [],
  "createdAt": "2026-10-21T18:29:58.658Z",
  "updatedAt": "2026-10-21T18:29:58.624Z",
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
착수합니다. APP-1326 과 같은 브랜치(`fix/autoend-mail-body`)에서 이슈별 커밋으로 진행하고 PR 하나로 올립니다. 로고 고딕·굵게, 초대 문구 교체, 회의 결과·회의록 공유 메일을 공통 틀로 이전(사람이 시작한 메일용 푸터, 수신거부 없음)합니다.
```
