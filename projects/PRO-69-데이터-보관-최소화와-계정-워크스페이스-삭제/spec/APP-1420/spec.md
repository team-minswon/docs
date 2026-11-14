# APP-1420 — 삭제 흐름 감사 후속 — 서버: 정리 실패 격리·탈퇴 레이스·남는 PII·위임/연동 토큰 회수

갱신: 2026-11-14

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1420/삭제-흐름-감사-후속-서버-정리-실패-격리탈퇴-레이스남는-pii위임연동-토큰-회수)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
삭제 흐름 감사에서 나온 서버 결함 묶음입니다. 각 항목은 코드로 먼저 확인하고, 사실이 아니면 기각으로 남깁니다.

 1. `PurgeDeletedUserHandler` 정리가 `@Transactional(MANDATORY)`라 실패 시 outbox 발행 트랜잭션이 rollback-only가 되어 markFailed까지 롤백 → 백오프·FAILED 격리 불가, 배치 막힘. 다른 인프로세스 outbox 디스패처도 전수 확인
 2. 탈퇴 vs 초대 수락/워크스페이스 생성 레이스 — 사용자 행 잠금으로 직렬화, 중복 탈퇴 멱등, 처리 목록 잠금 시 사라진 워크스페이스 건너뜀
 3. `account_deletion_reasons.deleted_at`이 `users.deleted_at`과 같은 시각이라 재식별 가능 → KST 날짜 단위. 자유 입력 `detail` 1년 뒤 비움
 4. 탈퇴자 실제 이메일이 `workspace_invitations.invitee_email`에 남음 → 자리표시로 치환 + 백필
 5. 문의 로그에 보낸 사람 이름·본문 → 식별자만
 6. 외부 AI 에이전트 위임 해제가 revokedAt만 표시 → 자격·인가 행 삭제, 나가기/추방/탈퇴도 같은 함수
 7. 나가기·추방 시 열린 녹음 — 나가기 409, 추방은 대상 녹음 강제 종료
 8. 추방 시 그 사람이 보낸 대기 초대 만료
 9. 멤버십 변경/탈퇴 시 실시간 노트 구독 즉시 재검증
10. Linear·GitHub 연동 해제/탈퇴/나가기 시 제공자 토큰 revoke (outbox)
11. 프로젝트 삭제 시 프로젝트 범위 채팅 미삭제
12. `deploy/app/README.md` share-mails·awslogs 설명 정정

범위 밖: 세션 만료 정리 잡, outbox_events/transcription_handover_alive 정리, 재인증, 관리자 강등 메일.
```

### Linear 댓글 원문

#### 댓글 2a91a197-de62-4b86-bdf9-6e2eec977628

```json
{
  "id": "2a91a197-de62-4b86-bdf9-6e2eec977628",
  "attachments": [],
  "createdAt": "2026-10-24T07:45:42.362Z",
  "updatedAt": "2026-10-24T07:45:42.330Z",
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
#533 로 dev 에 병합했습니다(8540cf7f9). 배포는 하지 않았습니다.

범위 조정(코디네이터 지시): 2는 중복 탈퇴 멱등만, 7은 나가기 409만 했습니다. 8·9·10은 이번 이슈에서 뺐습니다.

- 1: 탈퇴 정리를 REQUIRES_NEW 로 분리했습니다. 다른 인프로세스 디스패처는 해당이 없습니다
- 3: `deleted_on`(KST 날짜)으로 바꾸고 detail 은 1년 뒤 비웁니다
- 4: 탈퇴 때 초대 주소를 자리표시로 바꾸고 기존 행을 백필했습니다
- 5: 문의 로그에서 이름·본문을 뺐습니다
- 6: 위임 해제 단일 경로가 자격·인가 기록을 지웁니다. `credential_kind` 열을 더했습니다
- 11: 프로젝트 범위 대화를 삭제합니다
- 12: README 를 고쳤습니다

마이그레이션: V20261024_1623·1624·1625. 계약 미러(나가기 409 예시)와 Slack 문의 알림 템플릿 확인이 남았습니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1420",
  "uuid": "9949f785-7931-4dc1-afb3-0c1763f5f631",
  "title": "삭제 흐름 감사 후속 — 서버: 정리 실패 격리·탈퇴 레이스·남는 PII·위임/연동 토큰 회수",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-1420/삭제-흐름-감사-후속-서버-정리-실패-격리탈퇴-레이스남는-pii위임연동-토큰-회수",
  "gitBranchName": "feature/app-1420-삭제-흐름-감사-후속-서버-정리-실패",
  "createdAt": "2026-10-24T07:18:21.059Z",
  "updatedAt": "2026-10-24T09:21:49.709Z",
  "archivedAt": null,
  "completedAt": "2026-10-24T07:45:27.498Z",
  "startedAt": "2026-10-24T07:18:21.144Z",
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
    "Bug"
  ],
  "attachments": [
    {
      "id": "46aa4a48-3eab-448d-9ff0-cd1ea13e67fe",
      "title": "[PRO-69] 감사 후속(APP-1420·1421·1422·1425)과 적정 기준 결정을 원장·데이터 흐름·계약 미러에 기록",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/294"
    },
    {
      "id": "7077e7c9-3bd6-44c7-be21-e11a91d8e797",
      "title": "[APP-1420] 삭제 흐름 감사 후속 — 정리 실패 격리·중복 탈퇴 멱등·남는 PII 제거·위임 자격 삭제·프로젝트 대화 삭제",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/533"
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
      "startedAt": "2026-10-24T07:18:21.059Z",
      "endedAt": "2026-10-24T07:45:27.534Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-24T07:45:27.534Z",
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
  "id": "APP-1420",
  "uuid": "9949f785-7931-4dc1-afb3-0c1763f5f631",
  "title": "삭제 흐름 감사 후속 — 서버: 정리 실패 격리·탈퇴 레이스·남는 PII·위임/연동 토큰 회수",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "status": "Done",
  "statusType": "completed",
  "project": "[PRO-69] 데이터 보관 최소화와 계정·워크스페이스 삭제",
  "projectId": "d41297f4-3033-4d2e-a03f-a2232aa2fa54",
  "parentId": null,
  "createdAt": "2026-10-24T07:18:21.059Z",
  "updatedAt": "2026-10-24T09:21:49.709Z",
  "url": "https://linear.app/minswon/issue/APP-1420/삭제-흐름-감사-후속-서버-정리-실패-격리탈퇴-레이스남는-pii위임연동-토큰-회수"
}
```
