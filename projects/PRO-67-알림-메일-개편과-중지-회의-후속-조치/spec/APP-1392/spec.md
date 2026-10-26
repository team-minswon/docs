# APP-1392 — 제품 소식·혜택 메일(광고성 정보) 수신 동의를 받을 자리가 없다

갱신: 2026-10-26


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1392](https://linear.app/minswon/issue/APP-1392/제품-소식혜택-메일광고성-정보-수신-동의를-받을-자리가-없다). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
## 현상

설정 → 알림에는 서비스 알림(중지된 회의, 검토할 결과 준비)만 있고, 제품 소식·업데이트·혜택 같은 광고성 메일을 받을지 고르는 자리가 없다. 지금은 광고성 메일을 보내지 않지만, 보내려면 사전 동의가 필요하다.

## 법적 요건 (정보통신망법 제50조, 원문 대조 필요)

* 광고성 정보는 **사전 명시적 동의(옵트인)** 를 받아야 한다. 기본값은 꺼짐
* 동의·거부·철회 때 그 사실과 일시를 알려야 한다
* **2년마다 수신 동의 여부를 다시 확인**해야 한다
* 21시\~8시 발송은 별도 동의가 필요하다
* 제목 앞에 `(광고)`, 본문에 수신 거부 방법을 표시한다

## 할 일

* 설정 → 알림에 「제품 소식·혜택 메일 받기(선택)」 토글 추가, 기본 꺼짐. 서비스 알림과 구분되게 별도 묶음
* 동의·철회 일시를 서버에 기록하고, 바꿀 때마다 확인 메일 발송
* 2년 재확인 대상 추출(스케줄러) — 실제 재확인 메일은 광고 메일을 보내기 시작할 때
* 기존 메일의 「이 메일 받지 않기」와 광고성 수신 거부 경로 정리
* 가입 화면에서 받을지는 별도 결정(지금은 설정에서만)
* 처리방침에 수집 항목·목적 추가

## 안 하는 것

* 광고 메일 발송 자체
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1392",
  "uuid": "d0fb8933-45f5-48e9-a3c3-3c2e974ec6f4",
  "title": "제품 소식·혜택 메일(광고성 정보) 수신 동의를 받을 자리가 없다",
  "priority": {
    "value": 4,
    "name": "Low"
  },
  "url": "https://linear.app/minswon/issue/APP-1392/제품-소식혜택-메일광고성-정보-수신-동의를-받을-자리가-없다",
  "gitBranchName": "feature/app-1392-제품-소식혜택-메일광고성-정보-수신-동의를-받을",
  "createdAt": "2026-10-22T12:48:38.108Z",
  "updatedAt": "2026-10-25T15:01:03.464Z",
  "archivedAt": null,
  "completedAt": "2026-10-25T13:57:41.116Z",
  "startedAt": "2026-10-25T13:32:22.307Z",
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
    "heymoa-web",
    "Feature"
  ],
  "attachments": [
    {
      "id": "b555b5b1-3dac-46bb-93cd-b81997b67437",
      "title": "[APP-1392] 광고성 정보 수신 동의 계약 미러",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/299"
    },
    {
      "id": "12e47c78-ec55-47b2-9bba-f0d49d8ee8d0",
      "title": "[APP-1392] 광고성 정보 수신 동의 저장·확인 메일·2년 재확인 대상 집계",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/538"
    }
  ],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "1a84957b-42f3-41b0-a825-cb56849ce7b3",
        "name": "Backlog",
        "type": "backlog"
      },
      "startedAt": "2026-10-22T12:48:38.108Z",
      "endedAt": "2026-10-25T13:32:22.360Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-25T13:32:22.360Z",
      "endedAt": "2026-10-25T13:57:41.136Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-25T13:57:41.136Z",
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



#### 32c7b612-7a8f-4649-9e8f-5ca42fab5fe2


```json
{
  "id": "32c7b612-7a8f-4649-9e8f-5ca42fab5fe2",
  "attachments": [],
  "createdAt": "2026-10-25T15:01:03.509Z",
  "updatedAt": "2026-10-25T15:01:03.464Z",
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
완료했습니다.
- 서버: heymoa-server #538(dev f8f039da) 운영 배포, ECS heymoa-server td:147 롤아웃 완료(2/2).
- web: 364afe02 (main·dev, Vercel 배포 성공). 생성 훅 `useUpdateMarketingConsent`로 바꾸고 손으로 쓴 `lib/api/marketing-consent.ts` 삭제, 처리방침 제2조에 광고성 정보 수신(선택) 한 항목(ko/en).
- docs: 계약 미러 https://github.com/team-minswon/docs/pull/299 (병합)
```


#### c013744b-c0d1-4299-90e7-6cf3c871c5eb


```json
{
  "id": "c013744b-c0d1-4299-90e7-6cf3c871c5eb",
  "attachments": [],
  "createdAt": "2026-10-25T13:58:44.363Z",
  "updatedAt": "2026-10-25T13:58:44.342Z",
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
서버 몫 완료 — team-minswon/heymoa-server#538 squash 머지(`f8f039da4`, dev). 배포는 안 함.

- 저장: `marketing_consents`(user_id PK, agreed, agreed_at, withdrawn_at, updated_at). 행 없으면 동의 안 함(기본 꺼짐). 마이그레이션 `V20261025_2233__marketing_consents.sql`
- API: `PUT /v1/notification-settings/marketing-email` `{agreed}` → 알림 설정 전체. `GET`/기존 알림 설정 응답에 `marketingEmail: {agreed, changedAt}` 추가. 「기본값으로 되돌리기」는 바꾸지 않음
- 실제로 바뀔 때만 확인 메일(`MARKETING_CONSENT_CHANGED`, 필수 메일 푸터·광고 표기 없음, 처리 내용·일시·설정 위치) + PostHog `marketing_consent_changed {agreed}`. 같은 값 재요청은 no-op
- 매일 04:30 KST 2년(-30일) 재확인 대상 수 로그만(메일 없음)
- 탈퇴 정리에서 행 삭제

남은 것: 계약 미러(docs → web `pnpm orval`), 웹 토글, 처리방침 항목 추가, 광고 메일 시작 시 재확인 메일·수신거부 경로.
```
