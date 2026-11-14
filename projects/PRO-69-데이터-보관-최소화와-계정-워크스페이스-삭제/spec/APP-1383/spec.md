# APP-1383 — 계정 탈퇴 · 워크스페이스 삭제 화면과 삭제 뒤 착지

갱신: 2026-11-14

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1383/계정-탈퇴-워크스페이스-삭제-화면과-삭제-뒤-착지)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

설정 > 내 계정에는 이메일·이름·이용 통계 토글뿐이고 탈퇴 자리가 없다. 설정 > 일반에 워크스페이스 삭제 자리도 없다. 탈퇴한 사람의 다른 기기·옛 탭, 삭제된 워크스페이스의 멤버가 어디로 가는지 정해져 있지 않고, 데스크톱은 같은 쿠키 저장소를 쓴다. 이 이슈가 끝나면 사용자가 화면에서 탈퇴와 워크스페이스 삭제를 끝내고, 남은 기기는 반복 요청 없이 로그인 화면이나 남은 워크스페이스로 간다.

## 하는 것

- [ ] 설정 > 내 계정 맨 아래 「계정 삭제」 구역: 서버가 계산한 워크스페이스별 처리 목록, 유일 관리자 워크스페이스의 「관리자 넘기기(기본 가장 오래된 멤버, 변경 가능) / 워크스페이스 삭제」 선택
- [ ] 지워지는 것·남는 것(팀 워크스페이스의 지난 회의 기록 속 이름과 발화, 문의 기록, 백업 최대 7일, PostHog 1년) 문장
- [ ] 탈퇴 사유 선택(하나, 건너뛸 수 있음): 필요한 기능이 없음 / 보안·데이터가 걱정됨 / 전사·정리 품질 / 다른 서비스를 씀 / 자주 쓰지 않음 / 기타(자유 입력, 선택). 기타를 고르면 자유 입력 칸(최대 500자 제안, 「개인정보를 적지 마세요」 안내). 「사유는 개인을 알 수 없게 통계로만 남습니다」 한 줄
- [ ] 「회원 탈퇴」를 정확히 입력해야 실행 버튼이 켜진다 → Google 재로그인 → 요청(문구·사유를 본문에) → 로그아웃된 완료 화면
- [ ] 설정 > 일반 맨 아래 「워크스페이스 삭제」 구역(ADMIN에게만): 지워지는 것 요약, 워크스페이스 이름을 정확히 입력해야 버튼이 켜진다 → Google 재로그인 → 요청(이름을 본문에) → 남은 워크스페이스로, 없으면 새 워크스페이스 만들기로 이동
- [ ] 기존 워크스페이스 나가기(설정 > 멤버 `LeaveWorkspaceSection`): 지금은 확인 창의 「나가기」만 누르면 본문 없이 `DELETE /v1/workspaces/{id}/members/me`를 보낸다. 확인 창에 워크스페이스 이름 입력 칸을 더해 이름이 맞을 때만 「나가기」를 켜고, 이름을 요청 본문에 싣는다. 녹음 중 잠금·409 지속 문구는 그대로. server 검사(<issue id="c903f7d0-e0c4-4b7d-b8a2-70ae37acdb92" label="APP-1381" href="https://linear.app/minswon/issue/APP-1381/%EA%B3%84%EC%A0%95-%ED%83%88%ED%87%B4-api-%EC%9B%8C%ED%81%AC%EC%8A%A4%ED%8E%98%EC%9D%B4%EC%8A%A4%EB%B3%84-%EB%82%98%EA%B0%80%EA%B8%B0-%EA%B4%80%EB%A6%AC%EC%9E%90-%EB%84%98%EA%B8%B0%EA%B8%B0-%EC%82%AD%EC%A0%9C" />)보다 먼저 배포한다
- [ ] 녹음 중·선택 불일치·증명 만료 등 거절 사유를 화면 안 지속 문구로
- [ ] 401은 로그인 화면으로, 삭제된 워크스페이스(404)는 남은 워크스페이스 또는 새로 만들기로 보낸다. 데스크톱 앱의 회의 감지·백그라운드 호출이 401·404에서 재시도하지 않고 멈춘다(회의 자동 시작 팝업 금지)
- [ ] 문자열은 국제화 키로

## 안 하는 것

