# APP-1434 — 노트 화면의 회의 길이·녹음 시계·근거 시각을 한 원천(회의 축)으로 맞추기

갱신: 2026-10-26


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1434](https://linear.app/minswon/issue/APP-1434/노트-화면의-회의-길이녹음-시계근거-시각을-한-원천회의-축으로-맞추기). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
서버가 <issue id="c5a1ab4b-141b-4207-baa0-525fcfe1fa8c" href="https://linear.app/minswon/issue/APP-1432/노트-회의-길이가-미시작-세션진행-중-세션에서-0이-되고-전사-durationms와-노트-recordeddurationms가">APP-1432</issue>에서 전사 `recording.durationMs`와 노트 `recordedDurationMs`를 같은 회의 축 끝(`MeetingAxis.lengthMs`)으로 맞췄습니다. 웹은 아직 같은 개념을 여러 원천에서 읽고 있어 화면마다 수가 다르게 보입니다.

## 증상과 고칠 것

1. **회의 길이**: 머리글은 `recordedDurationMs`, 화자 패널·검토 칩·회의록은 `meetingLengthOf`, 스크립트 복사본은 `durationMs` 원값을 읽어 「기록 31분」「회의 33분」「기록 30분」처럼 서로 다르게 보입니다. → `meetingLengthOf` 하나로 모읍니다(서버 값이 원천이고, 발화·공백(`gaps`·`transcriptGaps`) 끝까지 늘리는 보호는 유지합니다).
2. **요약 근거 시각**: `evidence.startedAtMs`는 세션 기준이어서, 재개한 회의에서는 근거에 「02:10」이 적혀 있는데 눌러서 도착한 줄은 「32:10」입니다. → `segmentId`로 찾은 스크립트 줄의 시각으로 적고, 줄을 못 찾으면 시각을 적지 않습니다.
3. **녹음 시계**: 녹음 독·툴바·트레이 시계가 클라이언트 1초 tick을 쌓아서 재개하면 0으로 돌아가고, 백그라운드 탭에서는 실제보다 늦습니다. → 계약대로 `recordedDurationMs` 위에서 `activeSessionStartedAt`부터 셉니다.
4. **벽시계 시간대**: 일시정지 줄만 기기 시간대(`getHours`)로 적힙니다. → `formatAppDate`(Asia/Seoul)로 바꿉니다.
5. **주제 범위 끝**: 「12:00–20:00」의 끝이 마지막 근거 발화의 시작으로 적힙니다. → 그 발화가 끝나는 시각으로 적습니다.

추가: 화자 띠 이동 계측 `speaker_timeline_jumped {workspace_id, surface: dock|panel, via: strip|step}`.

제외: 웹 zod optional 차이, 낡은 주석 일괄 정리(건드린 파일의 주석만 고칩니다).
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1434",
  "uuid": "938fff0e-9302-49c3-bd83-3a75ffb2f0ed",
  "title": "노트 화면의 회의 길이·녹음 시계·근거 시각을 한 원천(회의 축)으로 맞추기",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1434/노트-화면의-회의-길이녹음-시계근거-시각을-한-원천회의-축으로-맞추기",
  "gitBranchName": "feature/app-1434-노트-화면의-회의-길이녹음-시계근거-시각을-한",
  "createdAt": "2026-10-24T14:45:21.992Z",
  "updatedAt": "2026-10-24T16:22:07.292Z",
  "archivedAt": null,
  "completedAt": "2026-10-24T16:22:07.267Z",
  "startedAt": "2026-10-24T14:45:22.078Z",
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
    "Bug"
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
      "startedAt": "2026-10-24T14:45:21.992Z",
      "endedAt": "2026-10-24T16:22:07.286Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-24T16:22:07.286Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "41437c18-1da5-4b1c-8206-958bf0fc96c5",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1429",
        "title": "화자 도크·패널 띠의 막대를 눌러도 그 발화가 아니라 몇 분 뒤 발화로 가는 문제"
      },
      {
        "id": "APP-1427",
        "title": "화자 도크·패널 띠의 뒤쪽 구간을 눌러도 앞쪽 발화로 이동하는 문제"
      },
      {
        "id": "APP-1432",
        "title": "노트 회의 길이가 미시작 세션·진행 중 세션에서 0이 되고, 전사 durationMs와 노트 recordedDurationMs가 서로 다른 규칙으로 계산된다"
      }
    ],
    "duplicateOf": null
  },
  "projectSnapshot": null
}
```


### 댓글


댓글 없음.
