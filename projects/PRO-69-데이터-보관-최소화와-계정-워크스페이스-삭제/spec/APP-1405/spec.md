# APP-1405 — 계정 탈퇴가 일어나도 운영 Slack 에 알림이 오지 않는다

갱신: 2026-10-26


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1405](https://linear.app/minswon/issue/APP-1405/계정-탈퇴가-일어나도-운영-slack-에-알림이-오지-않는다). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
## 현상

신규 가입은 Grafana 알림 규칙(`|= "신규 가입 완료"`)으로 Slack 에 오지만 계정 탈퇴는 오지 않는다. 지금 탈퇴 로그는 `계정 탈퇴 완료: userId, deletedWorkspaces, leftWorkspaces, transferredWorkspaces, reasonCode` 다.

## 할 일

* 탈퇴 성공 시 INFO 한 줄을 `회원 탈퇴 완료: userId={}, reasonCode={}, accountAgeDays={}, deletedWorkspaces={}, leftWorkspaces={}, hasDetail={}` 꼴로 맞춘다. 이름·이메일·자유 입력 사유 본문은 싣지 않고 자유 입력 유무만 `hasDetail`
* 기존 문구(`계정 탈퇴 완료`)에 기대는 대시보드·알림이 있는지 먼저 확인
* `harness/rules/logging.md` 「운영 대시보드·알림이 의존하는 로그」 표에 한 줄
* Grafana Cloud 알림 규칙을 「신규 가입」 규칙을 복제해 만든다(같은 연락처·채널, LogQL `|= "회원 탈퇴 완료"`, 메시지에 사유·가입 후 일수·삭제/나간 워크스페이스 수)
* <issue id="cf17adfb-12bb-4417-9535-be78b9b4aff2" href="https://linear.app/minswon/issue/APP-1404/문의-답변-메일에-답변-내용이-없어-메일만으로는-답을-볼-수-없다">APP-1404</issue> 와 같은 PR·같은 운영 배포. 배포 뒤 규칙 상태 Normal 확인
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1405",
  "uuid": "d48c760b-7cf0-495d-8add-cc98ca05d3e0",
  "title": "계정 탈퇴가 일어나도 운영 Slack 에 알림이 오지 않는다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1405/계정-탈퇴가-일어나도-운영-slack-에-알림이-오지-않는다",
  "gitBranchName": "feature/app-1405-계정-탈퇴가-일어나도-운영-slack-에-알림이-오지",
  "createdAt": "2026-10-23T03:03:18.983Z",
  "updatedAt": "2026-10-23T03:46:08.925Z",
  "archivedAt": null,
  "completedAt": "2026-10-23T03:46:08.895Z",
  "startedAt": "2026-10-23T03:03:19.093Z",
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
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-23T03:03:18.983Z",
      "endedAt": "2026-10-23T03:46:08.918Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-23T03:46:08.918Z",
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
        "id": "APP-1404",
        "title": "문의 답변 메일에 답변 내용이 없어 메일만으로는 답을 볼 수 없다"
      }
    ],
    "duplicateOf": null
  },
  "projectSnapshot": {
    "id": "P-APP-77",
    "uuid": "d41297f4-3033-4d2e-a03f-a2232aa2fa54",
    "name": "[PRO-69] 데이터 보관 최소화와 계정·워크스페이스 삭제",
    "status": {
      "id": "ec53fb0d-6101-4681-a6dc-d6b80eb59fba",
      "name": "Backlog",
      "type": "backlog"
    },
    "completedAt": null,
    "url": "https://linear.app/minswon/project/pro-69-데이터-보관-최소화와-계정워크스페이스-삭제-99a804703f9e"
  }
}
```


### 댓글



#### b2f80f30-4d84-4b78-9ccb-13bc780228e2


```json
{
  "id": "b2f80f30-4d84-4b78-9ccb-13bc780228e2",
  "attachments": [],
  "createdAt": "2026-10-23T03:46:04.902Z",
  "updatedAt": "2026-10-23T03:46:04.883Z",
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
완료. server PR #525 병합 → 운영 배포 359510f9.

- 로그: `회원 탈퇴 완료: userId, reasonCode, accountAgeDays, deletedWorkspaces, leftWorkspaces, transferredWorkspaces, hasDetail`(이름·이메일·자유 입력 본문 없음). 요청 꼴에 `transferredWorkspaces`(관리자를 넘긴 수)를 남겼다 — 빼면 그 정보가 사라져서
- 옛 문구 `계정 탈퇴 완료` 에 기대는 대시보드(heymoa 4개)·알림 규칙 없음을 확인 후 변경. logging 규칙 표에 한 줄
- Grafana 규칙 `heymoa 회원 탈퇴`(uid cg221dnfxsa9sa): 신규 가입 규칙 복제(같은 연락처 IRM - heymoa-ai-error-logs, 같은 그룹), 메시지에 한국어 사유 라벨·자유 입력 유무·가입 후 일수·삭제/나감/넘김 수. 배포 뒤 상태 Normal·health ok
- 실제 탈퇴 줄로 메시지를 본 적은 아직 없음(첫 탈퇴 때 확인)
```
