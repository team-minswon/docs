# APP-1382 — 탈퇴 사용자 개인 데이터 정리와 남길 기록 — USER_DELETED 처리 · 로그인 기록 3개월

갱신: 2026-11-14

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1382/탈퇴-사용자-개인-데이터-정리와-남길-기록-user-deleted-처리-로그인-기록-3개월)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

users를 가리키는 FK가 20여 개라 행을 지우면 팀 기록이 깨진다. 모두 지우는 것도 맞지 않다. 운영과 분쟁 대응에 쓰는 기록(동의 버전·일시, 문의 처리 기록, 팀 기록, 로그인 기록)은 남긴다. 로그인 기록은 사용자 ID·로그인 일시만 DB에 3개월 보관하고(서버 로그는 30일 그대로) 지금은 세션 행에만 흩어져 있다. 이 이슈가 끝나면 users 행은 가명화된 채 남고, 개인 데이터는 지워지며, 남기기로 한 기록만 정한 기간 동안 남는다.

## 하는 것

- [ ] `USER_DELETED` 소비: 이메일을 고유한 자리표시 주소로, 사진 삭제(이름은 남긴다), `accounts`·`sessions`·`desktop_auth_flows`·그 사용자의 알림·알림 설정·개인 채팅(ai 채팅 삭제 메시지 <issue id="6f5e90be-3d6b-48dc-901c-b0ca7f402194" label="APP-1379" href="https://linear.app/minswon/issue/APP-1379/ai-%EB%8D%B0%EC%9D%B4%ED%84%B0-%EC%82%AD%EC%A0%9C-%EA%B3%84%EC%95%BD-%EC%9B%8C%ED%81%AC%EC%8A%A4%ED%8E%98%EC%9D%B4%EC%8A%A4-%ED%94%84%EB%A1%9C%EC%A0%9D%ED%8A%B8-%EC%B1%84%ED%8C%85-%EB%8B%A8%EC%9C%84-%EC%82%AD%EC%A0%9C-%EC%86%8C%EB%B9%84" /> 포함) 삭제, 외부 도구 연동 행 삭제·위임 회수
- [ ] 남기는 것: 동의 기록은 버전·일시만, 피드백·문의 행은 지우지 않는다(문의 처리 기록), 팀 기록 행과 `users.name`(지난 기록의 이름), 로그인 기록
- [ ] 로그인 기록: 로그인 성공 때 사용자 ID·로그인 일시만 DB에 한 줄 남기고(세션 발급 지점에서) 3개월 지난 줄을 지운다. 탈퇴해도 3개월까지 남긴다. IP는 남기지 않는다
- [ ] FK 없이 사용자 id를 든 열(`docs/data-flow.md` 목록)마다 지움·남김을 표로 확정하고 적용한다. 팀 기록에 속한 열은 남기는 쪽이 기본이다
- [ ] 미처리 `USER_DELETED` 수 지표를 둔다. 로그·문서에서 「익명화」라는 말을 쓰지 않는다

## 안 하는 것

* PostHog 삭제: 하지 않는다(결정)
* 연동 해제 때 제공자 토큰 회수, 백업 복구 뒤 재삭제 목록, 1년 지난 문의 정리 배치: 후속(PRD 「후속」)
* 노트 삭제 때 알림 정리: 하지 않는다(PRO-67 결정대로 알림은 지우지 않는다)

## 완료 기준

- [ ] 탈퇴 뒤 `docs/data-flow.md` 삭제 검증 표의 사용자 항목이 0이고, 동의 기록(버전·일시)·문의 행·로그인 기록은 남는다(통합 테스트 + lab)
- [ ] 탈퇴자가 참석·승인·담당한 지난 기록이 그대로 있고 이름이 `users.name`으로 보인다(테스트)
- [ ] 로그인 한 번이 로그인 기록에 한 줄로 남고 3개월 지난 줄이 지워진다(테스트)
- [ ] `./gradlew spotlessCheck build`가 통과한다

---

* 선행: <issue id="6f5e90be-3d6b-48dc-901c-b0ca7f402194" label="APP-1379" href="https://linear.app/minswon/issue/APP-1379/ai-데이터-삭제-계약-워크스페이스-프로젝트-채팅-단위-삭제-소비" />, <issue id="c903f7d0-e0c4-4b7d-b8a2-70ae37acdb92" label="APP-1381" href="https://linear.app/minswon/issue/APP-1381/계정-탈퇴-api-워크스페이스별-나가기-관리자-넘기기-삭제" />
* 후속: <issue id="9e40c091-80f0-43e1-9d82-5cf363d0de46" label="APP-1385" href="https://linear.app/minswon/issue/APP-1385/처리방침-약관-도움말-다시-쓰기와-이용-통계-보내기-제거" />
* PRD: docs `projects/PRO-69-데이터-보관-최소화와-계정-워크스페이스-삭제/prd.md`

