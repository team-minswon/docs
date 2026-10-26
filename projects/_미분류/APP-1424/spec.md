# APP-1424 — 기존 E2E가 바뀐 로그인 화면과 삭제 아이콘을 잘못 선택합니다

갱신: 2026-10-26


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1424](https://linear.app/minswon/issue/APP-1424/기존-e2e가-바뀐-로그인-화면과-삭제-아이콘을-잘못-선택합니다). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
## 배경

기존 dev 98c62e03에서도 채팅 중지 E2E 1개와 세션 확인 E2E 4개가 실패함을 재현했습니다. 채팅 기록의 삭제 아이콘이 대화 행으로 선택되고, 세션 테스트는 현재 랜딩에서 사라진 로그인·로그아웃 버튼을 찾습니다. 추가 OAuth 검사에서는 <issue id="0b2dee76-85c4-4e23-aa5d-cb8d33481ae2" href="https://linear.app/minswon/issue/APP-1418/마케팅-면을-정적으로-굳히고-proxy-를-제품-면에만-걸어-vercel-fluid-active-cpu-줄이기">APP-1418</issue>에서 정적 가이드를 proxy 대상에서 제외했는데도 /help·/en/help가 갱신을 해야 한다고 기대하는 테스트 6개를 확인했습니다.

## 하는 것

- [X] 채팅 중지 테스트가 제목이 있는 대화 행만 선택하도록 수정
- [X] 세션 테스트의 UI 선택을 현재 화면에 맞추고 세션·refresh·logout 횟수와 만료 토스트 검증 유지
- [X] 정적 가이드는 쿠키·갱신 요청을 건드리지 않고 제품 화면은 기존 갱신 계약을 지키는지 검증

## 안 하는 것

* 제품의 채팅·로그인·proxy 처리 변경
* 타임아웃 연장이나 assertion 제거로 실패 숨기기

## 완료 기준

- [X] 채팅·세션 실패가 변경 전 dev에서 재현됨을 기록
- [X] 수정된 채팅·세션·OAuth E2E 통과

관련: <issue id="467faed4-a325-474d-93e2-3f67165fdf14" href="https://linear.app/minswon/issue/APP-1409/처리방침대로-노트-삭제-때-딸린-에이전트-대화를-지우고-대화를-직접-지울-수-있게-한다">APP-1409</issue>, <issue id="0b2dee76-85c4-4e23-aa5d-cb8d33481ae2" href="https://linear.app/minswon/issue/APP-1418/마케팅-면을-정적으로-굳히고-proxy-를-제품-면에만-걸어-vercel-fluid-active-cpu-줄이기">APP-1418</issue>, <issue id="26197156-2bea-4bf7-8859-c1f0609a4952" href="https://linear.app/minswon/issue/APP-1423/인앱-google-로그인-외부-브라우저-전환과-유입-이벤트">APP-1423</issue>
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1424",
  "uuid": "6a5f9390-0d15-432f-bec1-3bfc8f7f9213",
  "title": "기존 E2E가 바뀐 로그인 화면과 삭제 아이콘을 잘못 선택합니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1424/기존-e2e가-바뀐-로그인-화면과-삭제-아이콘을-잘못-선택합니다",
  "gitBranchName": "feature/app-1424-기존-e2e가-바뀐-로그인-화면과-삭제-아이콘을-잘못",
  "createdAt": "2026-10-24T08:46:37.697Z",
  "updatedAt": "2026-10-24T09:09:59.169Z",
  "archivedAt": null,
  "completedAt": "2026-10-24T09:05:43.786Z",
  "startedAt": "2026-10-24T08:46:37.780Z",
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
    "Bug"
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
      "startedAt": "2026-10-24T08:46:37.697Z",
      "endedAt": "2026-10-24T09:05:43.804Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-24T09:05:43.804Z",
      "endedAt": null
    }
  ],
  "createdBy": "minswon",
  "createdById": "2180196e-15f1-4fb9-bad3-a6c546370cbe",
  "assignee": "minswon",
  "assigneeId": "2180196e-15f1-4fb9-bad3-a6c546370cbe",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "41437c18-1da5-4b1c-8206-958bf0fc96c5",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1418",
        "title": "마케팅 면을 정적으로 굳히고 proxy 를 제품 면에만 걸어 Vercel Fluid Active CPU 줄이기"
      },
      {
        "id": "APP-1423",
        "title": "인앱 Google 로그인 외부 브라우저 전환과 유입 이벤트"
      },
      {
        "id": "APP-1409",
        "title": "처리방침대로 노트 삭제 때 딸린 에이전트 대화를 지우고, 대화를 직접 지울 수 있게 한다"
      }
    ],
    "duplicateOf": null
  },
  "projectSnapshot": null
}
```


### 댓글



#### c46535d0-c60b-46a6-b19f-0da84b0157c5


```json
{
  "id": "c46535d0-c60b-46a6-b19f-0da84b0157c5",
  "attachments": [],
  "createdAt": "2026-10-24T09:09:59.206Z",
  "updatedAt": "2026-10-24T09:09:59.169Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "2180196e-15f1-4fb9-bad3-a6c546370cbe",
    "name": "minswon"
  },
  "onBehalfOf": null
}
```

```markdown
머지: https://github.com/team-minswon/heymoa-web/commit/6791073b

된 것: 기존 UI·정적 가이드 정책과 어긋난 E2E 선택자·기대값을 정정했습니다. 채팅 중지 사례는 기본 전체 재실행에서 통과했고, 세션 검사 5건 및 OAuth·proxy 24건도 통과했습니다. 제품 코드는 바꾸지 않았습니다.

안 된 것: 없습니다. 관련 운영 기능 검증은 APP-1423에 기록합니다.
```


#### 5d5eaae6-1a88-413f-9ab0-07b6e3918f5c


```json
{
  "id": "5d5eaae6-1a88-413f-9ab0-07b6e3918f5c",
  "attachments": [],
  "createdAt": "2026-10-24T08:50:10.927Z",
  "updatedAt": "2026-10-24T08:50:10.872Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "2180196e-15f1-4fb9-bad3-a6c546370cbe",
    "name": "minswon"
  },
  "onBehalfOf": null
}
```

```markdown
착수·원인 확인: 변경 전 dev 98c62e03에서도 채팅 테스트는 삭제 확인창을 연 뒤 기록 버튼을 찾지 못했고, 세션 테스트 4건은 구형 랜딩 버튼을 찾다가 실패했습니다. 제목 있는 대화 행만 선택하고, 세션 확인은 기존 focus 경로 /oauth/authorize 및 현재 무료 시작 CTA로 검증하도록 바꿉니다. APP-1418의 정적 가이드 proxy 제외와 어긋난 기대값도 제품 변경 없이 정정합니다. 요청 횟수와 쿠키·토스트 검증은 유지합니다.
```
