# APP-1249 — 광고 전환을 정확히 셀 수 있도록 서버가 신규 가입과 첫 녹음을 확정해 알려주지 않습니다

갱신: 2026-11-11

[PRD](../../linear-prd-2026-11-11.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1249/광고-전환을-정확히-셀-수-있도록-서버가-신규-가입과-첫-녹음을-확정해-알려주지-않습니다)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
GA4 광고 전환(`sign_up`, `first_recording`)은 잘못 세면 광고가 엉뚱한 사람을 찾도록 학습되므로 서버가 확정해 웹에 알려야 합니다.

* 신규 가입: 신규 계정이 실제로 커밋된 로그인에서만 웹 콜백 리다이렉트에 `signup=1` 을 붙입니다(재로그인·데스크톱 제외).
* 첫 녹음: `users.first_recording_at`(nullable, 기존 녹음 사용자는 `transcription_sessions.started_by_user_id` 최초 시각으로 백필)을 새 세션 생성 트랜잭션에서 조건부 UPDATE 로 확정하고, 세션 생성 응답에 `firstRecording: boolean` 을 추가합니다(하위호환). 두 기기 동시 시작에도 정확히 한 번, 세션 생성 롤백 시 표식도 롤백.
* 계약 미러: docs PR 필요(`openapi3-server.yml`).
```

### Linear 댓글 원문

#### 댓글 73a0ac68-6d96-4ae7-8dad-2c7a2e7d6f9c

```json
{
  "id": "73a0ac68-6d96-4ae7-8dad-2c7a2e7d6f9c",
  "attachments": [],
  "createdAt": "2026-10-19T02:23:28.914Z",
  "updatedAt": "2026-10-19T02:23:28.874Z",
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
## 완료 (⑤)

**결과**: 신규 가입 로그인에서만 웹 콜백 리다이렉트에 `signup=1` 이 붙고, 세션 생성 응답에 서버가 확정한 `firstRecording` 이 추가됐습니다(운영 배포 완료).

- server PR #488 → dev `2602dadb604ed06d8c80ac196d919c0731eab970`, 운영 td:115 (두 태스크 모두 해당 이미지로 기동, Loki `ERROR` 0건)
- docs 계약 미러 PR #230 → `217bca717b5f4a2d11ee2c59ac0f027d2c0c4fca` (직접 push 없이 PR, server 병합 전에 병합)
- 마이그레이션 `V20261019_1050__user_first_recording_at.sql`: `users.first_recording_at` 추가 + 백필(`transcription_sessions.started_by_user_id` 별 최초 `created_at`). 되돌리기: 코드만 되돌리고 컬럼 유지.
- 시험: 신규/재로그인/데스크톱 리다이렉트, 동시 시작 exactly-once IT, 롤백 IT, 백필 SQL IT. `spotlessCheck build` 1923건 통과. 운영 시험 없음.

**확인 못 한 것**: Flyway 적용 줄은 Loki 에 없어(기동 로그에 안 남음) 백필 건수를 직접 못 봤습니다. 앱이 정상 기동했으므로 적용은 됐다고 추정하지만, 건수는 SSO 로그인 뒤 lab 경유 읽기 전용 COUNT 로 확인해야 합니다. deploy 로그에 「라이브 리비전이 taskdef.json 과 다릅니다 — 커밋본으로 덮습니다」 경고가 있었습니다(기존 동작).

web(APP-1250)은 다른 세션이 처리합니다. 인수인계: scratchpad `web-handoff-ga4-events.md`.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1249",
  "uuid": "8216bb43-310a-42e8-ac59-c377cc743cb3",
  "title": "광고 전환을 정확히 셀 수 있도록 서버가 신규 가입과 첫 녹음을 확정해 알려주지 않습니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1249/광고-전환을-정확히-셀-수-있도록-서버가-신규-가입과-첫-녹음을-확정해-알려주지-않습니다",
  "gitBranchName": "feature/app-1249-광고-전환을-정확히-셀-수-있도록",
  "createdAt": "2026-10-19T01:44:50.779Z",
  "updatedAt": "2026-10-19T07:50:38.111Z",
  "archivedAt": null,
  "completedAt": "2026-10-19T02:08:17.542Z",
  "startedAt": "2026-10-19T01:44:50.835Z",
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
      "id": "548250c7-7e9b-483f-9463-6e0a87190ea2",
      "title": "[APP-1249] 신규 가입 표시와 사용자 첫 녹음 서버 확정",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/488"
    },
    {
      "id": "9d4f24d5-d977-45d6-a448-fcdd8248a1a5",
      "title": "[APP-1249] 전사 세션 생성 응답에 firstRecording 필드 계약 미러",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/230"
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
      "startedAt": "2026-10-19T01:44:50.779Z",
      "endedAt": "2026-10-19T02:08:17.576Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-19T02:08:17.576Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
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
      },
      {
        "id": "APP-1250",
        "title": "광고 전환으로 쓸 신규 가입과 첫 녹음을 GA4 가 구분해 받지 못합니다"
      }
    ],
    "blockedBy": [],
    "relatedTo": [],
    "duplicateOf": null
  }
}
```
