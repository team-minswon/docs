# APP-1381 — 계정 탈퇴 API — 워크스페이스별 나가기 · 관리자 넘기기 · 삭제

갱신: 2026-11-14

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1381/계정-탈퇴-api-워크스페이스별-나가기-관리자-넘기기-삭제)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

탈퇴 API가 없다. 마지막 관리자는 지금 나갈 수 없고, 탈퇴를 「관리자를 넘겨야만」으로 막으면 권리 행사를 어렵게 한다. 이 이슈가 끝나면 사용자가 워크스페이스별 처리를 고르고 한 번에 탈퇴하며, 누르는 즉시 모든 기기에서 접근이 막힌다.

## 하는 것

- [ ] `GET /v1/users/me/deletion-plan`(제안): 워크스페이스별 처리(혼자→삭제, 다른 관리자 있음·멤버→나가기, 유일 관리자+멤버→넘기기 또는 삭제), 승계 후보와 기본값(가장 오래된 멤버)
- [ ] `DELETE /v1/users/me`(제안): 「회원 탈퇴」 문구(서버가 정확히 일치하는지 검사, 틀리면 400), 재로그인 증명(<issue id="38170768-cfc4-4557-9402-23ab348a6bc4" label="APP-1378" href="https://linear.app/minswon/issue/APP-1378/%ED%83%88%ED%87%B4%EC%82%AD%EC%A0%9C-%EC%A6%89%EC%8B%9C-%EC%A0%91%EA%B7%BC-%EC%B0%A8%EB%8B%A8-%ED%86%A0%ED%81%B0%EC%84%B8%EC%85%98-%EB%AC%B4%ED%9A%A8%ED%99%94-%ED%95%9C-%EA%B3%B3-%EC%8B%A4%EC%8B%9C%EA%B0%84-%EC%97%B0%EA%B2%B0-%EC%A2%85%EB%A3%8C-google-%EC%9E%AC%EB%A1%9C%EA%B7%B8%EC%9D%B8-%ED%99%95%EC%9D%B8" />), 워크스페이스별 선택. 한 트랜잭션에서 녹음 중 확인(열린 세션 잠금) → 워크스페이스 락을 id 순으로 잡고 지금 상태로 다시 판정 → 승계(대상이 아직 멤버인지 확인) → 나가기·승계 워크스페이스의 탈퇴자 멤버 행 삭제(기존 나가기와 같음, 지난 기록은 그대로) → 삭제 선택은 상태 기계(<issue id="5ec3f116-a073-49c1-9946-273d225cafe5" label="APP-1380" href="https://linear.app/minswon/issue/APP-1380/%EC%9B%8C%ED%81%AC%EC%8A%A4%ED%8E%98%EC%9D%B4%EC%8A%A4-%EC%82%AD%EC%A0%9C-%EC%82%AD%EC%A0%9C-%EC%83%81%ED%83%9C-%EA%B8%B0%EA%B3%84-%EB%B9%84%EB%8F%99%EA%B8%B0-%EC%82%AD%EC%A0%9C-%EC%82%AD%EC%A0%9C-api-%EC%B4%88%EB%8C%80-%EC%88%98%EB%9D%BD-%EB%9D%BD" />) → 사용자 삭제 표시·무효화 시각·세션 폐기(<issue id="38170768-cfc4-4557-9402-23ab348a6bc4" label="APP-1378" href="https://linear.app/minswon/issue/APP-1378/%ED%83%88%ED%87%B4%EC%82%AD%EC%A0%9C-%EC%A6%89%EC%8B%9C-%EC%A0%91%EA%B7%BC-%EC%B0%A8%EB%8B%A8-%ED%86%A0%ED%81%B0%EC%84%B8%EC%85%98-%EB%AC%B4%ED%9A%A8%ED%99%94-%ED%95%9C-%EA%B3%B3-%EC%8B%A4%EC%8B%9C%EA%B0%84-%EC%97%B0%EA%B2%B0-%EC%A2%85%EB%A3%8C-google-%EC%9E%AC%EB%A1%9C%EA%B7%B8%EC%9D%B8-%ED%99%95%EC%9D%B8" />) → `USER_DELETED`
- [ ] 그 사용자를 가리키는 PENDING 초대를 만료 처리한다(탈퇴한 사람에게 보낸 초대가 새 사용자에게 수락되지 않게)
- [ ] 승계 대상과 삭제 선택 워크스페이스 멤버에게 메일
- [ ] 탈퇴 사유: 요청 본문에 사유 코드(필요한 기능이 없음 / 보안·데이터가 걱정됨 / 전사·정리 품질 / 다른 서비스를 씀 / 자주 쓰지 않음 / 기타(자유 입력, 선택), 선택)와 기타 자유 입력(선택, 최대 500자 제안)을 받는다. 탈퇴와 같은 트랜잭션에서 사용자와 떼어 낸 표 하나(`account_deletion_reasons`, 제안)에 사유 코드·자유 입력·탈퇴 일시·가입 후 경과 일수만 넣는다. userId·이름·이메일·워크스페이스 id는 넣지 않고 `USER_DELETED` 정리 대상에서도 뺀다
- [ ] 커밋 뒤 PostHog `account_deleted`(기존 제품 이벤트 경로, 속성: 사유 코드·가입 후 경과 일수)를 보낸다. 자유 입력은 PostHog·로그·오류 메시지에 남기지 않는다
- [ ] 기존 워크스페이스 나가기 `DELETE /v1/workspaces/{id}/members/me`가 본문의 워크스페이스 이름을 받아 현재 이름과 정확히 일치할 때만 나가게 한다(없거나 틀리면 400). web(<issue id="d3743538-0043-4bc0-a2a0-ca40ebbc8d2a" label="APP-1383" href="https://linear.app/minswon/issue/APP-1383/%EA%B3%84%EC%A0%95-%ED%83%88%ED%87%B4-%EC%9B%8C%ED%81%AC%EC%8A%A4%ED%8E%98%EC%9D%B4%EC%8A%A4-%EC%82%AD%EC%A0%9C-%ED%99%94%EB%A9%B4%EA%B3%BC-%EC%82%AD%EC%A0%9C-%EB%92%A4-%EC%B0%A9%EC%A7%80" />)이 본문을 먼저 보낸 뒤 배포한다
- [ ] 계약 미러 갱신

