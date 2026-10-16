# APP-1091 — 입력 장치가 바뀌어 마이크 트랙이 끊겨도 녹음이 마이크를 다시 잡지 못한다

갱신: 2026-10-16

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1091/입력-장치가-바뀌어-마이크-트랙이-끊겨도-녹음이-마이크를-다시-잡지-못한다)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Done`, 우선순위 `No priority`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

```markdown
## 배경

데스크탑 녹음 중 가끔 마이크가 끊깁니다. 이어폰 연결 전환·USB 마이크 분리·macOS 기본 입력 변경이 있으면 마이크 트랙이 `ended` 가 됩니다. 지금은 `PcmAudioCapture.watchInputs`(`lib/transcription/audio.ts`)가 상태만 보고하고 트랙을 다시 받지 않아, 녹음을 직접 다시 시작할 때까지 마이크가 빠진 채 남습니다. 회의 앱(Zoom 등)을 같이 쓰면 상대 목소리는 시스템 소리로 계속 전사돼서, 내 발화만 빠졌다는 것을 알아채기 어렵습니다.

## 할 일

* 마이크 트랙이 `ended` 가 되면 같은 녹음 안에서 `getUserMedia` 로 다시 받아 믹서에 다시 연결합니다. 실패하면 지금처럼 「종료」로 알리고, 무한 재시도하지 않습니다(간격을 두고 몇 번까지)
* 다시 잡히는 동안과 잡힌 뒤의 상태를 기존 마이크 상태(`live`/`ended`)로 알립니다
* 재연결 단위 테스트를 둡니다

## 안 하는 것

* 시스템 소리 트랙 재연결(화면 공유 권한을 다시 물어야 합니다)
* 마이크 경고 문구 변경
```

## 댓글 원문

조회된 댓글 없음.

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1091",
  "uuid": "59920c62-783b-4f4e-8e04-37daaa5cb35b",
  "title": "입력 장치가 바뀌어 마이크 트랙이 끊겨도 녹음이 마이크를 다시 잡지 못한다",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1091/입력-장치가-바뀌어-마이크-트랙이-끊겨도-녹음이-마이크를-다시-잡지-못한다",
  "gitBranchName": "feature/app-1091-입력-장치가-바뀌어-마이크-트랙이-끊겨도-녹음이",
  "createdAt": "2026-10-13T11:50:49.191Z",
  "updatedAt": "2026-10-13T13:27:09.114Z",
  "archivedAt": null,
  "completedAt": "2026-10-13T13:27:09.091Z",
  "startedAt": "2026-10-13T13:10:40.153Z",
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
      "startedAt": "2026-10-13T11:50:49.191Z",
      "endedAt": "2026-10-13T12:00:23.927Z"
    },
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-13T12:00:23.927Z",
      "endedAt": "2026-10-13T13:10:40.168Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-13T13:10:40.168Z",
      "endedAt": "2026-10-13T13:27:09.108Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-13T13:27:09.108Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "f09e9835-8f5f-4b1f-8fce-05bfd7f1139c",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [],
    "duplicateOf": null
  }
}
```
