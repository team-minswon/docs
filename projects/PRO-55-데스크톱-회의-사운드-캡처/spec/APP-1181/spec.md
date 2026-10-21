# 데스크톱 로그인 완료 화면이 앱을 연 뒤 일회용 code 를 DOM 에서 지운다

- 이슈: [APP-1181](https://linear.app/minswon/issue/APP-1181) — 선행 [APP-1155](https://linear.app/minswon/issue/APP-1155)(완료 화면 도입)
- 프로젝트: [PRO-55 데스크톱 회의 사운드 캡처](../../prd.md)
- 영향받는 서비스: heymoa-server
- 계약 변경: 없음

## 무엇이 문제인가

완료 화면(`DesktopAuthCompletionPage`)은 앱 콜백(일회용 code 포함)을 「앱 열기」 링크의 `href` 로 싣는다. 앱을 연 뒤에도 그 `href` 가 DOM 에 남아, 탭이 열려 있는 동안 확장 프로그램이나 개발자 도구로 읽힐 수 있다.

## 이렇게 만든다

- 스크립트가 앱 열기를 시도한 뒤 링크의 `href` 를 DOM 에서 지우고 콜백은 클로저에만 둔다. 수동 재열기는 클릭 · Enter · Space 로 그대로 동작한다(`role="button"` · `tabIndex=0`).
- 응답 본문의 `href` 는 스크립트가 꺼진 환경의 대비로 남긴다. 응답은 `no-store` 다.

## 하지 않은 것

- 본문에서 code 를 아예 없애려면 302 `Location` 으로 보내야 하는데, 그러면 공급자 로딩 문서가 탭에 남는 APP-1155 의 원래 문제가 되살아난다.
- 실제 브라우저에서 DOM 의 `href` 가 지워지는지는 직접 확인하지 못했다. 단위 시험은 응답에 스크립트 문구가 있는지만 본다.

---

## Linear 원문 보존 (2026-10-22)

갱신: 2026-10-22

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1181/데스크톱-로그인-완료-화면의-일회용-code-가-탭이-열려-있는-동안-dom-에-남습니다)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 현상

<issue id="3e1ad9f1-b50e-428d-8fd7-840a2e93fc2d" href="https://linear.app/minswon/issue/APP-1155/데스크톱-로그인-후-브라우저에-google-로딩-화면이-남습니다">APP-1155</issue> 의 완료 화면(`DesktopAuthCompletionPage`)은 앱 콜백(일회용 code 포함)을 「앱 열기」 링크의 `href` 로 싣고, 앱을 연 뒤에도 그 `href` 가 DOM 에 남습니다. 탭을 열어 두는 동안 확장 프로그램·개발자 도구로 읽힐 수 있습니다.

## 할 일

* 앱 열기를 시도한 뒤 `href` 를 DOM 에서 지우고, 콜백은 스크립트 클로저에만 둡니다. 수동 재열기는 링크 클릭·키보드로 그대로 동작합니다
* 스크립트가 꺼진 환경을 위해 응답 본문의 `href` 는 그대로 둡니다(응답은 `no-store`)
```

### Linear 댓글 원문

#### 댓글 e4bff63f-1c88-4ee5-8f4c-df9c5e27cf97

```json
{
  "id": "e4bff63f-1c88-4ee5-8f4c-df9c5e27cf97",
  "attachments": [],
  "createdAt": "2026-10-18T07:01:57.246Z",
  "updatedAt": "2026-10-18T07:01:57.193Z",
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
PR: https://github.com/team-minswon/heymoa-server/pull/470 (dev 1c16a305), 운영 배포 완료.

**된 것**
- 완료 화면 스크립트가 앱 열기를 시도한 뒤 링크의 `href` 를 DOM 에서 지우고 콜백은 클로저에만 둡니다. 수동 재열기는 클릭·Enter·Space 로 동작합니다. `spotlessCheck build` 통과

**안 된 것**
- 응답 본문의 `href` 는 스크립트가 꺼진 환경의 대비로 남깁니다(`no-store`). 본문에서 완전히 없애려면 302 Location 이 필요한데 APP-1155 의 원래 문제가 되살아납니다
- 실제 브라우저에서 DOM 의 `href` 가 지워지는지 직접 확인하지 못했습니다(단위 시험은 스크립트 문구만 봄)

**설계와 달라진 것**
- 없습니다
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1181",
  "uuid": "d89b384c-3d23-4aa0-8bc2-41ab86cbf9be",
  "title": "데스크톱 로그인 완료 화면의 일회용 code 가 탭이 열려 있는 동안 DOM 에 남습니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1181/데스크톱-로그인-완료-화면의-일회용-code-가-탭이-열려-있는-동안-dom-에-남습니다",
  "gitBranchName": "feature/app-1181-데스크톱-로그인-완료-화면의-일회용-code-가-탭이-열려",
  "createdAt": "2026-10-18T06:11:45.163Z",
  "updatedAt": "2026-10-18T07:01:57.193Z",
  "archivedAt": null,
  "completedAt": "2026-10-18T06:17:30.367Z",
  "startedAt": "2026-10-18T06:11:45.296Z",
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [
    "heymoa-server",
    "Bug"
  ],
  "attachments": [
    {
      "id": "749bb342-d605-49a9-89e7-bb4c7fd1eaaa",
      "title": "[APP-1181] 데스크톱 로그인 완료 화면의 일회용 code 가 DOM 에 남지 않게 합니다",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/470"
    }
  ],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-18T06:11:45.163Z",
      "endedAt": "2026-10-18T06:17:30.379Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-18T06:17:30.379Z",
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
        "id": "APP-1155",
        "title": "데스크톱 로그인 후 브라우저에 Google 로딩 화면이 남습니다"
      }
    ],
    "duplicateOf": null
  }
}
```
