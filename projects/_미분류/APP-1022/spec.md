# APP-1022 — 배포 중 전사 폴백이 발화를 지우거나 겹쳐 기록한다

갱신: 2026-10-16

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1022/배포-중-전사-폴백이-발화를-지우거나-겹쳐-기록한다)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Backlog`, 우선순위 `Low`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

```markdown
<issue id="f45324aa-f89e-4eb4-99e4-211e1c84d64c" href="https://linear.app/minswon/issue/APP-1017/쉬지-않고-말하면-soniox-발화-끝andltendandgt이-안-와서-한-발화가-수-분까지-길어진다">APP-1017</issue>(PR <pull-request id="d5359239-7f5d-4d6d-962b-4f1dac93b570" href="https://linear.app/minswon/review/app-1017-쉬지-않고-말하는-발화를-25초-상한에서-쪼개-저장합니다-e3d044f1cabe">team-minswon/heymoa-server#435</pull-request>)의 codex 적대 리뷰 2회차(2026-10-09)에서 나왔고, 길이 상한이 아니라 **배포 이음매 폴백이 원래 가진 약점**이라 따로 둡니다. 같은 입력이 `<end>`로 닫은 행에서도 재현됩니다. 길이 상한 때문에 새로 생긴 것은 PR <pull-request id="d5359239-7f5d-4d6d-962b-4f1dac93b570" href="https://linear.app/minswon/review/app-1017-쉬지-않고-말하는-발화를-25초-상한에서-쪼개-저장합니다-e3d044f1cabe">team-minswon/heymoa-server#435</pull-request>에서 고쳤습니다.

## 맥락

배포 때 옛 서버가 자른 자리(`cutMs`·`tail`·`atEnd`)를 세션 행에 못 남기면(서버가 죽었거나 멈춤) 새 부착은 `TranscriptionHandoverHandler.lastTranscribed` 로 **가장 늦게 저장된 행**을 이음매로 씁니다(`HandoverReceiver` 폴백). 옛 서버 이중 실패 + 연속 발화가 겹칠 때만 탑니다.

## 재현된 약점 (codex, 실제 클래스로 확인)

표기 `텍스트[start,end)`, 회의 축 ms.

1. **\[반복 어절 삭제\]** 옛 행이 `…취소[24000,24500)` 로 끝나 폴백이 `cutMs=24500`, 끝말 `취소` 일 때, 새 스트림이 24400부터 들어 `취소[25050,25550) <end> 다음[26000,26500)` 을 내면 `HandoverSplice` 의 `ALIGN` 이 경계 뒤 후보를 골라 두 번째 `취소` 와 그 앞을 지우고 `다음` 만 남깁니다(`startIndex=2`). `HandoverSplice.kt:113`: 경계 앞 일치 후보가 없으면 뒤 후보를 선택합니다.
2. **\[새 스트림 시각이 앞당겨짐\]** 옛 행 `…말48` 끝이 24,500일 때 새 스트림이 `말48[24000,24600) 말49[24450,25050) 말50[25000,25600)` 을 내면 `ALIGN` 뒤에는 `말49 말50` 이 남지만 `PersistTranscriptSegmentHandler` 의 중복 제거(`outside([0,24499])`)가 시작 시각만으로 `말49` 를 다시 지웁니다. 이음매가 이미 처리한 토큰을 저장 단계가 또 지웁니다.
3. **\[CAP 행 표시 없음\]** `cutBeforeLastWord`(핸드오버 CAP) 로 저장한 가운데 자른 행에는 「발화 끝이 아님」 표시가 없어, 폴백이 `atEnd=true` 로 보고 새 스트림의 `<end>` 를 그 행의 끝으로 오인해 이어지는 말(`취소`)을 지웁니다. PR <pull-request id="d5359239-7f5d-4d6d-962b-4f1dac93b570" href="https://linear.app/minswon/review/app-1017-쉬지-않고-말하는-발화를-25초-상한에서-쪼개-저장합니다-e3d044f1cabe">team-minswon/heymoa-server#435</pull-request>는 길이로 쪼갠 행에만 `cutByLength` 표시를 남깁니다. CAP 행도 같은 표시를 남기면 막을 수 있습니다.
4. **\[한 글자 끝말 중복\]** 한 글자 끝말(`네`)이 새 스트림에서 뒤로 밀려 재전사되면 `ALIGN`·앞머리 중복 제거의 최소 길이(2자)에 못 미쳐 `TIME` 이 `네 다음` 을 이미 저장한 `네` 뒤에 또 붙입니다. 길이로 쪼갠 행을 「발화 끝 아님」으로 본 PR <pull-request id="d5359239-7f5d-4d6d-962b-4f1dac93b570" href="https://linear.app/minswon/review/app-1017-쉬지-않고-말하는-발화를-25초-상한에서-쪼개-저장합니다-e3d044f1cabe">team-minswon/heymoa-server#435</pull-request>의 선택이 이 경로의 중복을 늘렸습니다(대신 이어지는 말 삭제를 막음). 삭제보다 중복이 가벼운 쪽이라 받아들였습니다.

## 방향 (설계 필요)

* 폴백이 행의 「어떻게 닫혔나」(`<end>`/길이/CAP/마무리)를 알게 한다: 지금은 토큰 jsonb 의 마지막 토큰 표시 하나뿐입니다.
* `ALIGN` 이 경계 뒤 후보를 고르는 조건(1번)과 저장 단계 중복 제거가 이음매 결과를 또 지우는 문제(2번)를 따로 잡는다.
* 단위 시험으로 위 네 입력을 고정하고, lab 에서 서버 강제 종료 상태의 롤링 배포로 실제 빈도를 잰다.

## 하지 않는 것

* 길이 상한 값·동작 변경(<issue id="f45324aa-f89e-4eb4-99e4-211e1c84d64c" href="https://linear.app/minswon/issue/APP-1017/쉬지-않고-말하면-soniox-발화-끝andltendandgt이-안-와서-한-발화가-수-분까지-길어진다">APP-1017</issue>), 정상 겹침 경로(`<end>` 로 자르는 경로)의 변경.
```

## 댓글 원문

조회된 댓글 없음.

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1022",
  "uuid": "8c3fe657-a84e-48d4-8ae7-c5acbaa8f1d4",
  "title": "배포 중 전사 폴백이 발화를 지우거나 겹쳐 기록한다",
  "priority": {
    "value": 4,
    "name": "Low"
  },
  "url": "https://linear.app/minswon/issue/APP-1022/배포-중-전사-폴백이-발화를-지우거나-겹쳐-기록한다",
  "gitBranchName": "feature/app-1022-배포-중-전사-폴백이-발화를-지우거나-겹쳐-기록한다",
  "createdAt": "2026-10-09T02:24:15.152Z",
  "updatedAt": "2026-10-09T06:19:47.645Z",
  "archivedAt": null,
  "completedAt": null,
  "startedAt": null,
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Backlog",
  "statusType": "backlog",
  "labels": [
    "heymoa-server"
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
      "startedAt": "2026-10-09T02:24:15.152Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1017",
        "title": "쉬지 않고 말하면 한 발화가 수 분까지 길어진다"
      }
    ],
    "duplicateOf": null
  }
}
```