* 노트 삭제 관리자 전용 표시: <issue id="90b241e0-bfed-409b-a459-d196ab7dfd40" label="APP-1384" href="https://linear.app/minswon/issue/APP-1384" />
* 지난 기록 속 나간·탈퇴한 사람의 새 표시: 하지 않는다(이름은 `users.name`, 기존 「워크스페이스에 없음」 그대로)
* 처리방침: <issue id="9e40c091-80f0-43e1-9d82-5cf363d0de46" label="APP-1385" href="https://linear.app/minswon/issue/APP-1385/%EC%B2%98%EB%A6%AC%EB%B0%A9%EC%B9%A8-%EC%95%BD%EA%B4%80-%EB%8F%84%EC%9B%80%EB%A7%90-%EB%8B%A4%EC%8B%9C-%EC%93%B0%EA%B8%B0%EC%99%80-%EC%9D%B4%EC%9A%A9-%ED%86%B5%EA%B3%84-%EB%B3%B4%EB%82%B4%EA%B8%B0-%EC%A0%9C%EA%B1%B0" />

## 완료 기준

- [ ] lab에서 네 가지 처리를 섞어 탈퇴가 끝나고 완료 화면이 보인다
- [ ] lab에서 관리자가 워크스페이스 삭제를 끝내고 이동한다. MEMBER에게는 구역이 없다
- [ ] 세 확인 창 모두 입력이 틀리면 버튼이 꺼져 있다(테스트). 나가기가 이름을 본문에 싣는다
- [ ] 탈퇴 사유를 고르지 않아도 탈퇴할 수 있고, 고르면 요청 본문에 사유 코드가 실린다(테스트)
- [ ] 탈퇴 뒤 다른 브라우저·데스크톱이 로그인 화면으로 가고 반복 요청이 없다
- [ ] `pnpm test:run && pnpm verify`가 통과한다

---

* 선행: <issue id="5ec3f116-a073-49c1-9946-273d225cafe5" label="APP-1380" href="https://linear.app/minswon/issue/APP-1380/워크스페이스-삭제-삭제-상태-기계-비동기-삭제-삭제-api-초대-수락-락" />, <issue id="c903f7d0-e0c4-4b7d-b8a2-70ae37acdb92" label="APP-1381" href="https://linear.app/minswon/issue/APP-1381/계정-탈퇴-api-워크스페이스별-나가기-관리자-넘기기-삭제" />
* 후속: 없음
* PRD: docs `projects/PRO-69-데이터-보관-최소화와-계정-워크스페이스-삭제/prd.md`

