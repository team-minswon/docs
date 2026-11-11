# APP-1257 — Meta 전환 API와 PostHog 광고비 연결 기록

갱신: 2026-11-11

[PRD](../../linear-prd-2026-11-11.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1257/meta-전환-api와-posthog-광고비-연결-기록)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

<issue id="bea536df-7679-4861-9846-1d0fd1545edd" label="APP-1256" href="https://linear.app/minswon/issue/APP-1256/meta-전환용-가입최초-녹음-신호가-posthog에-없습니다" /> 댓글에만 남은 외부 서비스 설정을 별도 운영 작업으로 구분합니다. 웹 이벤트 코드 변경은 <issue id="bea536df-7679-4861-9846-1d0fd1545edd" label="APP-1256" href="https://linear.app/minswon/issue/APP-1256/meta-전환용-가입최초-녹음-신호가-posthog에-없습니다" />이 소유합니다.

## 하는 것

* Meta 데이터 세트와 광고 계정을 연결하고 PostHog 목적지에서 sign_up → CompleteRegistration, first_recording → FirstRecording을 매핑합니다.
* 운영 호스트·fbclid 존재·시험 유입 제외 조건을 적용하고, 이메일·이름·회의 내용은 보내지 않습니다.
* Meta Ads 읽기 연결로 광고비를 동기화하고 Marketing Analytics에 신규 가입·첫 녹음과 각 전환당 비용을 둡니다.

## 완료 기준

* Meta 테스트 이벤트에서 두 합성 전환이 처리됨으로 표시됩니다.
* 목적지는 사용자 승인 범위로 활성화되고 광고비 소스는 동기화 완료 상태입니다.

## 범위 밖

실제 광고 클릭 기여 검증, 광고 집행, 웹 배포는 별도 작업입니다. 검증 근거는 <issue id="bea536df-7679-4861-9846-1d0fd1545edd" label="APP-1256" href="https://linear.app/minswon/issue/APP-1256/meta-전환용-가입최초-녹음-신호가-posthog에-없습니다" /> 완료 댓글입니다.

우선순위: 기존 운영 설정을 보존하는 작업이므로 Medium.
문서: docs projects/PRO-65-유입-분석과-광고-전환/docs/advertising-operations.md
```

### Linear 댓글 원문

조회된 댓글 없음.

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1257",
  "uuid": "dd86686e-608d-4a5e-8a58-c1395cbab408",
  "title": "Meta 전환 API와 PostHog 광고비 연결 기록",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1257/meta-전환-api와-posthog-광고비-연결-기록",
  "gitBranchName": "feature/app-1257-meta-전환-api와-posthog-광고비-연결",
  "createdAt": "2026-10-19T07:50:34.093Z",
  "updatedAt": "2026-10-19T07:50:34.093Z",
  "archivedAt": null,
  "completedAt": "2026-10-19T07:50:34.180Z",
  "startedAt": null,
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [
    "Improvement"
  ],
  "attachments": [],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-19T07:50:34.093Z",
      "endedAt": null
    }
  ],
  "createdBy": "minswon",
  "createdById": "2180196e-15f1-4fb9-bad3-a6c546370cbe",
  "assignee": "minswon",
  "assigneeId": "2180196e-15f1-4fb9-bad3-a6c546370cbe",
  "project": "[PRO-65] 유입 분석과 광고 전환",
  "projectId": "0b725aa0-2f1a-43c4-ab0a-0745789a9b9e",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "41437c18-1da5-4b1c-8206-958bf0fc96c5",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1256",
        "title": "Meta 전환용 가입·최초 녹음 신호가 PostHog에 없습니다"
      }
    ],
    "duplicateOf": null
  }
}
```
