# APP-1401 — 노트 상단바 알림 진입점(「알림 목록」 버튼·전체 화면 벨) 제거

갱신: 2026-10-26


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1401](https://linear.app/minswon/issue/APP-1401/노트-상단바-알림-진입점알림-목록-버튼전체-화면-벨-제거). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
## 배경

<issue id="7fa61c61-8954-4a13-9629-21c62d391d0a" href="https://linear.app/minswon/issue/APP-1340/사이드바-알림-모달-초대-처리-서버-필터-60초-개수-폴링">APP-1340</issue> 에서 노트 상단바에 알림 진입점(`components/notification/note-notification-entry.tsx`)을 두었다 — 알림에서 들어왔으면 「알림 목록」 버튼, 전체 화면이면 벨. 사용자 결정으로 둘 다 뺀다.

## 할 일

* `NoteNotificationEntry` 컴포넌트와 노트 패널 사용처, 더 쓰이지 않는 `fromNotification` prop 제거
* `source=notification` 은 진입 집계(`note_opened` 계열)에 계속 쓰므로 남긴다
* e2e(`e2e/notification-modal.spec.ts`)에서 진입점을 누르던 단계 정리

## 그대로 두는 것

알림 → 노트 → 브라우저 뒤로 가기는 지금처럼 모달을 다시 열지 않고 원래 화면으로 돌아간다(<issue id="487474b9-5b47-41eb-88fc-92a3674814d1" href="https://linear.app/minswon/issue/APP-1363/알림-알림-설정-뒤로-가기가-알림으로-돌아오게-알림-목록-스크롤바가-토막나는-문제-고치기">APP-1363</issue> 설계).
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1401",
  "uuid": "70323d44-72a6-407a-b557-3f335888d853",
  "title": "노트 상단바 알림 진입점(「알림 목록」 버튼·전체 화면 벨) 제거",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1401/노트-상단바-알림-진입점알림-목록-버튼전체-화면-벨-제거",
  "gitBranchName": "feature/app-1401-노트-상단바-알림-진입점「알림-목록」-버튼전체",
  "createdAt": "2026-10-23T00:58:54.383Z",
  "updatedAt": "2026-10-23T01:04:35.273Z",
  "archivedAt": null,
  "completedAt": "2026-10-23T01:04:35.251Z",
  "startedAt": "2026-10-23T00:58:54.546Z",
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
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-23T00:58:54.383Z",
      "endedAt": "2026-10-23T01:04:35.267Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-23T01:04:35.267Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-67] 알림·메일 개편과 중지 회의 후속 조치",
  "projectId": "e674d366-83d9-404f-84d9-c9182df53b11",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "41437c18-1da5-4b1c-8206-958bf0fc96c5",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1363",
        "title": "알림 → 알림 설정 → 뒤로 가기가 알림으로 돌아오게, 알림 목록 스크롤바가 토막나는 문제 고치기"
      },
      {
        "id": "APP-1340",
        "title": "사이드바 알림 모달 — 초대 처리 · 서버 필터 · 60초 개수 폴링"
      }
    ],
    "duplicateOf": null
  },
  "projectSnapshot": {
    "id": "P-APP-75",
    "uuid": "e674d366-83d9-404f-84d9-c9182df53b11",
    "name": "[PRO-67] 알림·메일 개편과 중지 회의 후속 조치",
    "status": {
      "id": "ec53fb0d-6101-4681-a6dc-d6b80eb59fba",
      "name": "Backlog",
      "type": "backlog"
    },
    "completedAt": null,
    "url": "https://linear.app/minswon/project/pro-67-알림메일-개편과-중지-회의-후속-조치-1a88112faf34"
  }
}
```


### 댓글



#### 38e21a5c-b832-4b05-8d13-1c4837f75f99


```json
{
  "id": "38e21a5c-b832-4b05-8d13-1c4837f75f99",
  "attachments": [],
  "createdAt": "2026-10-23T01:04:33.256Z",
  "updatedAt": "2026-10-23T01:04:33.238Z",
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
로컬 dev 에 squash 완료(bd507321). **push 안 함 — 아직 운영 미반영.**

- 삭제: `components/notification/note-notification-entry.tsx`, note-panel 의 사용처·`fromNotification` prop, note-view 전달. `source=notification` 은 진입 집계에 남김
- e2e: 「전체 화면 노트에서도 헤더 진입점으로…」 테스트 삭제, 검토 행 테스트의 「알림 목록으로 돌아가기」 단계 삭제
- 게이트: test:run 3103 통과 · lint 0 error · typecheck · build 통과 · e2e notification-modal/smoke/transition-geometry 통과
- 기존 실패(이번 변경과 무관, 바꾸기 전 dev 에서도 똑같이 실패): `notification-modal.spec.ts` 「카드 테두리·날짜 머리글…24px 선」 1440/1024 — 카드 오른쪽 끝이 기대보다 15px 안쪽(스크롤바 폭으로 보임)
- 뒤로 가기: 알림 → 노트 → 뒤로 가기는 모달을 다시 열지 않고 원래 화면으로 돌아감(e2e 「행을 눌러 노트로 가면 모달 쿼리가 걷혀…」 통과). 그대로 둠
```
