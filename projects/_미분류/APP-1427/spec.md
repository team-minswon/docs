# APP-1427 — 화자 도크·패널 띠의 뒤쪽 구간을 눌러도 앞쪽 발화로 이동하는 문제

갱신: 2026-10-26


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1427](https://linear.app/minswon/issue/APP-1427/화자-도크패널-띠의-뒤쪽-구간을-눌러도-앞쪽-발화로-이동하는-문제). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
## 증상

끝난 회의의 스크립트 탭에서 화자 도크(또는 화자 패널)의 띠를 누르면 엉뚱한 발화로 간다. 예: 40분대 점을 눌렀는데 9분대 발화로 이동한다.

## 원인

`NoteArchive`의 `meetingDurationMs`가 `recording.durationMs`를 우선 썼다. 띠는 `summarizeSpeakers`가 `max(녹음 길이, 마지막 발화 끝)` 축으로 그리는데, 누른 자리를 시각으로 되짚을 때는 녹음 길이만 쓴다. 녹음 길이가 발화 축보다 짧게 오면 같은 비율이 더 이른 시각으로 바뀐다.

## 수정

`meetingDurationMs`를 기존 `meetingLengthOf(recording.durationMs, segments)`로 맞춘다. 도크·패널·세로선·머리글이 모두 같은 축을 쓴다.

## 판정

* 녹음 길이 500초, 발화가 1·9·40분에 있을 때 도크 띠 맨 끝을 누르면 40분 발화로 간다 (`note-archive.test.tsx`).

## 남은 확인

서버 `GetNoteTranscriptService.durationMs`는 마지막 세션의 `noteOffsetMs + 길이`라서 `noteOffsetMs`가 null이거나 세션 순서가 축 순서와 다르면 짧게 나올 수 있다. 서버 쪽 확인은 별도로 한다.
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1427",
  "uuid": "01fe0a6f-e0fa-4b87-ad31-8a2948d66444",
  "title": "화자 도크·패널 띠의 뒤쪽 구간을 눌러도 앞쪽 발화로 이동하는 문제",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1427/화자-도크패널-띠의-뒤쪽-구간을-눌러도-앞쪽-발화로-이동하는-문제",
  "gitBranchName": "feature/app-1427-화자-도크패널-띠의-뒤쪽-구간을-눌러도-앞쪽-발화로",
  "createdAt": "2026-10-24T13:09:14.222Z",
  "updatedAt": "2026-10-24T14:45:22.629Z",
  "archivedAt": null,
  "completedAt": "2026-10-24T13:47:08.944Z",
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
    "Bug"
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
      "startedAt": "2026-10-24T13:09:14.222Z",
      "endedAt": "2026-10-24T13:47:08.967Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-24T13:47:08.967Z",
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
        "id": "APP-1434",
        "title": "노트 화면의 회의 길이·녹음 시계·근거 시각을 한 원천(회의 축)으로 맞추기"
      },
      {
        "id": "APP-1432",
        "title": "노트 회의 길이가 미시작 세션·진행 중 세션에서 0이 되고, 전사 durationMs와 노트 recordedDurationMs가 서로 다른 규칙으로 계산된다"
      },
      {
        "id": "APP-1429",
        "title": "화자 도크·패널 띠의 막대를 눌러도 그 발화가 아니라 몇 분 뒤 발화로 가는 문제"
      }
    ],
    "duplicateOf": null
  },
  "projectSnapshot": null
}
```


### 댓글


댓글 없음.