Source: PRO-69-I11 · docs `projects/PRO-69-데이터-보관-최소화와-계정-워크스페이스-삭제/docs/issues/PRO-69-I11-server-user-deleted-cleanup.md` @ `923abe24`
```

### Linear 댓글 원문

#### 댓글 e02c3b9f-e565-4325-b5a1-57a28b6a4403

```json
{
  "id": "e02c3b9f-e565-4325-b5a1-57a28b6a4403",
  "attachments": [],
  "createdAt": "2026-10-23T01:08:08.389Z",
  "updatedAt": "2026-10-23T01:08:08.369Z",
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
완료(병합, **미배포**). heymoa-server#523 `54cbb24e7`.
- `USER_DELETED` 소비(발행 자리에서 처리): 세션·데스크톱 흐름·로그인 수단·알림·알림 설정·선호·메일 상한 카운터·개인 채팅·연동 삭제, 채팅마다 ai `CHAT_DELETED`, `users.data_purged_at`. 멱등, 실패는 아웃박스 재시도·`outbox.failed.rows`, 멈춘 것 재개
- 남김: users 행(이름), 동의(버전·일시), 문의, 로그인 기록, FK 없는 팀 기록 id 열(분석 요청·메일 요청자/수신자·검토 작성자·안건 작성자·할 일 담당·중지 회의 수신자 — 표는 `UserDataPurgeStore` KDoc)
- `login_records`(사용자 id·시각만): 세션 발급마다 한 줄. 매일 04:30 KST 3개월 지난 줄, 탈퇴 1년 지난 사람의 동의·문의 기록 삭제
- 지표 `deletion.users.unpurged`. 「익명화」 표현 없음
- 시험 `PurgeDeletedUserIT`. lab 확인은 미실시
```

#### 댓글 e8945d64-afe5-4a03-8b18-75165b1025a5

```json
{
  "id": "e8945d64-afe5-4a03-8b18-75165b1025a5",
  "attachments": [],
  "createdAt": "2026-10-22T23:40:38.284Z",
  "updatedAt": "2026-10-22T23:40:38.261Z",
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
착수. `feature/app-1377-account-workspace-deletion` 브랜치(PRO-69 3단계 server 묶음)에서 진행합니다. USER_DELETED 소비(가명화·개인 행 삭제·알림 삭제·채팅 ai 메시지), 로그인 기록 3개월, 탈퇴자 동의·문의 기록 1년 보관 정리.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1382",
  "uuid": "cca5d1c0-45de-41f4-b0ed-038c7c214212",
  "title": "탈퇴 사용자 개인 데이터 정리와 남길 기록 — USER_DELETED 처리 · 로그인 기록 3개월",
  "projectMilestone": {
    "id": "ce7c107b-ce6a-4071-b8ac-edb9d3c52c16",
    "name": "3 · 삭제 기능"
  },
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-1382/탈퇴-사용자-개인-데이터-정리와-남길-기록-user-deleted-처리-로그인-기록-3개월",
  "gitBranchName": "feature/app-1382-탈퇴-사용자-개인-데이터-정리와-남길",
  "createdAt": "2026-10-22T12:04:23.308Z",
  "updatedAt": "2026-10-23T01:08:18.080Z",
  "archivedAt": null,
  "completedAt": "2026-10-23T01:08:18.039Z",
  "startedAt": "2026-10-22T23:40:27.353Z",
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
    "Feature"
  ],
  "attachments": [],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "1a84957b-42f3-41b0-a825-cb56849ce7b3",
        "name": "Backlog",
        "type": "backlog"
      },
      "startedAt": "2026-10-22T12:04:23.308Z",
      "endedAt": "2026-10-22T23:40:27.441Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-22T23:40:27.441Z",
      "endedAt": "2026-10-23T01:08:18.074Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-23T01:08:18.074Z",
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
        "id": "APP-1385",
        "title": "처리방침 · 약관 · 도움말 다시 쓰기와 「이용 통계 보내기」 제거"
      }
    ],
    "blockedBy": [
      {
        "id": "APP-1379",
        "title": "ai 데이터 삭제 계약 — 워크스페이스 · 프로젝트 · 채팅 단위 삭제 소비"
      },
      {
        "id": "APP-1381",
        "title": "계정 탈퇴 API — 워크스페이스별 나가기 · 관리자 넘기기 · 삭제"
      }
    ],
    "relatedTo": [],
    "duplicateOf": null
  }
}
```

### 선정 당시 프로젝트·상위 이슈

```json
{
  "id": "APP-1382",
  "uuid": "cca5d1c0-45de-41f4-b0ed-038c7c214212",
  "title": "탈퇴 사용자 개인 데이터 정리와 남길 기록 — USER_DELETED 처리 · 로그인 기록 3개월",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "status": "Done",
  "statusType": "completed",
  "project": "[PRO-69] 데이터 보관 최소화와 계정·워크스페이스 삭제",
  "projectId": "d41297f4-3033-4d2e-a03f-a2232aa2fa54",
  "parentId": null,
  "createdAt": "2026-10-22T12:04:23.308Z",
  "updatedAt": "2026-10-23T01:08:18.080Z",
  "url": "https://linear.app/minswon/issue/APP-1382/탈퇴-사용자-개인-데이터-정리와-남길-기록-user-deleted-처리-로그인-기록-3개월"
}
```
