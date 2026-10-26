# APP-1421 — 삭제 흐름 감사 후속 — 웹

갱신: 2026-10-26


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1421](https://linear.app/minswon/issue/APP-1421/삭제-흐름-감사-후속-웹). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
삭제 흐름 감사에서 나온 웹 후속 묶음(heymoa-web).

* 프로젝트 삭제 메뉴를 ADMIN에게만 보이고, 실패를 코드로 나눈다(PROJECT_HAS_NOTES·403·404). 404는 이미 지워진 것으로 보고 성공 처리
* 프로젝트 삭제 확인창: 되돌릴 수 없음·노트가 있으면 삭제 불가·이 프로젝트에서 나눈 대화도 삭제. 노트가 있으면 버튼을 미리 잠근다
* 탈퇴 안내: 지워지는 것에 모든 워크스페이스의 내 에이전트 대화, 남는 것에 이미 외부 도구로 보낸 내용과 보낸 메일. 워크스페이스 삭제 확인창에도 같은 한 줄
* 워크스페이스 접근 상실 토스트를 중립 문구로
* 탈퇴 성공 시 이 브라우저의 시작 안내 키와 녹음 조각 저장소(IndexedDB)를 한 곳에서 지운다
* 유일 관리자의 나가기를 확인창 전에 인라인 안내로 막는다
* 나가기 확인창의 워크스페이스 이름 로딩·실패 표시
* 탈퇴 완료 토스트를 messages(ko/en)로
* membership.changed 수신 시 그 워크스페이스 상세를 다시 읽어 기존 gone 경로로 보낸다
* 나가기 녹음 중 잠금 확인(서버가 409를 낼 예정)
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1421",
  "uuid": "659e66a7-96bc-4ae8-beab-e4be38507abe",
  "title": "삭제 흐름 감사 후속 — 웹",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1421/삭제-흐름-감사-후속-웹",
  "gitBranchName": "feature/app-1421-삭제-흐름-감사-후속-웹",
  "createdAt": "2026-10-24T07:20:46.023Z",
  "updatedAt": "2026-10-24T13:47:01.104Z",
  "archivedAt": null,
  "completedAt": "2026-10-24T13:47:01.084Z",
  "startedAt": null,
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
      "startedAt": "2026-10-24T07:20:46.023Z",
      "endedAt": "2026-10-24T13:47:01.099Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-24T13:47:01.099Z",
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


댓글 없음.