Source: PRO-69-I12 · docs `projects/PRO-69-데이터-보관-최소화와-계정-워크스페이스-삭제/docs/issues/PRO-69-I12-web-deletion-screens.md` @ `923abe24`
```

### Linear 댓글 원문

#### 댓글 c4a4a2ce-421f-4049-9d6d-0fa3c4cb7f8f

```json
{
  "id": "c4a4a2ce-421f-4049-9d6d-0fa3c4cb7f8f",
  "attachments": [],
  "createdAt": "2026-10-23T01:50:31.130Z",
  "updatedAt": "2026-10-23T01:50:30.897Z",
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
web 마무리 — 로컬 dev 반영 끝, 아직 운영에 안 나갔습니다(push 하지 않았습니다).

- d6dd142a: openapi3.yml 을 확정된 server 계약(docs 956a3824)으로 맞추고 orval 을 재생성했습니다. 손으로 쓴 계약 deletion-api.ts 는 생성 클라이언트 위의 얇은 어댑터로 줄였습니다. RECORDING_IN_PROGRESS 는 서버 문구를 그대로 보여 줍니다.
- 6f65a20c: 2026-10-23 결정에 따라 Google 재로그인을 뺐습니다. 재로그인 창, /auth/reauth, lib/auth/reauth, /account-deleted 를 지웠습니다. 탈퇴가 끝나면 홈(/)으로 가서 「계정을 삭제했습니다.」 토스트를 띄웁니다. 대화상자는 사유 → 처리 → 입력 순서입니다. 계약은 docs 1fe1dc15 를 따릅니다.
- 1e197734: 도움말(한·영)에서 「Google로 다시 로그인」 문장을 뺐습니다.
- 확인: test:run·lint·typecheck·build 통과, e2e account-deletion·notification·i18n·landing·noindex 통과(i18n 2건은 병렬 실행에서만 흔들림, 혼자 돌리면 통과)
- server 짝: heymoa-server #524(19eecbf9a)
```

#### 댓글 e2e04c07-5901-4804-86f5-4a4649a45b22

```json
{
  "id": "e2e04c07-5901-4804-86f5-4a4649a45b22",
  "attachments": [],
  "createdAt": "2026-10-23T00:08:23.301Z",
  "updatedAt": "2026-10-23T00:08:23.267Z",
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
화면 머지: 로컬 dev `0caaa397` (push 안 함). 계약 맞춤이 남아 In Progress로 둡니다.

**된 것**
- 설정 > 내 계정 「계정 삭제」 창: 워크스페이스별 처리(삭제/나가기/관리자 넘기기·삭제), 지워지는 것·남는 것, 탈퇴 사유(하나, 건너뛸 수 있음, 기타 500자), 「회원 탈퇴」 입력 → Google 재로그인 새 창 → 요청 → `/account-deleted`
- 설정 > 일반 「워크스페이스 삭제」(ADMIN만), 멤버 탭 나가기 확인 창의 이름 입력(본문 `workspaceName`)
- 녹음 중 차단·거절 사유 창 안 문구, MSW 목, vitest·e2e(`e2e/account-deletion.spec.ts`)

**막힌 것·우회 (④)**
- server 계약이 아직 없어 docs contract 제안 경로로 임시 손 계약(`lib/account/deletion-api.ts`)을 썼습니다. server openapi가 나오면 `openapi3.yml`·orval로 바꿉니다
- 재로그인 증명 방식은 server spec 전 가정입니다(`lib/auth/reauth.ts`: authorize에 `reauth=<목적>`, 돌아오는 곳 `/auth/reauth`, 증명은 쿠키 또는 `proof` 쿼리)

**안 된 것**
- 401·404 뒤 데스크톱 백그라운드 호출 멈춤 확인, lab 확인
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1383",
  "uuid": "d3743538-0043-4bc0-a2a0-ca40ebbc8d2a",
  "title": "계정 탈퇴 · 워크스페이스 삭제 화면과 삭제 뒤 착지",
  "projectMilestone": {
    "id": "ce7c107b-ce6a-4071-b8ac-edb9d3c52c16",
    "name": "3 · 삭제 기능"
  },
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-1383/계정-탈퇴-워크스페이스-삭제-화면과-삭제-뒤-착지",
  "gitBranchName": "feature/app-1383-계정-탈퇴-워크스페이스-삭제-화면과",
  "createdAt": "2026-10-22T12:04:25.341Z",
  "updatedAt": "2026-10-23T01:50:42.183Z",
  "archivedAt": null,
  "completedAt": "2026-10-23T01:50:42.141Z",
  "startedAt": "2026-10-22T23:42:31.341Z",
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
      "startedAt": "2026-10-22T12:04:25.341Z",
      "endedAt": "2026-10-22T23:42:31.368Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-22T23:42:31.368Z",
      "endedAt": "2026-10-23T01:50:42.166Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-23T01:50:42.166Z",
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
    "blockedBy": [
      {
        "id": "APP-1380",
        "title": "워크스페이스 삭제 — 삭제 상태 기계 · 비동기 삭제 · 삭제 API · 초대 수락 락"
      },
      {
        "id": "APP-1381",
        "title": "계정 탈퇴 API — 워크스페이스별 나가기 · 관리자 넘기기 · 삭제"
      }
    ],
    "relatedTo": [
      {
        "id": "APP-1385",
        "title": "처리방침 · 약관 · 도움말 다시 쓰기와 「이용 통계 보내기」 제거"
      },
      {
        "id": "APP-1384",
        "title": "노트 삭제 관리자 전용 표시"
      },
      {
        "id": "APP-1378",
        "title": "탈퇴·삭제 즉시 접근 차단 — 토큰·세션 무효화 한 곳 · 실시간 연결 종료 · Google 재로그인 확인"
      }
    ],
    "duplicateOf": null
  }
}
```

### 선정 당시 프로젝트·상위 이슈

```json
{
  "id": "APP-1383",
  "uuid": "d3743538-0043-4bc0-a2a0-ca40ebbc8d2a",
  "title": "계정 탈퇴 · 워크스페이스 삭제 화면과 삭제 뒤 착지",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "status": "Done",
  "statusType": "completed",
  "project": "[PRO-69] 데이터 보관 최소화와 계정·워크스페이스 삭제",
  "projectId": "d41297f4-3033-4d2e-a03f-a2232aa2fa54",
  "parentId": null,
  "createdAt": "2026-10-22T12:04:25.341Z",
  "updatedAt": "2026-10-23T01:50:42.183Z",
  "url": "https://linear.app/minswon/issue/APP-1383/계정-탈퇴-워크스페이스-삭제-화면과-삭제-뒤-착지"
}
```
