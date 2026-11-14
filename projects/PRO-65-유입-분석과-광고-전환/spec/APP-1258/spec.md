# APP-1258 — 운영 가입·첫 녹음 전환과 중복 제외 검증

갱신: 2026-11-14

[PRD](../../linear-prd-2026-11-14.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1258/운영-가입첫-녹음-전환과-중복-제외-검증)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
## 목적

운영 가입·최초 세션 전환이 GA4·PostHog·Meta에 실제 수신되고 관측 범위에서 중복되지 않는지 확인합니다.

## 완료 기준과 결과

사용자 지시(2026-11-09)에 따라 이미 집행한 광고의 사전 계획·예측 재작성은 마감 조건에서 제외하고 실제 운영 검증으로 범위를 정리했습니다.

- [X] PostHog 659761: 10/26 00시 KST\~조회 시점 sign_up 46건/46명, first_recording 17건/17명. 이벤트·사람별 2회 이상 그룹 0개.
- [X] GA4 542612924: 10/12\~11/8 sign_up 57건/57명, first_recording 21건/21명 실제 수신.
- [X] Meta 1131580062748351: 같은 GA4 조회 날짜 범위 CompleteRegistration 31건, FirstRecording 6건 실제 수신. PostHog 전송 함수 최근 14일 조회 버킷 성공 28회·실패 0회.
- [X] 전환·서버 세션 정의 및 기간·귀속 차이를 문서화.

## 검증 한계

서버 가입 48명과 웹 가입 46명 차이 2명의 원인은 미확정입니다. 관측 중복 0건이 모든 수집 거부·재로그인·세션 재사용을 재현한 증거는 아닙니다. first_recording은 최초 서버 세션 생성이며 녹음 완료가 아닙니다. 점검 집계는 내부 계정 전부 제외한 고객 성과가 아닙니다.

## 근거

Ego 팀 프로필 minswon의 GA4·Meta 실제 화면과 PostHog 집계. 로컬 보고서/마케팅/데이터/2026-11-09/에 원자료, docs/projects/PRO-65-유입-분석과-광고-전환/docs/advertising-operations.md에 판정 범위를 저장했습니다. Claude Opus 5.5 검토를 반영했습니다.
```

### Linear 댓글 원문

#### 댓글 0cf4ffac-3a12-46d6-af77-424c20a849a7

```json
{
  "id": "0cf4ffac-3a12-46d6-af77-424c20a849a7",
  "attachments": [],
  "createdAt": "2026-11-09T05:55:58.354Z",
  "updatedAt": "2026-11-09T05:55:58.314Z",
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
2026-11-09 운영 검토: 코드 수정(c1987f9b)은 이미 운영 브랜치에 반영되어 있습니다. PostHog 최근 14일 조회에서 sign_up 45건/45명, first_recording 15건/15명이며, 같은 사용자 중복 그룹·비운영 호스트·확인한 테스트 워크스페이스의 first_recording은 0건이었습니다. 반복 로그인 8명과 반복 세션 생성 16명에서도 전환 중복은 없었습니다.

완료로 바꾸지 않은 이유: 서버 user_signed_up 47건과 브라우저 sign_up 45건의 차이 2건은 원인 미확인입니다. GA4 실제 수신, Meta 실제 전달, 의도적 opt-out·세션 재사용 음성 시나리오의 재현 증거가 아직 없습니다. first_recording은 첫 서버 세션 생성 기준이며 실제 오디오 연결 성공 지표가 아닙니다.

다음 처리: 위 미확인 항목을 별도 검증한 뒤 완료 판정합니다. 이번 국제화 배포에서는 광고 설정·예산을 바꾸지 않습니다. 조회 위치: https://us.posthog.com/project/659761/sql
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1258",
  "uuid": "53b133ea-4111-430d-8221-811664526344",
  "title": "운영 가입·첫 녹음 전환과 중복 제외 검증",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-1258/운영-가입첫-녹음-전환과-중복-제외-검증",
  "gitBranchName": "feature/app-1258-운영-가입첫-녹음-전환과-중복-제외",
  "createdAt": "2026-10-19T07:50:36.871Z",
  "updatedAt": "2026-11-09T08:18:25.526Z",
  "archivedAt": null,
  "completedAt": "2026-11-09T08:18:25.510Z",
  "startedAt": "2026-11-09T06:03:59.860Z",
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
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-19T07:50:36.871Z",
      "endedAt": "2026-11-09T06:03:59.866Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-11-09T06:03:59.866Z",
      "endedAt": "2026-11-09T08:18:25.526Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-09T08:18:25.526Z",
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
  "cycleId": "a0895d69-f625-433c-ac35-3d79516c0bb5",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [],
    "duplicateOf": null
  }
}
```

### 선정 당시 프로젝트·상위 이슈

```json
{
  "id": "APP-1258",
  "uuid": "53b133ea-4111-430d-8221-811664526344",
  "title": "운영 가입·첫 녹음 전환과 중복 제외 검증",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "status": "Done",
  "statusType": "completed",
  "project": "[PRO-65] 유입 분석과 광고 전환",
  "projectId": "0b725aa0-2f1a-43c4-ab0a-0745789a9b9e",
  "parentId": null,
  "createdAt": "2026-10-19T07:50:36.871Z",
  "updatedAt": "2026-11-09T08:18:25.526Z",
  "url": "https://linear.app/minswon/issue/APP-1258/운영-가입첫-녹음-전환과-중복-제외-검증"
}
```
