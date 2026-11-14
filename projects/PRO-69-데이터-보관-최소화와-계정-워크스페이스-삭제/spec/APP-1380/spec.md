# APP-1380 — 워크스페이스 삭제 — 삭제 상태 기계 · 비동기 삭제 · 삭제 API · 초대 수락 락

갱신: 2026-11-14

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1380/워크스페이스-삭제-삭제-상태-기계-비동기-삭제-삭제-api-초대-수락-락)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

관리자가 워크스페이스를 지울 API가 없다. 프로젝트 삭제는 노트가 있으면 거절하고, 여러 테이블이 ON DELETE 없이 워크스페이스를 가리킨다. 탈퇴의 「혼자면 삭제」와 관리자 삭제가 따로 지우면 같은 노트를 두 번 지우거나 반쯤 지운 상태가 남는다. 초대 수락 두 경로(id·토큰)는 초대 행만 잠가 삭제 중 수락이 끼면 노트는 지워졌는데 새 멤버가 남는다. 이 이슈가 끝나면 모든 워크스페이스 삭제가 하나의 상태 기계를 지나고, 관리자가 이름과 재로그인 증명으로 삭제를 요청하면 멤버 전원이 즉시 차단되며 메일을 받는다.

## 하는 것

- [ ] `workspaces` 삭제 상태(ACTIVE → DELETING)를 두고 전이를 워크스페이스 락 안에서 한다. 취소는 없다
- [ ] `DELETING` 진입 트랜잭션에서 열린 전사 세션을 잠그고 녹음 중이면 거절한다. 대기 초대를 만료 처리한다. `WORKSPACE_DELETED`를 아웃박스에 넣는다
- [ ] 소비: 분석 접수 차단 → 노트마다 시스템 삭제(<issue id="f789f76d-f637-41fb-9f97-40c64139b315" label="APP-1377" href="https://linear.app/minswon/issue/APP-1377/활성-멤버-공용-필터와-노트-삭제-관리자-전용" /> 진입점, 노트당 트랜잭션, 재시작 가능) → 프로젝트·연동·초대·위임·채팅·워크스페이스 행 삭제와 같은 트랜잭션에서 ai 워크스페이스 삭제 메시지(<issue id="6f5e90be-3d6b-48dc-901c-b0ca7f402194" label="APP-1379" href="https://linear.app/minswon/issue/APP-1379/ai-데이터-삭제-계약-워크스페이스-프로젝트-채팅-단위-삭제-소비" />)
- [ ] `DELETING` 워크스페이스는 모든 사용자 API에서 404, 자동 종료·리마인더 메일·분석 접수에서 제외한다. `DELETING` 체류 시간 지표를 둔다
- [ ] 초대 수락 두 경로가 워크스페이스 락을 먼저 잡고 `DELETING`이면 거절한다
- [ ] `DELETE /v1/workspaces/{id}`(제안): ADMIN만, 본문에 이름·재로그인 증명(<issue id="38170768-cfc4-4557-9402-23ab348a6bc4" label="APP-1378" href="https://linear.app/minswon/issue/APP-1378/탈퇴삭제-즉시-접근-차단-토큰세션-무효화-한-곳-실시간-연결-종료-google-재로그인-확인" />), JSON 필수. 커밋 뒤 그 워크스페이스의 실시간 연결을 닫는다
- [ ] 멤버 전원에게 삭제 메일(거래성, 수신거부 무관, 본문에 노트 내용 없음). 행위자·시각을 식별자만 담은 로그로 남긴다
- [ ] 계약 미러 갱신

## 안 하는 것

* 화면: <issue id="d3743538-0043-4bc0-a2a0-ca40ebbc8d2a" label="APP-1383" href="https://linear.app/minswon/issue/APP-1383/계정-탈퇴-워크스페이스-삭제-화면과-삭제-뒤-착지" />
* 백업 복구 뒤 재삭제 목록: 후속(PRD 「후속」)

## 완료 기준

