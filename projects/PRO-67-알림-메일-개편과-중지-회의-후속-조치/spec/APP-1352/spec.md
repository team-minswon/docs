# APP-1352 — 알림 설정 「모두 끄기」를 채널별로 — 인앱 알림 모두 끄기 · 메일 모두 끄기

갱신: 2026-10-26


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1352](https://linear.app/minswon/issue/APP-1352/알림-설정-모두-끄기를-채널별로-인앱-알림-모두-끄기-메일-모두-끄기). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
## 배경

사용자 결정: 「모두 끄기」를 채널별 독립으로. server 쪽 의미 변경은 별도 PR(API 필드 이름 `muteAll`·`muteEmail` 유지 예정), web 은 표시·흐림 규칙만 바꾼다.

## 하는 것

- [ ] 「알림 모두 끄기」 → 「인앱 알림 모두 끄기」(인앱만 끔), 「메일 모두 끄기」 그대로(메일만)
- [ ] 표 머리 「웹」 → 「인앱」
- [ ] 인앱 모두 끄기는 인앱 열 스위치만, 메일 모두 끄기는 메일 열만 흐리게(「꺼짐」)
- [ ] 확인 모달 문구를 채널에 맞게 짧게

## 완료 기준

- [ ] 테스트와 게이트 5종
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1352",
  "uuid": "c0152cd5-ce6c-456b-a851-724a0a4b5c2f",
  "title": "알림 설정 「모두 끄기」를 채널별로 — 인앱 알림 모두 끄기 · 메일 모두 끄기",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1352/알림-설정-모두-끄기를-채널별로-인앱-알림-모두-끄기-메일-모두-끄기",
  "gitBranchName": "feature/app-1352-알림-설정-「모두-끄기」를-채널별로-인앱-알림-모두",
  "createdAt": "2026-10-22T02:47:10.780Z",
  "updatedAt": "2026-10-22T03:31:10.441Z",
  "archivedAt": null,
  "completedAt": "2026-10-22T02:53:58.847Z",
  "startedAt": "2026-10-22T02:47:10.844Z",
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
      "startedAt": "2026-10-22T02:47:10.780Z",
      "endedAt": "2026-10-22T02:53:58.866Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-22T02:53:58.866Z",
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
        "id": "APP-1348",
        "title": "설정 > 알림 탭에서 「검토할 결과 준비」 행 이름이 비고, 「메일 받는 주소」 카드를 걷는다"
      },
      {
        "id": "APP-1349",
        "title": "알림 설정 스위치를 낙관적 업데이트로 — 누르는 즉시 바뀌고 실패하면 되돌린다"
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



#### 43e323ce-010d-419e-85bb-ce5aebfbc828


```json
{
  "id": "43e323ce-010d-419e-85bb-ce5aebfbc828",
  "attachments": [],
  "createdAt": "2026-10-22T03:31:10.918Z",
  "updatedAt": "2026-10-22T03:31:10.441Z",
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
추가 반영(사용자 지적 「종류 웹 메일 의 위치가 좀 애매」) — 로컬 dev `26e7f8e2`, 운영 미반영.

- 인앱·메일 열을 72px 고정 폭으로, 머리글·스위치·「—」를 칸 가운데에. 가린 칸은 스위치 자리(36×20)에 「꺼짐」만
- 「모두 끄기」 카드 스위치도 같은 폭 칸의 가운데라 메일 열과 같은 세로줄

실측(getBoundingClientRect, px)

| 폭 | 열 | 머리글 글자 중심 | 스위치 중심 | 「—」 중심 |
|---|---|---|---|---|
| 1440 | 인앱 | 1033 | 1033 | 1033 |
| 1440 | 메일 | 1105 | 1105 | 1105 |
| 1024 | 인앱 | 825 | 825 | 825 |
| 1024 | 메일 | 897 | 897 | 897 |

「모두 끄기」 스위치 오른쪽 끝 = 메일 열 스위치 오른쪽 끝: 1440 1123 = 1123, 1024 915 = 915.

게이트: vitest 3041 · lint · typecheck · build 통과, e2e 225 통과 · `download.spec.ts:121`·`meeting-review.spec.ts:147` 은 `--workers=1` 단독 통과.
```


#### f51fe0d5-6833-4003-8e3f-f46fce77b639


```json
{
  "id": "f51fe0d5-6833-4003-8e3f-f46fce77b639",
  "attachments": [],
  "createdAt": "2026-10-22T02:53:57.453Z",
  "updatedAt": "2026-10-22T02:53:57.271Z",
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
로컬 dev 병합: `4cd621c0`. 아직 운영에 안 나갔습니다.

**된 것**
- 「인앱 알림 모두 끄기」(서버 `muteAll`)는 인앱 열만, 「메일 모두 끄기」(`muteEmail`)는 메일 열만 「꺼짐」으로 흐리게. 다른 열은 그대로 켜져 있고 누를 수 있음
- 표 머리·없는 채널 툴팁 「웹」 → 「인앱」(「이 알림은 인앱으로 보내지 않습니다」), 확인 모달: 「인앱 알림을 모두 끌까요?」 / 「선택 인앱 알림을 받지 않습니다. 다시 켜면 이전 설정이 그대로 돌아옵니다.」, 메일 모달은 「웹 알림은 그대로입니다」 문장을 뺌
- 알림 모달의 안내도 「인앱 알림이 꺼져 있습니다」. 목 effective 계산 채널별
- 게이트: vitest 3021 · lint · typecheck · build 통과, e2e 223 통과 · `meeting-review.spec.ts:147` 4건 `--workers=1` 단독 통과

**안 된 것**
- server 의미 변경(muteAll 이 인앱만 끄는 것)은 별도 PR 이 배포돼야 실제 발송과 맞습니다. 그전까지 운영 서버는 「인앱 알림 모두 끄기」에 메일도 끕니다
- 사건 `notification_setting_changed` 의 `scope: "all"` 값은 그대로 두었습니다(이름만 인앱 의미). docs userflow·I10 문구 정리는 server PR 쪽에서 함께 하는 것으로 보고 손대지 않았습니다

**설계와 달라진 것**
- 없습니다
```
