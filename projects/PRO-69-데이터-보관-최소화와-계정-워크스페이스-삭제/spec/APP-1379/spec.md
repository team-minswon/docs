# APP-1379 — ai 데이터 삭제 계약 — 워크스페이스 · 프로젝트 · 채팅 단위 삭제 소비

갱신: 2026-11-14

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1379/ai-데이터-삭제-계약-워크스페이스-프로젝트-채팅-단위-삭제-소비)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

ai는 `NOTE_DELETED`만 소비한다. 프로젝트 단위 테이블(`project_knowledge_index`·`project_knowledge_versions`·`project_analysis_runs`·`relation_events`·`agenda_index` 등)은 노트 삭제로 지워지지 않는다(승인 항목은 독립 자산으로 남긴다). 채팅 대화 원문은 LangGraph 체크포인트(`thread_id=chat_id`)와 턴 펜스에 남는데 채팅 삭제 경로가 없다. 이 이슈가 끝나면 server가 보낸 워크스페이스·채팅 단위 삭제 메시지로 ai의 프로젝트·채팅 데이터가 지워진다.

## 하는 것

- [ ] server → ai 워크스페이스 단위 삭제 메시지(프로젝트 id 목록 포함 여부는 spec)를 소비해 프로젝트·워크스페이스 단위 행을 지운다(멱등)
- [ ] server → ai 채팅 단위 삭제 메시지를 소비해 체크포인트·턴 펜스를 지운다(멱등)
- [ ] 늦게 되살아난 행을 다시 지우는 sweep 안전망을 노트 삭제와 같은 방식으로 둔다
- [ ] 메시지 계약을 `docs/contract.md`와 맞춘다. server 발행(<issue id="5ec3f116-a073-49c1-9946-273d225cafe5" label="APP-1380" href="https://linear.app/minswon/issue/APP-1380/워크스페이스-삭제-삭제-상태-기계-비동기-삭제-삭제-api-초대-수락-락" />·<issue id="cca5d1c0-45de-41f4-b0ed-038c7c214212" label="APP-1382" href="https://linear.app/minswon/issue/APP-1382/탈퇴-사용자-개인-데이터-정리와-남길-기록-user-deleted-처리-로그인-기록-3개월" />)보다 먼저 운영에 배포한다

## 안 하는 것

* 노트 단위 삭제: 기존 경로
* 메시지 발행: <issue id="5ec3f116-a073-49c1-9946-273d225cafe5" label="APP-1380" href="https://linear.app/minswon/issue/APP-1380/워크스페이스-삭제-삭제-상태-기계-비동기-삭제-삭제-api-초대-수락-락" />(워크스페이스), <issue id="cca5d1c0-45de-41f4-b0ed-038c7c214212" label="APP-1382" href="https://linear.app/minswon/issue/APP-1382/탈퇴-사용자-개인-데이터-정리와-남길-기록-user-deleted-처리-로그인-기록-3개월" />(탈퇴자 개인 채팅)

## 완료 기준

- [ ] 워크스페이스 메시지를 받으면 해당 프로젝트의 ai 행이 0개이고, 채팅 메시지를 받으면 그 채팅의 체크포인트·턴 펜스 행이 0개다(테스트)
- [ ] 같은 메시지를 두 번 받아도 성공이다(테스트)
- [ ] ai 레포 검증 명령이 통과한다

---

* 선행: 없음
* 후속: <issue id="5ec3f116-a073-49c1-9946-273d225cafe5" label="APP-1380" href="https://linear.app/minswon/issue/APP-1380/워크스페이스-삭제-삭제-상태-기계-비동기-삭제-삭제-api-초대-수락-락" />, <issue id="cca5d1c0-45de-41f4-b0ed-038c7c214212" label="APP-1382" href="https://linear.app/minswon/issue/APP-1382/탈퇴-사용자-개인-데이터-정리와-남길-기록-user-deleted-처리-로그인-기록-3개월" />
* PRD: docs `projects/PRO-69-데이터-보관-최소화와-계정-워크스페이스-삭제/prd.md`