- [ ] 노트·프로젝트가 있는 워크스페이스가 끝까지 지워지고 server DB·ai DB·S3에 남지 않는다(통합 테스트 + lab)
- [ ] 녹음 중이면 `DELETING`으로 가지 않는다. 같은 워크스페이스를 두 경로가 동시에 요청해도 한 번만 지운다. 작업이 중간에 죽어도 다시 돌면 남은 것만 지운다(테스트)
- [ ] `DELETING` 워크스페이스 초대 수락이 거절되고 멤버가 생기지 않는다(테스트, 두 경로)
- [ ] MEMBER·이름 불일치·증명 없음·녹음 중이면 거절되고 아무것도 바뀌지 않는다. 성공하면 다른 멤버의 다음 요청이 404이고 메일이 발송된다(테스트)
- [ ] `./gradlew spotlessCheck build`가 통과한다

---

* 선행: <issue id="f789f76d-f637-41fb-9f97-40c64139b315" label="APP-1377" href="https://linear.app/minswon/issue/APP-1377/활성-멤버-공용-필터와-노트-삭제-관리자-전용" />, <issue id="38170768-cfc4-4557-9402-23ab348a6bc4" label="APP-1378" href="https://linear.app/minswon/issue/APP-1378/탈퇴삭제-즉시-접근-차단-토큰세션-무효화-한-곳-실시간-연결-종료-google-재로그인-확인" />, <issue id="6f5e90be-3d6b-48dc-901c-b0ca7f402194" label="APP-1379" href="https://linear.app/minswon/issue/APP-1379/ai-데이터-삭제-계약-워크스페이스-프로젝트-채팅-단위-삭제-소비" />
* 후속: <issue id="c903f7d0-e0c4-4b7d-b8a2-70ae37acdb92" label="APP-1381" href="https://linear.app/minswon/issue/APP-1381/계정-탈퇴-api-워크스페이스별-나가기-관리자-넘기기-삭제" />, <issue id="d3743538-0043-4bc0-a2a0-ca40ebbc8d2a" label="APP-1383" href="https://linear.app/minswon/issue/APP-1383/계정-탈퇴-워크스페이스-삭제-화면과-삭제-뒤-착지" />, <issue id="9e40c091-80f0-43e1-9d82-5cf363d0de46" label="APP-1385" href="https://linear.app/minswon/issue/APP-1385/처리방침-약관-도움말-다시-쓰기와-이용-통계-보내기-제거" />
* PRD: docs `projects/PRO-69-데이터-보관-최소화와-계정-워크스페이스-삭제/prd.md`

