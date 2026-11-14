# APP-1377 — 노트 삭제 관리자 전용과 탈퇴자 메일 수신 제외

갱신: 2026-11-14

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1377/노트-삭제-관리자-전용과-탈퇴자-메일-수신-제외)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

노트 삭제는 지금 노트 멤버 누구나 할 수 있고(`requireNoteMemberForDeletion`), 제품 문서는 「회의 시작자 또는 ADMIN」이다. 결정은 관리자만이다. 워크스페이스 삭제 작업은 사람 권한 없이 노트를 지울 진입점이 필요하다. 멤버 행은 나가기·추방·탈퇴 모두 지금처럼 지우므로 멤버 판정(「행이 있는가」)은 그대로 둔다. 다만 탈퇴한 사용자의 `users` 행은 이메일만 자리표시로 바뀐 채 남으므로, 멤버 행을 거치지 않고 사용자 id로 메일·알림 수신자를 고르는 곳이 있으면 그 주소로 메일이 나간다. 이 이슈가 끝나면 사람 경로의 노트 삭제는 ADMIN만 하고, 탈퇴한 사용자에게는 메일이 가지 않는다.

## 하는 것

- [ ] 메일·알림 수신자를 고르는 곳 가운데 멤버 행을 거치지 않는 곳을 찾고, 그런 곳만 사용자 탈퇴 표시(`users.deleted_at`, docs `docs/state.md`. 열이 아직 없으면 이 이슈가 더한다)로 거른다. 모두 멤버 행을 거친다면 이 항목은 확인 결과만 남긴다
- [ ] 사람 경로의 노트 삭제를 ADMIN만 허용한다(아니면 403). 403은 web 숨김(<issue id="90b241e0-bfed-409b-a459-d196ab7dfd40" label="APP-1384" href="https://linear.app/minswon/issue/APP-1384/%EB%85%B8%ED%8A%B8-%EC%82%AD%EC%A0%9C-%EA%B4%80%EB%A6%AC%EC%9E%90-%EC%A0%84%EC%9A%A9-%ED%91%9C%EC%8B%9C%EC%99%80-%ED%83%88%ED%87%B4%ED%95%A8-%EB%A9%A4%EB%B2%84-%ED%91%9C%EC%8B%9C" />)이 배포된 뒤 켠다
- [ ] 사람 권한 검사와 분리한 시스템용 노트 삭제 진입점을 둔다(아웃박스 경로는 기존과 같음)

## 안 하는 것

* 멤버 상태 열·「탈퇴함」 표시: 하지 않는다(멤버 행은 지금처럼 지운다)
* 워크스페이스 삭제 작업: <issue id="5ec3f116-a073-49c1-9946-273d225cafe5" label="APP-1380" href="https://linear.app/minswon/issue/APP-1380/%EC%9B%8C%ED%81%AC%EC%8A%A4%ED%8E%98%EC%9D%B4%EC%8A%A4-%EC%82%AD%EC%A0%9C-%EC%82%AD%EC%A0%9C-%EC%83%81%ED%83%9C-%EA%B8%B0%EA%B3%84-%EB%B9%84%EB%8F%99%EA%B8%B0-%EC%82%AD%EC%A0%9C-%EC%82%AD%EC%A0%9C-api-%EC%B4%88%EB%8C%80-%EC%88%98%EB%9D%BD-%EB%9D%BD" />

## 완료 기준

- [ ] 탈퇴한 사용자가 메일·알림 수신자에 잡히지 않는다(사용자 id로 고르는 곳마다 테스트, 없으면 확인 결과)
- [ ] MEMBER의 노트 삭제가 403이고 아무것도 바뀌지 않는다. 시스템 진입점은 권한 검사 없이 같은 연쇄 삭제를 한다(테스트)
- [ ] `./gradlew spotlessCheck build`가 통과한다

---

* 선행: 없음
* 후속: <issue id="5ec3f116-a073-49c1-9946-273d225cafe5" label="APP-1380" href="https://linear.app/minswon/issue/APP-1380/%EC%9B%8C%ED%81%AC%EC%8A%A4%ED%8E%98%EC%9D%B4%EC%8A%A4-%EC%82%AD%EC%A0%9C-%EC%82%AD%EC%A0%9C-%EC%83%81%ED%83%9C-%EA%B8%B0%EA%B3%84-%EB%B9%84%EB%8F%99%EA%B8%B0-%EC%82%AD%EC%A0%9C-%EC%82%AD%EC%A0%9C-api-%EC%B4%88%EB%8C%80-%EC%88%98%EB%9D%BD-%EB%9D%BD" />, <issue id="c903f7d0-e0c4-4b7d-b8a2-70ae37acdb92" label="APP-1381" href="https://linear.app/minswon/issue/APP-1381/%EA%B3%84%EC%A0%95-%ED%83%88%ED%87%B4-api-%EC%9B%8C%ED%81%AC%EC%8A%A4%ED%8E%98%EC%9D%B4%EC%8A%A4%EB%B3%84-%EB%82%98%EA%B0%80%EA%B8%B0-%EA%B4%80%EB%A6%AC%EC%9E%90-%EB%84%98%EA%B8%B0%EA%B8%B0-%EC%82%AD%EC%A0%9C" />
* PRD: docs `projects/PRO-69-데이터-보관-최소화와-계정-워크스페이스-삭제/prd.md`

