# APP-1256 — Meta 전환용 가입·최초 녹음 신호가 PostHog에 없습니다

갱신: 2026-11-11

[PRD](../../linear-prd-2026-11-11.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1256/meta-전환용-가입최초-녹음-신호가-posthog에-없습니다)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

서버 확정 가입·최초 녹음 신호를 웹에서 GA4로만 보내고 있어 PostHog를 통한 Meta 전환 전송에 사용할 수 없습니다. 기존 서버 user_signed_up에는 브라우저 광고 클릭·사용자 에이전트 정보가 없고 recording_started는 최초 여부가 없습니다.

## 하는 것

- [ ] 서버 확정 신호를 소비하는 기존 trackConversion에서 sign_up·first_recording을 PostHog에도 전달합니다.
- [ ] 기존 수집 거부와 테스트 워크스페이스 제외, GA 식별자 제외를 유지합니다.
- [ ] 서버 user_signed_up·기존 recording_started와 기존 퍼널은 유지합니다. 새 이벤트는 Meta 전환용임을 설명합니다.

## 안 하는 것

* 광고 집행·운영 배포, 이메일·이름 수집, Meta Pixel 추가는 포함하지 않습니다.

## 완료 기준

- [ ] true/신규 가입 신호에서만 이벤트가 발생하고 재로그인·일반 녹음·거부·테스트에서는 발생하지 않는 회귀 검사가 통과합니다.
- [ ] Meta 가입·최초 녹음 매핑과 PostHog 마케팅 목표가 새 이벤트를 사용합니다.

기존 전환을 보완하는 작업으로 우선순위 Medium으로 둡니다.

선행: <issue id="cfec0ab4-10de-4fb9-831a-5562b1cac513" label="APP-1250" href="https://linear.app/minswon/issue/APP-1250/광고-전환으로-쓸-신규-가입과-첫-녹음을-ga4-가-구분해-받지-못합니다" />
```

### Linear 댓글 원문

#### 댓글 d329511e-6f36-446f-b623-2bfa59203b11

```json
{
  "id": "d329511e-6f36-446f-b623-2bfa59203b11",
  "attachments": [],
  "createdAt": "2026-10-19T07:04:07.939Z",
  "updatedAt": "2026-10-19T07:04:07.838Z",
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
dev 반영: https://github.com/team-minswon/heymoa-web/commit/1f1b3ce

**된 것**
- 서버 확정 sign_up·first_recording을 기존 track 경로로 PostHog에도 전달합니다. GA 전환과 기존 제품 이벤트는 유지합니다.
- 수집 거부·시험 워크스페이스 제외를 회귀 검사했습니다. 단위 2,753개·타입·린트·빌드 통과, E2E 147개 통과 후 시간 초과 2개는 해당 항목 재실행에서 통과했습니다. codex review에서 수정 지적은 없었습니다.
- Meta 데이터 세트 1131580062748351 생성, PostHog 전환 목적지 01a152f3-74e0-0000-0560-c98ede12544e 설정. CompleteRegistration·FirstRecording 합성 테스트를 Meta 테스트 화면에서 처리됨으로 확인했습니다. 내부·시험 제외, 운영 host와 fbclid 필터를 적용하고 사용자 승인 후 활성화했습니다.
- MetaAds 광고비 소스 동기화 Completed. Marketing Analytics의 신규 가입·첫 녹음·각 전환당 비용을 설정하고 테스트 계정 제외를 켰습니다.

**안 된 것**
- 사용자 요청에 따라 운영 배포는 하지 않았습니다. 실제 웹에서 새 PostHog 전환 신호가 나오려면 배포가 필요합니다.
- Meta 광고 캠페인·광고비 집행은 하지 않았으며 실제 광고 클릭→전환 기여 검증은 남았습니다. 향후 광고 UTM source는 현재 연결의 기본값 meta에 맞춥니다.

**설계와 달라진 것**
- 기존 서버 user_signed_up에는 브라우저 광고 클릭·사용자 에이전트가 없어 Meta 전송은 새 웹 sign_up으로 분리했습니다. 기존 제품 가입 집계와 합산하지 않습니다.
```

#### 댓글 e5937a57-ab15-485c-8956-c79d2b7374df

```json
{
  "id": "e5937a57-ab15-485c-8956-c79d2b7374df",
  "attachments": [],
  "createdAt": "2026-10-19T06:56:05.726Z",
  "updatedAt": "2026-10-19T06:56:05.705Z",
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
Meta 연동 중 서버 가입 이벤트에는 브라우저 광고 매칭 정보가 없고 최초 녹음은 GA4에만 전달되는 점을 확인했습니다.
기존 trackConversion을 통해 서버 확정 sign_up·first_recording을 PostHog에도 전달하겠습니다. 수집 거부·시험 제외와 기존 제품 퍼널은 유지합니다.
별도 워크트리에서 회귀 검사를 진행하며 운영 배포와 광고 집행은 하지 않습니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1256",
  "uuid": "bea536df-7679-4861-9846-1d0fd1545edd",
  "title": "Meta 전환용 가입·최초 녹음 신호가 PostHog에 없습니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1256/meta-전환용-가입최초-녹음-신호가-posthog에-없습니다",
  "gitBranchName": "feature/app-1256-meta-전환용-가입최초-녹음-신호가",
  "createdAt": "2026-10-19T06:55:14.766Z",
  "updatedAt": "2026-11-06T09:55:26.689Z",
  "archivedAt": null,
  "completedAt": "2026-10-19T07:04:05.092Z",
  "startedAt": "2026-10-19T06:55:53.037Z",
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
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-19T06:55:14.766Z",
      "endedAt": "2026-10-19T06:55:53.046Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-19T06:55:53.046Z",
      "endedAt": "2026-10-19T07:04:05.535Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-19T07:04:05.535Z",
      "endedAt": null
    }
  ],
  "createdBy": "minswon",
  "createdById": "2180196e-15f1-4fb9-bad3-a6c546370cbe",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-65] 유입 분석과 광고 전환",
  "projectId": "0b725aa0-2f1a-43c4-ab0a-0745789a9b9e",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "41437c18-1da5-4b1c-8206-958bf0fc96c5",
  "relations": {
    "blocks": [
      {
        "id": "APP-1258",
        "title": "운영 가입·첫 녹음 전환과 중복 제외 검증"
      }
    ],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1250",
        "title": "광고 전환으로 쓸 신규 가입과 첫 녹음을 GA4 가 구분해 받지 못합니다"
      },
      {
        "id": "APP-1515",
        "title": "약관·개인정보 처리방침 원문이 지금 제품 동작과 다릅니다"
      },
      {
        "id": "APP-1257",
        "title": "Meta 전환 API와 PostHog 광고비 연결 기록"
      }
    ],
    "duplicateOf": null
  }
}
```
