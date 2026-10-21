# APP-1132 — Windows 안내를 「베타」로만 간단히 적습니다 (검증 중 문구 정리)

갱신: 2026-10-22

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1132/windows-안내를-베타로만-간단히-적습니다-검증-중-문구-정리)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 배경

<issue id="65f844cf-6d4d-4375-8730-c1a5854dedd0" href="https://linear.app/minswon/issue/APP-1123/웹의-데스크톱-앱-안내를-mac-정식-출시로-바꿉니다-windows는-베타-유지">APP-1123</issue>에서 Windows를 「베타」로 두면서 「설치·녹음의 실제 Windows 검증은 진행 중」이라는 긴 설명까지 적었습니다. 사용자가 Windows는 **그냥 「베타」라고만 간단히** 적기로 했습니다.

## 할 일

* 다운로드·도움말·FAQ에서 Windows의 「검증 진행 중·확인 중」 문장을 걷어내고 「Windows판은 베타입니다」만 남깁니다
* 서명이 없어 SmartScreen 경고가 뜰 수 있다는 사실은 그대로 둡니다(확실한 사실)
* 릴리즈 draft 본문도 같은 수준으로 줄입니다

## 안 하는 것

Windows 베타 표기 제거, 검증 완료 문구 추가, main 푸시(서명된 릴리즈 게시 뒤).
```

### Linear 댓글 원문

#### 댓글 26b347e1-56c7-4f15-aae5-a1da50b194ac

```json
{
  "id": "26b347e1-56c7-4f15-aae5-a1da50b194ac",
  "attachments": [],
  "createdAt": "2026-10-16T08:28:18.555Z",
  "updatedAt": "2026-10-16T08:28:18.538Z",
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
머지: 3eb807a (dev → main 승격, 로컬 squash/ff)

**된 것**
- Windows 안내에서 「설치·녹음의 실제 Windows 검증은 진행 중」「정상적으로 설치하고 녹음할 수 있는지는 아직 확인 중」 문장을 걷어내고 「Windows판은 베타입니다」와 SmartScreen 경고만 남겼습니다(다운로드 페이지, 도움말, FAQ)
- 검증: 화면 테스트 146개, lint·typecheck, codex 리뷰 지적 없음. main에 올렸습니다

**안 된 것**
- Windows 실제 설치·로그인·녹음은 확인하지 않았습니다. 「베타」 표기가 그 불확실성을 말합니다

**설계와 달라진 것**
처음에는 베타 표기를 모두 걷으려 했으나, 사용자가 「베타라고만 적자」로 정해 되돌렸습니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1132",
  "uuid": "31986d0e-1bf4-42e3-ad63-90eb606d251a",
  "title": "Windows 안내를 「베타」로만 간단히 적습니다 (검증 중 문구 정리)",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1132/windows-안내를-베타로만-간단히-적습니다-검증-중-문구-정리",
  "gitBranchName": "feature/app-1132-windows-안내를-「베타」로만-간단히-적습니다-검증-중",
  "createdAt": "2026-10-16T08:23:19.539Z",
  "updatedAt": "2026-10-16T08:28:20.001Z",
  "archivedAt": null,
  "completedAt": "2026-10-16T08:28:19.977Z",
  "startedAt": "2026-10-16T08:23:19.682Z",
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
      "startedAt": "2026-10-16T08:23:19.539Z",
      "endedAt": "2026-10-16T08:28:19.996Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-16T08:28:19.996Z",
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
        "id": "APP-1123",
        "title": "웹의 데스크톱 앱 안내를 Mac 정식 출시로 바꿉니다 (Windows는 베타 유지)"
      }
    ],
    "duplicateOf": null
  }
}
```