## 안 하는 것

* 개인 데이터 정리: <issue id="cca5d1c0-45de-41f4-b0ed-038c7c214212" label="APP-1382" href="https://linear.app/minswon/issue/APP-1382/탈퇴-사용자-개인-데이터-정리와-남길-기록-user-deleted-처리-로그인-기록-3개월" />
* 화면: <issue id="d3743538-0043-4bc0-a2a0-ca40ebbc8d2a" label="APP-1383" href="https://linear.app/minswon/issue/APP-1383/계정-탈퇴-워크스페이스-삭제-화면과-삭제-뒤-착지" />

## 완료 기준

- [ ] 네 가지 처리를 섞은 계정이 한 번에 탈퇴되고 결과가 규칙과 같다(테스트)
- [ ] 공동 관리자 동시 탈퇴, 승계 대상이 그사이 나감, 녹음 중, 화면 선택과 현재 상태 불일치가 모두 거절되고 아무것도 바뀌지 않는다(테스트)
- [ ] 탈퇴 직후 같은 토큰의 REST·SSE·WS가 거절된다(통합 테스트)
- [ ] 문구가 틀리거나 없는 탈퇴, 이름이 틀리거나 없는 나가기가 400이고 아무것도 바뀌지 않는다(테스트)
- [ ] 탈퇴 뒤 사유 표에 사용자를 가리키는 값이 없고, 자유 입력 501자 이상은 거절된다. 자유 입력이 로그에 찍히지 않는다(테스트)
- [ ] `./gradlew spotlessCheck build`가 통과한다

---

