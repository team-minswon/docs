# APP-1134 — 온보딩의 컴퓨터 소리 안내가 첫 녹음 전에는 설정 목록에 HeyMoa가 없다는 것을 말하게 합니다

갱신: 2026-10-22

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1134/온보딩의-컴퓨터-소리-안내가-첫-녹음-전에는-설정-목록에-heymoa가-없다는-것을-말하게-합니다)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 증상

0.1.0을 처음 설치한 Mac에서 온보딩의 「컴퓨터 소리 · 설정 열기」를 누르면 시스템 설정의 「화면 및 시스템 오디오 녹음」이 열리는데, 목록에 HeyMoa가 없습니다. 안내 문구는 「설정의 화면 및 시스템 오디오 녹음에서 HeyMoa를 확인할 수 있어요」라고 말합니다.

## 원인

macOS는 앱이 시스템 오디오 녹음을 **처음 요청한 뒤에야** 그 목록에 앱을 올립니다. 온보딩은 녹음을 시작하지 않으므로(「여기에서는 녹음을 시작하지 않아요」) 이 시점에는 목록에 없는 것이 정상입니다. 문구만 이를 말하지 않습니다.

## 할 일

* 온보딩 문구(Mac)를 「첫 녹음을 시작하면 macOS가 허용을 묻고, 그 뒤에 설정 목록에 HeyMoa가 나타납니다. 지금은 없는 것이 정상이에요」로 고칩니다
* 설정 화면을 지금 열어도 헛걸음이 되지 않게 안내합니다. 버튼 동작은 그대로 둡니다
* 앱 코드(renderer) 변경이라 반영하려면 새 버전(0.1.1) 빌드가 필요합니다. 이 이슈에서는 dev 반영까지 하고 릴리즈는 하지 않습니다

## 안 하는 것

온보딩에서 몰래 권한을 요청하는 동작 추가, 도움말 문구 변경(이미 「첫 녹음 때 확인」이라 맞음).
```

### Linear 댓글 원문

#### 댓글 d21dcf9b-4ca6-49f0-912f-3f53e2a838da

```json
{
  "id": "d21dcf9b-4ca6-49f0-912f-3f53e2a838da",
  "attachments": [],
  "createdAt": "2026-10-16T08:32:17.764Z",
  "updatedAt": "2026-10-16T08:32:17.726Z",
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
머지: dev에 로컬 squash (앱 코드 변경이라 반영하려면 0.1.1 빌드가 필요합니다. main 웹 배포와는 무관합니다)

**된 것**
- 온보딩 Mac 문구를 「첫 녹음을 시작하면 macOS가 허용을 묻고, 허용한 뒤에 설정의 화면 및 시스템 오디오 녹음에 HeyMoa가 나타나요. 지금은 목록에 없는 것이 정상입니다」로 고쳤습니다
- 검증: desktop 테스트 128개, typecheck, codex 리뷰 지적 없음

**안 된 것**
- 0.1.1을 빌드·게시하지 않았습니다. 지금 설치된 0.1.0은 옛 문구를 그대로 보여 줍니다
- 시스템 설정의 「시스템 오디오 녹음만」 목록에 이미 있는 「HeyMoa」(아이콘이 터미널 `exec`) 항목은 앱 항목이 아닐 가능성이 큽니다. 10월 5일 오디오 QA에 쓴 명령줄 도구가 남긴 것으로 보이며, 실제 앱 항목은 첫 녹음 때 앱 아이콘으로 따로 생길 것으로 예상합니다. 확인 전입니다
- 컴퓨터 소리는 macOS에 허용 여부를 미리 물을 방법이 없어 온보딩에 「허용됨」 표시가 없습니다(마이크만 표시). 설계 그대로입니다

**설계와 달라진 것**
없습니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1134",
  "uuid": "777c9472-394e-41ab-bc68-91850f6f507a",
  "title": "온보딩의 컴퓨터 소리 안내가 첫 녹음 전에는 설정 목록에 HeyMoa가 없다는 것을 말하게 합니다",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1134/온보딩의-컴퓨터-소리-안내가-첫-녹음-전에는-설정-목록에-heymoa가-없다는-것을-말하게-합니다",
  "gitBranchName": "feature/app-1134-온보딩의-컴퓨터-소리-안내가-첫-녹음-전에는-설정",
  "createdAt": "2026-10-16T08:31:06.132Z",
  "updatedAt": "2026-10-16T08:34:54.552Z",
  "archivedAt": null,
  "completedAt": "2026-10-16T08:32:19.637Z",
  "startedAt": "2026-10-16T08:31:06.243Z",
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
      "startedAt": "2026-10-16T08:31:06.132Z",
      "endedAt": "2026-10-16T08:32:19.652Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-16T08:32:19.652Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-55] 데스크톱 회의 사운드 캡처",
  "projectId": "2778ac3d-e4fa-477a-96c3-2212e9685eb7",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "f09e9835-8f5f-4b1f-8fce-05bfd7f1139c",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1125",
        "title": "데스크톱 앱 0.1.0 서명·공증 릴리즈 파일을 준비합니다"
      },
      {
        "id": "APP-1135",
        "title": "데스크톱 앱 0.1.1 서명·공증 릴리즈 draft를 준비합니다"
      }
    ],
    "duplicateOf": null
  }
}
```
