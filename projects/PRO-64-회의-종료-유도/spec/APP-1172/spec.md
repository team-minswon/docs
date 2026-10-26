# 중지 직후 종료 안내 말풍선과 종료 전 요약 탭 안내

- 이슈: [APP-1172](https://linear.app/minswon/issue/APP-1172)
- 프로젝트: [PRO-64 회의 종료 유도](../../prd.md)
- 영향받는 서비스: heymoa-web
- 계약 변경: 없음

## 무엇이 문제인가

PRD 의 「왜 지금」과 같다.

## 이렇게 만들었다

- `MeetingControls` 가 노트 상태가 기록 중에서 중지됨으로 **바뀐 순간**만 감지한다(이전 상태를 렌더 중 상태로 들고 비교). 이미 중지된 노트를 열면 안 뜬다.
- 말풍선은 15초 뒤 접히고(`NUDGE_MS`) 「다시 보지 않기」는 사용자 표시로 기억한다(PRO-63).
- 종료 전 요약 탭은 `PreEndGuide` 가 그리고 `ReviewTab` 이 종료 전에만 그 컴포넌트를 쓴다. 참여자가 한 명이면 참여자 추가 안내를 보인다.
- 안내 문구가 말하는 사실은 확인한 것만이다(PRD).


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1172](https://linear.app/minswon/issue/APP-1172/회의를-중지한-뒤-종료로-이어지지-않습니다-종료-안내-말풍선과-종료-전-요약-탭-안내가-없습니다). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
## 현상

운영 로그에서 회의를 중지만 하고 종료하지 않는 사용자가 많습니다(10/18 H J·상어·엄현준). 종료하지 않으면 화자 분리·요약·검토가 생기지 않는데, 중지한 뒤에는 「회의 종료」가 무엇을 해 주는지 알 길이 없습니다. 요약 탭도 종료 전에는 한 줄짜리 문구뿐입니다.

## 할 일

* 중지한 **직후**(이 화면에서 기록 중 → 중지됨으로 바뀐 순간) 「회의 종료」 버튼 아래에 말풍선을 띄웁니다. 15초 뒤 접히고(카운트다운 막대), 버튼은 「나중에」(왼쪽)·「지금 종료」(오른쪽), 작은 「다시 보지 않기」(localStorage)입니다
* 중지됨일 때 「회의 종료」 버튼은 채워진 주 버튼이 되고 테두리가 세 번 번집니다. 기록 중(막힌 상태)은 지금 그대로입니다
* 종료 전 요약 탭에 「회의를 종료하면 만들어지는 것」(요약·화자 분리·검토 후 확정), 참여자가 1명이면 추가 안내, 「회의 종료」 버튼, 종료 뒤에는 이어서 녹음할 수 없다는 안내를 보여줍니다

## 확인한 것

* 종료 후 이어서 녹음 불가: 서버 StartTranscriptionSessionService 가 ENDED 면 MeetingAlreadyEndedException
* 분석 소요: 운영 로그상 종료 후 10\~30초에 검토본 저장 → 문구는 「1분 안에」

## 하는 일 아닌 것

요약 탭 점 표시, 하단 상시 막대, 서버 변경.
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1172",
  "uuid": "7d44f426-b246-4ca2-a41c-c04e7f02007c",
  "title": "회의를 중지한 뒤 종료로 이어지지 않습니다 — 종료 안내 말풍선과 종료 전 요약 탭 안내가 없습니다",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1172/회의를-중지한-뒤-종료로-이어지지-않습니다-종료-안내-말풍선과-종료-전-요약-탭-안내가-없습니다",
  "gitBranchName": "feature/app-1172-회의를-중지한-뒤-종료로-이어지지-않습니다-종료-안내",
  "createdAt": "2026-10-18T03:38:12.379Z",
  "updatedAt": "2026-10-19T09:48:34.078Z",
  "archivedAt": null,
  "completedAt": "2026-10-18T03:42:42.890Z",
  "startedAt": "2026-10-18T03:38:12.429Z",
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
      "startedAt": "2026-10-18T03:38:12.379Z",
      "endedAt": "2026-10-18T03:42:42.906Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-18T03:42:42.906Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-64] 회의 종료 유도",
  "projectId": "9c6b5649-e0c0-4e25-8eaf-cf4924acad46",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "f09e9835-8f5f-4b1f-8fce-05bfd7f1139c",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1261",
        "title": "중지 안내 말풍선에서 회의를 종료해도 요약 탭으로 이동하지 않습니다"
      },
      {
        "id": "APP-1175",
        "title": "회의 종료 안내 말풍선의 화살표·버튼 순서·위치와 종료 전 요약 탭 안내 디자인을 다듬습니다"
      }
    ],
    "duplicateOf": null
  },
  "projectSnapshot": {
    "id": "P-APP-72",
    "uuid": "9c6b5649-e0c0-4e25-8eaf-cf4924acad46",
    "name": "[PRO-64] 회의 종료 유도",
    "status": {
      "id": "cc05a1f2-ffbc-4963-ab6d-6ed84107ae61",
      "name": "Completed",
      "type": "completed"
    },
    "completedAt": "2026-10-23T09:49:16.117Z",
    "url": "https://linear.app/minswon/project/pro-64-회의-종료-유도-1dd7cbd7a421"
  }
}
```


### 댓글



#### f25d9554-e530-400a-84f7-a6bd2a3c895f


```json
{
  "id": "f25d9554-e530-400a-84f7-a6bd2a3c895f",
  "attachments": [],
  "createdAt": "2026-10-18T03:42:41.503Z",
  "updatedAt": "2026-10-18T03:42:41.488Z",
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
머지: dev (local squash, main 은 아직)

**된 것**
- 회의 종료 안내 말풍선: 이 화면에서 기록 중 → 중지됨으로 바뀐 순간에만, 15초(카운트다운 막대), 「나중에」(왼쪽)·「지금 종료」(오른쪽)·「다시 보지 않기」(localStorage). 이미 중지된 노트를 열 때는 안 뜸
- 중지됨일 때 종료 버튼은 채워진 주 버튼 + 테두리 번짐 3회(감소된 모션 존중). 기록 중 상태는 그대로
- 종료 전 요약 탭: 종료하면 만들어지는 것 3가지(요약·화자 분리·검토 후 확정), 참여자 1명이면 추가 안내(정보 탭으로 이동), 중지됨이면 [회의 종료] 버튼과 「종료 뒤에는 이어서 녹음할 수 없어요」, 기록 중이면 중지 안내
- 전체 테스트 2528개 통과, MSW 화면(Playwright)으로 말풍선·요약 탭 확인(말풍선은 상태 전이를 흉내 낼 수 없어 마운트 시 강제로 띄워 확인)

**안 된 것**
- 실제 기록 중 → 중지됨 전이에서 말풍선이 뜨는지는 단위 테스트로만 확인(화면 시험은 못 함)
- 「공유와 질문」 단계는 종료 후에만 되는지 확인 못 해 뺌

**설계와 달라진 것**
- design.pen Dpy5O(빨간 외곽선 종료 버튼)에서 중지됨 상태만 채워진 버튼으로 바꿈(사용자 요청). 말풍선 문구는 「나중에」가 회의를 이어 하겠다는 뜻이 아니라 단순 닫기라는 전제
```