* 선행: <issue id="f789f76d-f637-41fb-9f97-40c64139b315" label="APP-1377" href="https://linear.app/minswon/issue/APP-1377" />, <issue id="38170768-cfc4-4557-9402-23ab348a6bc4" label="APP-1378" href="https://linear.app/minswon/issue/APP-1378/%ED%83%88%ED%87%B4%EC%82%AD%EC%A0%9C-%EC%A6%89%EC%8B%9C-%EC%A0%91%EA%B7%BC-%EC%B0%A8%EB%8B%A8-%ED%86%A0%ED%81%B0%EC%84%B8%EC%85%98-%EB%AC%B4%ED%9A%A8%ED%99%94-%ED%95%9C-%EA%B3%B3-%EC%8B%A4%EC%8B%9C%EA%B0%84-%EC%97%B0%EA%B2%B0-%EC%A2%85%EB%A3%8C-google-%EC%9E%AC%EB%A1%9C%EA%B7%B8%EC%9D%B8-%ED%99%95%EC%9D%B8" />, <issue id="5ec3f116-a073-49c1-9946-273d225cafe5" label="APP-1380" href="https://linear.app/minswon/issue/APP-1380/%EC%9B%8C%ED%81%AC%EC%8A%A4%ED%8E%98%EC%9D%B4%EC%8A%A4-%EC%82%AD%EC%A0%9C-%EC%82%AD%EC%A0%9C-%EC%83%81%ED%83%9C-%EA%B8%B0%EA%B3%84-%EB%B9%84%EB%8F%99%EA%B8%B0-%EC%82%AD%EC%A0%9C-%EC%82%AD%EC%A0%9C-api-%EC%B4%88%EB%8C%80-%EC%88%98%EB%9D%BD-%EB%9D%BD" />
* 후속: <issue id="cca5d1c0-45de-41f4-b0ed-038c7c214212" label="APP-1382" href="https://linear.app/minswon/issue/APP-1382/%ED%83%88%ED%87%B4-%EC%82%AC%EC%9A%A9%EC%9E%90-%EA%B0%9C%EC%9D%B8-%EB%8D%B0%EC%9D%B4%ED%84%B0-%EC%A0%95%EB%A6%AC%EC%99%80-%EB%82%A8%EA%B8%B8-%EA%B8%B0%EB%A1%9D-user-deleted-%EC%B2%98%EB%A6%AC-%EB%A1%9C%EA%B7%B8%EC%9D%B8-%EA%B8%B0%EB%A1%9D-3%EA%B0%9C%EC%9B%94" />, <issue id="d3743538-0043-4bc0-a2a0-ca40ebbc8d2a" label="APP-1383" href="https://linear.app/minswon/issue/APP-1383/%EA%B3%84%EC%A0%95-%ED%83%88%ED%87%B4-%EC%9B%8C%ED%81%AC%EC%8A%A4%ED%8E%98%EC%9D%B4%EC%8A%A4-%EC%82%AD%EC%A0%9C-%ED%99%94%EB%A9%B4%EA%B3%BC-%EC%82%AD%EC%A0%9C-%EB%92%A4-%EC%B0%A9%EC%A7%80" />
* PRD: docs `projects/PRO-69-데이터-보관-최소화와-계정-워크스페이스-삭제/prd.md`

