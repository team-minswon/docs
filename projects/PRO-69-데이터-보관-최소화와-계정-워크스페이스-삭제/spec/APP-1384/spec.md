# APP-1384 — 노트 삭제 관리자 전용 표시

갱신: 2026-11-14

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1384/노트-삭제-관리자-전용-표시)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

노트 삭제 메뉴가 멤버 누구에게나 보인다. 이 이슈가 끝나면 노트 삭제는 관리자에게만 보인다. 나가거나 탈퇴한 사람은 지난 기록에서 지금처럼 `users.name`으로 보이고 새 표시를 더하지 않는다.

## 하는 것

- [ ] 노트 삭제 메뉴·확인창을 ADMIN에게만 보인다(server 403보다 먼저 배포)
- [ ] 도움말의 「분석이 끝난 회의는 삭제할 수 없어요」 문장을 실제 동작으로 고친다

## 안 하는 것

* 탈퇴·워크스페이스 삭제 화면: <issue id="d3743538-0043-4bc0-a2a0-ca40ebbc8d2a" label="APP-1383" href="https://linear.app/minswon/issue/APP-1383/%EA%B3%84%EC%A0%95-%ED%83%88%ED%87%B4-%EC%9B%8C%ED%81%AC%EC%8A%A4%ED%8E%98%EC%9D%B4%EC%8A%A4-%EC%82%AD%EC%A0%9C-%ED%99%94%EB%A9%B4%EA%B3%BC-%EC%82%AD%EC%A0%9C-%EB%92%A4-%EC%B0%A9%EC%A7%80" />
* 처리방침: <issue id="9e40c091-80f0-43e1-9d82-5cf363d0de46" label="APP-1385" href="https://linear.app/minswon/issue/APP-1385/%EC%B2%98%EB%A6%AC%EB%B0%A9%EC%B9%A8-%EC%95%BD%EA%B4%80-%EB%8F%84%EC%9B%80%EB%A7%90-%EB%8B%A4%EC%8B%9C-%EC%93%B0%EA%B8%B0%EC%99%80-%EC%9D%B4%EC%9A%A9-%ED%86%B5%EA%B3%84-%EB%B3%B4%EB%82%B4%EA%B8%B0-%EC%A0%9C%EA%B1%B0" />
* 나간·탈퇴한 사람의 새 표시(「(탈퇴)」·「나감」): 하지 않는다. 참석자 칸의 「워크스페이스에 없음」은 그대로

## 완료 기준

- [ ] MEMBER로 로그인하면 노트 삭제 메뉴가 없다
- [ ] `pnpm test:run && pnpm verify`가 통과한다

---

* 선행: 없음(서버 403은 <issue id="f789f76d-f637-41fb-9f97-40c64139b315" label="APP-1377" href="https://linear.app/minswon/issue/APP-1377/활성-멤버-공용-필터와-노트-삭제-관리자-전용" />이 이 이슈 배포 뒤 켠다)
* 후속: 없음
* PRD: docs `projects/PRO-69-데이터-보관-최소화와-계정-워크스페이스-삭제/prd.md`

Source: PRO-69-I13 · docs `projects/PRO-69-데이터-보관-최소화와-계정-워크스페이스-삭제/docs/issues/PRO-69-I13-web-admin-note-delete.md` @ `923abe24`
```

### Linear 댓글 원문

#### 댓글 4d6ce25f-308f-414b-a7b9-e79f8ee8e725

```json
{
  "id": "4d6ce25f-308f-414b-a7b9-e79f8ee8e725",
  "attachments": [],
  "createdAt": "2026-10-23T00:08:16.978Z",
  "updatedAt": "2026-10-23T00:08:16.922Z",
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
머지: 로컬 dev `1436d032` (push 안 함, 운영 미반영)

**된 것**
- 노트 목록 행 메뉴의 「삭제」와 노트 화면의 노트 메뉴를 ADMIN에게만 보입니다(`lib/workspace/use-is-workspace-admin.ts`, 워크스페이스 조회의 `role`). 역할을 모르는 동안은 숨깁니다. vitest로 MEMBER에게 메뉴가 없는 것을 확인했습니다
- 도움말(ko·en)의 「분석이 끝난/확정한 회의는 삭제할 수 없어요」를 실제 동작(관리자만, 분석 중에는 끝난 뒤에, 기록 중이면 기록도 끝남)으로 고쳤고, 없어진 「기록 중인 회의는 삭제할 수 없습니다」 문제 항목을 뺐습니다

**안 된 것**
- server 403(APP-1377)은 이 변경이 배포된 뒤 켭니다

**설계와 달라진 것**
- 없습니다
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1384",
  "uuid": "90b241e0-bfed-409b-a459-d196ab7dfd40",
  "title": "노트 삭제 관리자 전용 표시",
  "projectMilestone": {
    "id": "ce7c107b-ce6a-4071-b8ac-edb9d3c52c16",
    "name": "3 · 삭제 기능"
  },
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-1384/노트-삭제-관리자-전용-표시",
  "gitBranchName": "feature/app-1384-노트-삭제-관리자-전용-표시",
  "createdAt": "2026-10-22T12:04:27.797Z",
  "updatedAt": "2026-10-23T00:08:15.389Z",
  "archivedAt": null,
  "completedAt": "2026-10-23T00:08:15.359Z",
  "startedAt": "2026-10-22T23:42:33.769Z",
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
    "Improvement"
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
      "startedAt": "2026-10-22T12:04:27.797Z",
      "endedAt": "2026-10-22T23:42:33.797Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-22T23:42:33.797Z",
      "endedAt": "2026-10-23T00:08:15.382Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-23T00:08:15.382Z",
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
    "relatedTo": [
      {
        "id": "APP-1377",
        "title": "노트 삭제 관리자 전용과 탈퇴자 메일 수신 제외"
      },
      {
        "id": "APP-1385",
        "title": "처리방침 · 약관 · 도움말 다시 쓰기와 「이용 통계 보내기」 제거"
      },
      {
        "id": "APP-1383",
        "title": "계정 탈퇴 · 워크스페이스 삭제 화면과 삭제 뒤 착지"
      }
    ],
    "duplicateOf": null
  }
}
```

### 선정 당시 프로젝트·상위 이슈

```json
{
  "id": "APP-1384",
  "uuid": "90b241e0-bfed-409b-a459-d196ab7dfd40",
  "title": "노트 삭제 관리자 전용 표시",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "status": "Done",
  "statusType": "completed",
  "project": "[PRO-69] 데이터 보관 최소화와 계정·워크스페이스 삭제",
  "projectId": "d41297f4-3033-4d2e-a03f-a2232aa2fa54",
  "parentId": null,
  "createdAt": "2026-10-22T12:04:27.797Z",
  "updatedAt": "2026-10-23T00:08:15.389Z",
  "url": "https://linear.app/minswon/issue/APP-1384/노트-삭제-관리자-전용-표시"
}
```