Source: PRO-69-I06 · docs `projects/PRO-69-데이터-보관-최소화와-계정-워크스페이스-삭제/docs/issues/PRO-69-I06-server-admin-note-delete.md` @ `923abe24`
```

### Linear 댓글 원문

#### 댓글 da483ad3-67dc-4b86-8c2c-23a5ace47d9b

```json
{
  "id": "da483ad3-67dc-4b86-8c2c-23a5ace47d9b",
  "attachments": [],
  "createdAt": "2026-10-23T01:07:47.928Z",
  "updatedAt": "2026-10-23T01:07:47.895Z",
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
완료(병합, **미배포**). heymoa-server#523 `54cbb24e7`, 계약 미러 docs#283 `956a3824`.
- 사람 경로 노트 삭제 = 워크스페이스 ADMIN 만(아니면 403 `WORKSPACE_ACCESS_DENIED`, 아무것도 안 바뀜). 연쇄는 `NoteDeletionHandler`, 시스템 진입점 `deleteBySystem`(권한·재연결 없음, 없으면 false)
- `users.deleted_at` 추가. 멤버 행을 거치지 않는 수신자: 문의 답변 수신자(탈퇴자 건너뜀), 회의 결과·공유 메일 회신 주소(탈퇴자 제외). 중지 회의 메일·결과 메일 수신자는 이미 멤버 행을 거친다
- 시험: `DeleteNoteServiceIT`(MEMBER 403·시스템 진입점 멱등), `SendInquiryAnsweredMailServiceTest`
- 배포: web 버튼 숨김(APP-1384) 먼저
```

#### 댓글 edca4d6c-f308-4a7b-8caf-8967d64e5484

```json
{
  "id": "edca4d6c-f308-4a7b-8caf-8967d64e5484",
  "attachments": [],
  "createdAt": "2026-10-22T23:40:31.958Z",
  "updatedAt": "2026-10-22T23:40:31.902Z",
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
착수. 3단계 server 이슈 5개(APP-1377·1378·1380·1381·1382)를 `feature/app-1377-account-workspace-deletion`(origin/dev 3e9cd5c66) 한 브랜치에서 이슈별 커밋으로 진행하고 PR 하나로 올립니다. 이 이슈: 노트 삭제 ADMIN 전용 + 시스템 삭제 진입점 + 사용자 id 로 고르는 수신자의 탈퇴자 제외.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1377",
  "uuid": "f789f76d-f637-41fb-9f97-40c64139b315",
  "title": "노트 삭제 관리자 전용과 탈퇴자 메일 수신 제외",
  "projectMilestone": {
    "id": "ce7c107b-ce6a-4071-b8ac-edb9d3c52c16",
    "name": "3 · 삭제 기능"
  },
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-1377/노트-삭제-관리자-전용과-탈퇴자-메일-수신-제외",
  "gitBranchName": "feature/app-1377-노트-삭제-관리자-전용과-탈퇴자-메일",
  "createdAt": "2026-10-22T12:04:04.230Z",
  "updatedAt": "2026-10-23T01:07:33.376Z",
  "archivedAt": null,
  "completedAt": "2026-10-23T01:07:33.337Z",
  "startedAt": "2026-10-22T23:40:19.626Z",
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
  "attachments": [
    {
      "id": "9edd7a7e-bbf8-4c23-bba7-c6dcfacd2b9a",
      "title": "[APP-1377·1378·1380·1381·1382] 계정 탈퇴·워크스페이스 삭제·즉시 접근 차단과 보관 기간",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/523"
    },
    {
      "id": "e37ed899-d8a9-4920-a460-90909d0f3036",
      "title": "[APP-1377·1378·1380·1381] PRO-69 삭제 기능 server 계약 미러와 계약 문서 확정",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/283"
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
      "startedAt": "2026-10-22T12:04:04.230Z",
      "endedAt": "2026-10-22T23:40:19.646Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-22T23:40:19.646Z",
      "endedAt": "2026-10-23T01:07:33.359Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-23T01:07:33.359Z",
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
        "id": "APP-1381",
        "title": "계정 탈퇴 API — 워크스페이스별 나가기 · 관리자 넘기기 · 삭제"
      },
      {
        "id": "APP-1380",
        "title": "워크스페이스 삭제 — 삭제 상태 기계 · 비동기 삭제 · 삭제 API · 초대 수락 락"
      }
    ],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1384",
        "title": "노트 삭제 관리자 전용 표시"
      }
    ],
    "duplicateOf": null
  }
}
```

### 선정 당시 프로젝트·상위 이슈

```json
{
  "id": "APP-1377",
  "uuid": "f789f76d-f637-41fb-9f97-40c64139b315",
  "title": "노트 삭제 관리자 전용과 탈퇴자 메일 수신 제외",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "status": "Done",
  "statusType": "completed",
  "project": "[PRO-69] 데이터 보관 최소화와 계정·워크스페이스 삭제",
  "projectId": "d41297f4-3033-4d2e-a03f-a2232aa2fa54",
  "parentId": null,
  "createdAt": "2026-10-22T12:04:04.230Z",
  "updatedAt": "2026-10-23T01:07:33.376Z",
  "url": "https://linear.app/minswon/issue/APP-1377/노트-삭제-관리자-전용과-탈퇴자-메일-수신-제외"
}
```