Source: PRO-69-I08 · docs `projects/PRO-69-데이터-보관-최소화와-계정-워크스페이스-삭제/docs/issues/PRO-69-I08-ai-deletion-consumers.md` @ `1ce8ca65`
```

### Linear 댓글 원문

#### 댓글 76e3a0c5-9a41-4064-a88c-20be603ba325

```json
{
  "id": "76e3a0c5-9a41-4064-a88c-20be603ba325",
  "attachments": [],
  "createdAt": "2026-10-22T23:51:53.997Z",
  "updatedAt": "2026-10-22T23:51:53.930Z",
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
병합: heymoa-ai #285(dev b0dd844a7), docs #281(main 937b492e). 계약은 `PROJECT_DELETED {projectId, deletedAt}`·`CHAT_DELETED {chatId, deletedAt}`이고 프로젝트·채팅마다 하나씩 옵니다. ai에는 워크스페이스 단위 행이 없습니다. 운영 배포는 아직 하지 않았습니다. 배포는 ai를 먼저 하고 그다음 server 발행(APP-1380·APP-1382)을 켭니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1379",
  "uuid": "6f5e90be-3d6b-48dc-901c-b0ca7f402194",
  "title": "ai 데이터 삭제 계약 — 워크스페이스 · 프로젝트 · 채팅 단위 삭제 소비",
  "projectMilestone": {
    "id": "ce7c107b-ce6a-4071-b8ac-edb9d3c52c16",
    "name": "3 · 삭제 기능"
  },
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-1379/ai-데이터-삭제-계약-워크스페이스-프로젝트-채팅-단위-삭제-소비",
  "gitBranchName": "feature/app-1379-ai-데이터-삭제-계약-워크스페이스",
  "createdAt": "2026-10-22T12:04:08.801Z",
  "updatedAt": "2026-10-23T10:09:41.200Z",
  "archivedAt": null,
  "completedAt": "2026-10-22T23:51:40.145Z",
  "startedAt": "2026-10-22T23:41:11.810Z",
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [
    "heymoa-ai",
    "Feature"
  ],
  "attachments": [
    {
      "id": "87f42a2f-23f1-4dab-afc2-e5de6fd903ad",
      "title": "APP-1379 아티팩트 (파일: heymoa-ai docs/issues/APP-1379-project-chat-deletion/artifact.html)",
      "subtitle": "Try out Artifacts created by Claude users",
      "url": "https://claude.ai/artifact/RmvT1FkJLwRF3iXkN9SFnQ"
    },
    {
      "id": "66abd68c-5c65-481d-b197-cad69a0e3e57",
      "title": "[APP-1379] 프로젝트·채팅 삭제 메시지 소비",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-ai/pull/285"
    },
    {
      "id": "b3309554-7158-44c5-9f09-34afe6853d52",
      "title": "[APP-1379] ai 프로젝트·채팅 삭제 메시지 계약",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/281"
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
      "startedAt": "2026-10-22T12:04:08.801Z",
      "endedAt": "2026-10-22T23:41:11.830Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-22T23:41:11.830Z",
      "endedAt": "2026-10-22T23:51:40.169Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-22T23:51:40.169Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-69] 데이터 보관 최소화와 계정·워크스페이스 삭제",
  "projectId": "d41297f4-3033-4d2e-a03f-a2232aa2fa54",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "41437c18-1da5-4b1c-8206-958bf0fc96c5",
  "relations": {
    "blocks": [
      {
        "id": "APP-1382",
        "title": "탈퇴 사용자 개인 데이터 정리와 남길 기록 — USER_DELETED 처리 · 로그인 기록 3개월"
      },
      {
        "id": "APP-1380",
        "title": "워크스페이스 삭제 — 삭제 상태 기계 · 비동기 삭제 · 삭제 API · 초대 수락 락"
      }
    ],
    "blockedBy": [],
    "relatedTo": [],
    "duplicateOf": null
  }
}
```

### 선정 당시 프로젝트·상위 이슈

```json
{
  "id": "APP-1379",
  "uuid": "6f5e90be-3d6b-48dc-901c-b0ca7f402194",
  "title": "ai 데이터 삭제 계약 — 워크스페이스 · 프로젝트 · 채팅 단위 삭제 소비",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "status": "Done",
  "statusType": "completed",
  "project": "[PRO-69] 데이터 보관 최소화와 계정·워크스페이스 삭제",
  "projectId": "d41297f4-3033-4d2e-a03f-a2232aa2fa54",
  "parentId": null,
  "createdAt": "2026-10-22T12:04:08.801Z",
  "updatedAt": "2026-10-23T10:09:41.200Z",
  "url": "https://linear.app/minswon/issue/APP-1379/ai-데이터-삭제-계약-워크스페이스-프로젝트-채팅-단위-삭제-소비"
}
```