Source: PRO-69-I09 · docs `projects/PRO-69-데이터-보관-최소화와-계정-워크스페이스-삭제/docs/issues/PRO-69-I09-server-workspace-deletion.md` @ `1ce8ca65`
```

### Linear 댓글 원문

#### 댓글 57b385b2-0636-4a49-80b7-44587f22277d

```json
{
  "id": "57b385b2-0636-4a49-80b7-44587f22277d",
  "attachments": [],
  "createdAt": "2026-10-23T01:07:59.255Z",
  "updatedAt": "2026-10-23T01:07:59.224Z",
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
완료(병합, **미배포**). heymoa-server#523 `54cbb24e7`, docs#283.
- ACTIVE→DELETING(워크스페이스 락): 멤버 행 전부 삭제(=즉시 차단·위임·연동 회수) → 열린 녹음이면 409 `RECORDING_IN_PROGRESS` → 대기 초대 만료·중지 회의 후속 삭제 → `WORKSPACE_DELETED` + 멤버별 삭제 메일(필수)
- `WORKSPACE_DELETED` 한 행 = 한 걸음: 노트 하나씩 새 트랜잭션 → 마지막에 위임(자격·사용내역·OAuth 인가)·연동·채팅·확정 검토본·프로젝트·워크스페이스 + ai `PROJECT_DELETED`·`CHAT_DELETED`. 멈춘 삭제는 30분 뒤 스케줄러가 재개
- FK: 멤버·초대 CASCADE, `agent_chats(workspace_id)` 색인. 노트 쓰기 경로 멤버 확인 FOR SHARE. 초대 수락 두 경로가 워크스페이스 락 먼저(삭제 중이면 404)
- `DELETE /v1/workspaces/{id}` 본문 `workspaceName` + 쿠키 `reauth_proof`. 프로젝트 삭제도 ai 에 `PROJECT_DELETED`
- 지표 `deletion.workspaces.deleting`·`…oldest.deleting.seconds`
- 시험 `WorkspaceDeletionIT`(동시 삭제·초대 수락 두 경로·녹음 시작 경합·재개). lab 끝까지 시나리오는 미실시
```

#### 댓글 11843beb-134c-49a9-ad59-e10d155bfbbd

```json
{
  "id": "11843beb-134c-49a9-ad59-e10d155bfbbd",
  "attachments": [],
  "createdAt": "2026-10-22T23:40:35.327Z",
  "updatedAt": "2026-10-22T23:40:35.294Z",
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
착수. `feature/app-1377-account-workspace-deletion` 브랜치(PRO-69 3단계 server 묶음)에서 진행합니다. ACTIVE→DELETING 상태 기계, WORKSPACE_DELETED 소비(노트 단위 시스템 삭제 → 마지막 트랜잭션), 초대 수락 락, DELETE /v1/workspaces/{id}. ai 메시지 이름·payload 는 docs contract(APP-1379 쪽)와 맞춥니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1380",
  "uuid": "5ec3f116-a073-49c1-9946-273d225cafe5",
  "title": "워크스페이스 삭제 — 삭제 상태 기계 · 비동기 삭제 · 삭제 API · 초대 수락 락",
  "projectMilestone": {
    "id": "ce7c107b-ce6a-4071-b8ac-edb9d3c52c16",
    "name": "3 · 삭제 기능"
  },
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-1380/워크스페이스-삭제-삭제-상태-기계-비동기-삭제-삭제-api-초대-수락-락",
  "gitBranchName": "feature/app-1380-워크스페이스-삭제-삭제-상태-기계-비동기",
  "createdAt": "2026-10-22T12:04:15.286Z",
  "updatedAt": "2026-10-23T01:08:14.501Z",
  "archivedAt": null,
  "completedAt": "2026-10-23T01:08:14.452Z",
  "startedAt": "2026-10-22T23:40:23.087Z",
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
      "startedAt": "2026-10-22T12:04:15.286Z",
      "endedAt": "2026-10-22T23:40:23.124Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-22T23:40:23.124Z",
      "endedAt": "2026-10-23T01:08:14.486Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-23T01:08:14.486Z",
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
      },
      {
        "id": "APP-1383",
        "title": "계정 탈퇴 · 워크스페이스 삭제 화면과 삭제 뒤 착지"
      },
      {
        "id": "APP-1381",
        "title": "계정 탈퇴 API — 워크스페이스별 나가기 · 관리자 넘기기 · 삭제"
      }
    ],
    "blockedBy": [
      {
        "id": "APP-1377",
        "title": "노트 삭제 관리자 전용과 탈퇴자 메일 수신 제외"
      },
      {
        "id": "APP-1378",
        "title": "탈퇴·삭제 즉시 접근 차단 — 토큰·세션 무효화 한 곳 · 실시간 연결 종료 · Google 재로그인 확인"
      },
      {
        "id": "APP-1379",
        "title": "ai 데이터 삭제 계약 — 워크스페이스 · 프로젝트 · 채팅 단위 삭제 소비"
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
  "id": "APP-1380",
  "uuid": "5ec3f116-a073-49c1-9946-273d225cafe5",
  "title": "워크스페이스 삭제 — 삭제 상태 기계 · 비동기 삭제 · 삭제 API · 초대 수락 락",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "status": "Done",
  "statusType": "completed",
  "project": "[PRO-69] 데이터 보관 최소화와 계정·워크스페이스 삭제",
  "projectId": "d41297f4-3033-4d2e-a03f-a2232aa2fa54",
  "parentId": null,
  "createdAt": "2026-10-22T12:04:15.286Z",
  "updatedAt": "2026-10-23T01:08:14.501Z",
  "url": "https://linear.app/minswon/issue/APP-1380/워크스페이스-삭제-삭제-상태-기계-비동기-삭제-삭제-api-초대-수락-락"
}
```
