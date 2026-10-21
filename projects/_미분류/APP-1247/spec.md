# APP-1247 — 회의를 중지하면 녹음 컨트롤과 전사 화면이 한동안 버벅입니다

갱신: 2026-10-22

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1247/회의를-중지하면-녹음-컨트롤과-전사-화면이-한동안-버벅입니다)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 현상

녹음 중 \[중지\]를 누른 직후와 마무리가 끝나는 순간에 화면이 끊깁니다. 전사가 길수록 심합니다.

## 원인 (측정)

CPU 4배 느리게 한 운영 빌드에서 전사 3000줄 노트를 중지할 때 롱태스크 4건·합계 약 350ms, 최대 134ms였습니다.

* `TranscriptView`가 줄 하나가 붙거나 재조회될 때마다 N줄 전체를 다시 그립니다. 줄이 메모되지 않고, 화자 객체(`createSpeakerIdentityResolver`)가 호출마다 새로 만들어지며, resolver가 `transcript` 전체에 의존해 재조회마다 바뀝니다.
* 사이드바 `NoteListRow`가 `useRecording()` 전체를 구독해 초 단위 타이머·단계 변화마다 모든 행이 다시 그려집니다.

## 하는 것

* 전사 줄을 `memo` 컴포넌트로 분리하고 화자 객체·resolver 참조를 안정화
* 「녹음 중인 노트 id」만 담은 좁은 context로 목록 행을 분리하고 행을 memo
* 목 서버에 마무리 지연(`heymoa:mockStopDelayMs`)을 추가해 마무리 중 상태를 재현

## 완료 기준

* 같은 시나리오에서 롱태스크 수·합계·최대 프레임 간격이 줄어듦(전후 표)
* 단위 시험과 e2e(중지 → 마무리 중 → 재개) 통과, 게이트 통과
```

### Linear 댓글 원문

조회된 댓글 없음.

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1247",
  "uuid": "714bdaad-4068-41f9-90b7-287946551fab",
  "title": "회의를 중지하면 녹음 컨트롤과 전사 화면이 한동안 버벅입니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1247/회의를-중지하면-녹음-컨트롤과-전사-화면이-한동안-버벅입니다",
  "gitBranchName": "feature/app-1247-회의를-중지하면-녹음-컨트롤과-전사-화면이-한동안",
  "createdAt": "2026-10-18T16:00:09.944Z",
  "updatedAt": "2026-10-18T16:07:32.455Z",
  "archivedAt": null,
  "completedAt": "2026-10-18T16:07:32.425Z",
  "startedAt": "2026-10-18T16:00:10.345Z",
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
      "startedAt": "2026-10-18T16:00:09.944Z",
      "endedAt": "2026-10-18T16:07:32.447Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-18T16:07:32.447Z",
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
    "relatedTo": [],
    "duplicateOf": null
  }
}
```
