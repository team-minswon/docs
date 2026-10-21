# APP-1240 — 사용 가이드의 기능 페이지에 움직이는 설명이 없어 화면 흐름을 한눈에 보기 어렵습니다

갱신: 2026-10-22

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1240/사용-가이드의-기능-페이지에-움직이는-설명이-없어-화면-흐름을-한눈에-보기-어렵습니다)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 현상

사용 가이드의 영상 클립은 상황별 레시피에 몰려 있고, 기능 페이지 19개는 거의 정지 이미지뿐입니다. 화면 흐름을 한눈에 보기 어렵습니다.

## 하는 것

* 이미 있는 클립(8개)을 기능 페이지 중 가장 알맞은 한 곳에 재사용합니다(파일 재사용, 용량 증가 없음).
* 클립이 없는 핵심 기능 중 목 데이터로 깔끔히 재현되는 3\~4개만 기존 `scripts/help-media/` 파이프라인으로 새로 녹화합니다.
* 기존 `HelpClip`(설명·reduced-motion·화면에 들어올 때만 재생·일시정지 버튼)을 그대로 쓰고, 본문 단계 글이 영상 없이도 따라 할 수 있게 유지합니다.

## 안 하는 것

* 클립 억지 추가, 새 라이브러리, server·운영 변경.

## 완료 기준

* 기능 페이지에 클립이 본문 흐름에 맞는 자리에 들어가고, 같은 페이지에 같은 클립 중복 없음.
* `public/help` 합계 12MB 이하, 클립당 300\~600KB 목표.
* 게이트(test·lint·typecheck·build)와 가이드 e2e 통과.
```

### Linear 댓글 원문

#### 댓글 d90a3f9d-1cf3-4677-9519-8c16a1783663

```json
{
  "id": "d90a3f9d-1cf3-4677-9519-8c16a1783663",
  "attachments": [],
  "createdAt": "2026-10-18T14:27:01.837Z",
  "updatedAt": "2026-10-18T14:27:01.722Z",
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
## 완료 (⑤)
머지: dev·main 9fcab8ed.

**된 것**
- 기존 클립 7개를 기능 페이지 한 곳씩 재사용: 회의 기록(new-meeting-record), 참석자와 화자(speaker-assign), 맥락과 용어 사전(context-autosave·dictionary-batch), 요약 검토(review-confirm), 할 일(tasks-filter), 내 에이전트(agent-ask). 데스크톱 앱 페이지는 desktop-menubar 가 이미 있어 그대로 뒀습니다.
- 새로 녹화 3개(기존 `scripts/help-media` 파이프라인): members-invite(webm 92KB·mp4 49KB, 6.8초), export-mail(249KB·119KB, 11초), feedback-send(191KB·103KB, 9.7초). 멤버·복사 PDF 메일 공유·문의 페이지에 배치. `public/help` 합계 3.4MB(한도 12MB).
- 프레임 contact sheet 와 1440 배치 캡처로 확인. 본문 단계 글은 그대로라 영상 없이도 따라 할 수 있습니다.

**안 된 것**
- 연동(Linear/GitHub) 연결은 OAuth 왕복이라 목으로 깔끔히 재현되지 않아 녹화하지 않았습니다.
- 클립이 없는 기능 페이지: 화면 구성, 계정, 실시간 타임라인, 회의 종료, 연동, 내 MCP, 문제 해결, 한도.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1240",
  "uuid": "0a6d712f-4032-43df-b3f6-f52890ae344e",
  "title": "사용 가이드의 기능 페이지에 움직이는 설명이 없어 화면 흐름을 한눈에 보기 어렵습니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1240/사용-가이드의-기능-페이지에-움직이는-설명이-없어-화면-흐름을-한눈에-보기-어렵습니다",
  "gitBranchName": "feature/app-1240-사용-가이드의-기능-페이지에-움직이는-설명이-없어",
  "createdAt": "2026-10-18T14:04:12.002Z",
  "updatedAt": "2026-10-18T14:27:12.677Z",
  "archivedAt": null,
  "completedAt": "2026-10-18T14:27:12.615Z",
  "startedAt": "2026-10-18T14:04:12.059Z",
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
      "startedAt": "2026-10-18T14:04:12.002Z",
      "endedAt": "2026-10-18T14:27:12.663Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-18T14:27:12.663Z",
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
