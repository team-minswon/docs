# APP-1365 — 운영 로그에서 클라이언트 IP 빼기

갱신: 2026-10-26


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1365](https://linear.app/minswon/issue/APP-1365/운영-로그에서-클라이언트-ip-빼기). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
## 배경

`MdcRequestFilter` 가 MDC 에 `clientIp`·`userAgent` 를 넣고, OTel 로그 내보내기가 MDC 를 Loki structured metadata 로 보내 운영 Loki 에 모든 요청 줄마다 IP 가 쌓인다.

* PostHog·로그 연결 키는 `userId` 다(`PostHogProductEventSender` distinct_id, web identify, Loki MDC 의 `userId`). IP 는 연결에 필요 없다.
* MDC 의 IP 를 읽는 코드는 `RestAuthenticationEntryPoint` DEBUG 로그 하나뿐이다. 레이트 리밋·로그인 세션 DB 저장은 `clientIpOf(request)` 로 요청에서 직접 읽는다.
* 처리방침은 접속 기록(IP 주소)을 이미 고지한다. 덜 남기는 변경이라 처리방침은 고치지 않는다.

## 할 일

* MDC 에서 `clientIp` 제거, `RestAuthenticationEntryPoint` 의 `ip=` 제거
* `userAgent` 는 유지(데스크톱 앱 버전·브라우저 문제 추적)
* `MdcRequestFilterTest`, `deploy/app/README.md` 메타데이터 목록, `harness/rules/logging.md` 「현황: IP·User-Agent」 절을 정책으로 고쳐 쓰기

## 완료 조건

* 요청 중 MDC 에 `clientIp` 없음, `userAgent`·`userId` 있음
* `./gradlew spotlessCheck build` 통과
* 기존 Loki 의 IP 줄은 보존 기간(약 14일)이 지나면 자연 소멸 — 삭제 요청 안 함
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1365",
  "uuid": "50d517ed-c04d-464b-beb4-a0e1c6ce6923",
  "title": "운영 로그에서 클라이언트 IP 빼기",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1365/운영-로그에서-클라이언트-ip-빼기",
  "gitBranchName": "feature/app-1365-운영-로그에서-클라이언트-ip-빼기",
  "createdAt": "2026-10-22T06:45:18.378Z",
  "updatedAt": "2026-10-22T07:24:29.030Z",
  "archivedAt": null,
  "completedAt": "2026-10-22T07:09:13.583Z",
  "startedAt": "2026-10-22T06:45:18.433Z",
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
      "id": "11415b6c-5c15-4efc-95b5-265c15970cfb",
      "title": "[APP-1365] 운영 로그에서 클라이언트 IP 빼기",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/516"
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
      "startedAt": "2026-10-22T06:45:18.378Z",
      "endedAt": "2026-10-22T07:09:13.602Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-22T07:09:13.602Z",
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
    "relatedTo": [],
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



#### 6955274b-ff5a-4e5d-bd7d-c7000ddbf2c8


```json
{
  "id": "6955274b-ff5a-4e5d-bd7d-c7000ddbf2c8",
  "attachments": [],
  "createdAt": "2026-10-22T07:24:29.086Z",
  "updatedAt": "2026-10-22T07:24:29.030Z",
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
PR: https://github.com/team-minswon/heymoa-server/pull/516

**된 것**
- 운영 배포(task-definition revision 132). 배포 뒤 10분 로그 128줄 중 `clientIp` 붙은 줄 0, ERROR·WARN 0.

**안 된 것**
- 배포 전 Loki 에 쌓인 IP 줄은 지우지 않았습니다. 보존 기간(약 14일)이 지나면 사라집니다.

**설계와 달라진 것**
- 없습니다.
```