Source: PRO-69-I10 · docs `projects/PRO-69-데이터-보관-최소화와-계정-워크스페이스-삭제/docs/issues/PRO-69-I10-server-account-withdrawal-api.md` @ `923abe24`
```

### Linear 댓글 원문

#### 댓글 b4253f14-8f0e-426a-bb81-daeadac5207e

```json
{
  "id": "b4253f14-8f0e-426a-bb81-daeadac5207e",
  "attachments": [],
  "createdAt": "2026-10-23T01:08:04.526Z",
  "updatedAt": "2026-10-23T01:08:04.502Z",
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
- `GET /v1/users/me/deletion-plan`: action DELETE/LEAVE/TRANSFER_OR_DELETE, successorCandidates, defaultSuccessorUserId
- `DELETE /v1/users/me`: confirmation 「회원 탈퇴」, workspaces[{workspaceId, decision TRANSFER|DELETE, successorUserId}], reason{code, detail≤500}, 쿠키 `reauth_proof`. 워크스페이스 락(id 순) 아래 처리 목록 재계산 → 다르면 409 `DELETION_PLAN_CHANGED`(그사이 관리자가 삭제를 시작한 곳은 성공) → 나가기·승계(대상 메일)·삭제(상태 기계) → 녹음 확인 → 대기 초대 만료·세션 폐기·로그인 수단·이메일·사진 삭제(이름 유지) → 사유 표·`USER_DELETED`·PostHog `account_deleted`
- 나가기 본문 `workspaceName` 필수(400 `WORKSPACE_NAME_MISMATCH`). 오류 `WITHDRAWAL_CONFIRMATION_MISMATCH`. 사유 코드는 web 임시 계약과 같음
- 시험 `WithdrawAccountServiceIT`(네 처리 혼합·공동 관리자 동시 탈퇴·탈퇴×관리자 삭제·녹음×탈퇴·승계 대상 이탈·자유 입력 로그 미기록)
- 배포: 나가기 이름 검사는 web 이 본문을 보낸 뒤
```

#### 댓글 b2b7e610-d1ba-48a1-ac99-af55b59a8e74

```json
{
  "id": "b2b7e610-d1ba-48a1-ac99-af55b59a8e74",
  "attachments": [],
  "createdAt": "2026-10-22T23:40:37.319Z",
  "updatedAt": "2026-10-22T23:40:37.261Z",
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
착수. `feature/app-1377-account-workspace-deletion` 브랜치(PRO-69 3단계 server 묶음)에서 진행합니다. deletion-plan 조회, DELETE /v1/users/me(문구·재로그인 증명·워크스페이스별 선택·사유), 나가기 이름 검사, PostHog account_deleted.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1381",
  "uuid": "c903f7d0-e0c4-4b7d-b8a2-70ae37acdb92",
  "title": "계정 탈퇴 API — 워크스페이스별 나가기 · 관리자 넘기기 · 삭제",
  "projectMilestone": {
    "id": "ce7c107b-ce6a-4071-b8ac-edb9d3c52c16",
    "name": "3 · 삭제 기능"
  },
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-1381/계정-탈퇴-api-워크스페이스별-나가기-관리자-넘기기-삭제",
  "gitBranchName": "feature/app-1381-계정-탈퇴-api-워크스페이스별-나가기",
  "createdAt": "2026-10-22T12:04:20.954Z",
  "updatedAt": "2026-10-23T01:08:16.532Z",
  "archivedAt": null,
  "completedAt": "2026-10-23T01:08:16.506Z",
  "startedAt": "2026-10-22T23:40:24.748Z",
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
      "startedAt": "2026-10-22T12:04:20.954Z",
      "endedAt": "2026-10-22T23:40:24.764Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-22T23:40:24.764Z",
      "endedAt": "2026-10-23T01:08:16.525Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-23T01:08:16.525Z",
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
        "id": "APP-1383",
        "title": "계정 탈퇴 · 워크스페이스 삭제 화면과 삭제 뒤 착지"
      },
      {
        "id": "APP-1382",
        "title": "탈퇴 사용자 개인 데이터 정리와 남길 기록 — USER_DELETED 처리 · 로그인 기록 3개월"
      }
    ],
    "blockedBy": [
      {
        "id": "APP-1378",
        "title": "탈퇴·삭제 즉시 접근 차단 — 토큰·세션 무효화 한 곳 · 실시간 연결 종료 · Google 재로그인 확인"
      },
      {
        "id": "APP-1380",
        "title": "워크스페이스 삭제 — 삭제 상태 기계 · 비동기 삭제 · 삭제 API · 초대 수락 락"
      },
      {
        "id": "APP-1377",
        "title": "노트 삭제 관리자 전용과 탈퇴자 메일 수신 제외"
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
  "id": "APP-1381",
  "uuid": "c903f7d0-e0c4-4b7d-b8a2-70ae37acdb92",
  "title": "계정 탈퇴 API — 워크스페이스별 나가기 · 관리자 넘기기 · 삭제",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "status": "Done",
  "statusType": "completed",
  "project": "[PRO-69] 데이터 보관 최소화와 계정·워크스페이스 삭제",
  "projectId": "d41297f4-3033-4d2e-a03f-a2232aa2fa54",
  "parentId": null,
  "createdAt": "2026-10-22T12:04:20.954Z",
  "updatedAt": "2026-10-23T01:08:16.532Z",
  "url": "https://linear.app/minswon/issue/APP-1381/계정-탈퇴-api-워크스페이스별-나가기-관리자-넘기기-삭제"
}
```
