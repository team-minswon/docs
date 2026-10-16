# APP-1069 — 온보딩·도움말·데스크톱 가이드를 사람이 직접 따라가 확인하지 않았다

갱신: 2026-10-16

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1069/온보딩도움말데스크톱-가이드를-사람이-직접-따라가-확인하지-않았다)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Done`, 우선순위 `Medium`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

```markdown
## 현상

<issue id="77805086-0e9e-4363-b87b-588f2df368c0" href="https://linear.app/minswon/issue/APP-1023/첫-가입-사용자가-첫-요약까지-가는-길을-안내받지-못한다">APP-1023</issue>·1024·1026·1036은 dev·main(`f621d89`, `c97c929`)에 들어갔습니다. 하지만 완료 기준 가운데 사람이 직접 해 봐야 하는 항목이 남아 있습니다. 개발 중에는 목 환경의 미리보기와 자동 테스트로만 확인했습니다.

## 확인할 것

- [X] <issue id="77805086-0e9e-4363-b87b-588f2df368c0" href="https://linear.app/minswon/issue/APP-1023/%EC%B2%AB-%EA%B0%80%EC%9E%85-%EC%82%AC%EC%9A%A9%EC%9E%90%EA%B0%80-%EC%B2%AB-%EC%9A%94%EC%95%BD%EA%B9%8C%EC%A7%80-%EA%B0%80%EB%8A%94-%EA%B8%B8%EC%9D%84-%EC%95%88%EB%82%B4%EB%B0%9B%EC%A7%80-%EB%AA%BB%ED%95%9C%EB%8B%A4">APP-1023</issue> **첫 사용 안내**: 새 Google 계정으로 운영에 로그인해 아래를 확인합니다.
  * 「워크스페이스 만들기」 창이 바로 열리는지
  * 「시작하기」 세 단계(프로젝트 만들기 → 첫 회의 기록하기 → 요약 검토 완료하기)를 따라 첫 요약까지 막힘 없이 가는지
  * 필수 셋을 마치는 순간 「시작하기」가 저절로 닫히는지. 이건 단위 테스트로만 확인했습니다.
- [X] <issue id="31d693b3-fa36-4aca-ba77-f40997b3c527" href="https://linear.app/minswon/issue/APP-1024/%EC%82%AC%EC%9A%A9%EC%9E%90%EA%B0%80-%EC%9D%BD%EC%9D%84-%EB%8F%84%EC%9B%80%EB%A7%90-%EB%AC%B8%EC%84%9C%EA%B0%80-%EC%97%86%EB%8B%A4">APP-1024</issue> **도움말**: `/help`에 적힌 화면 이름·경로가 지금 화면과 같은지 훑어봅니다.
- [X] <issue id="a3586759-d8b5-4996-81f5-01aa20394ba0" href="https://linear.app/minswon/issue/APP-1026/%EB%8D%B0%EC%8A%A4%ED%81%AC%ED%86%B1-%EC%95%B1-%EC%84%A4%EC%B9%98%EC%99%80-%EC%BB%B4%ED%93%A8%ED%84%B0-%EC%86%8C%EB%A6%AC-%EB%85%B9%EC%9D%8C-%EC%82%AC%EC%9A%A9%EB%B2%95-%EA%B0%80%EC%9D%B4%EB%93%9C%EA%B0%80-%EC%97%86%EB%8B%A4">APP-1026</issue> **데스크톱 가이드**: 새 Mac(되면 Windows 11도)에서 `/help/desktop`만 보고 설치부터 첫 녹음까지 해 봅니다.
  * 서명 경고, 마이크·컴퓨터 소리 권한 안내가 실제 화면과 같은지 봅니다.
  * Zoom·Webex 상대방 소리가 녹음되면 가이드의 「확인 중」을 고칩니다.
- [X] <issue id="3c7cb3ae-899f-4d66-acce-df2953a11781" href="https://linear.app/minswon/issue/APP-1036/%EA%B2%80%EC%83%89%EC%97%90%EC%84%9C-heymoa-%EA%B0%80-%EC%95%88-%EB%82%98%EC%98%A8%EB%8B%A4-search-console%EA%B2%80%EC%83%89%EC%9A%A9-%EC%A0%95%EC%A0%81-%ED%8E%98%EC%9D%B4%EC%A7%80-%EC%97%86%EC%9D%8C">APP-1036</issue> **검색 노출**: Search Console에서 확인합니다.
  * 「Sitemaps」 상태가 「성공」·발견된 페이지 6인지
  * `/help`·`/help/desktop`·`/download`가 「URL이 Google에 등록되어 있음」인지
  * sitemap 제출과 GA 연결은 10/12에 했습니다.

## 하는 법

어긋난 곳은 이 이슈 댓글로 남기고, 고칠 것은 따로 이슈로 만듭니다.

## 완료 기준

* 위 네 줄이 모두 체크되어 있다.
```

## 댓글 원문

### 댓글 6c81ce52-6623-44e6-85f3-8cc3f0f58e18

```json
{
  "id": "6c81ce52-6623-44e6-85f3-8cc3f0f58e18",
  "attachments": [],
  "createdAt": "2026-10-12T05:29:02.492Z",
  "updatedAt": "2026-10-12T05:29:02.466Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "9fc83db1-4485-4e07-8473-a56682c5e20e",
    "name": "한지원"
  },
  "onBehalfOf": null
}
```

```markdown
코드 변경 없이 닫습니다. 확인할 것 네 줄(APP-1023·1024·1026·1036)은 2026-10-12에 사람이 직접 확인했습니다.

**된 것**
- 네 줄 모두 확인을 마쳤고 본문 체크리스트에 표시했습니다.

**안 된 것**
- 확인하다 고칠 곳이 나왔다는 보고는 없어 후속 이슈를 만들지 않았습니다.

**설계와 달라진 것**
- 없습니다.
```

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1069",
  "uuid": "b1c22346-52aa-4182-957a-512452efa8ff",
  "title": "온보딩·도움말·데스크톱 가이드를 사람이 직접 따라가 확인하지 않았다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1069/온보딩도움말데스크톱-가이드를-사람이-직접-따라가-확인하지-않았다",
  "gitBranchName": "feature/app-1069-온보딩도움말데스크톱-가이드를-사람이-직접-따라가",
  "createdAt": "2026-10-12T05:08:00.245Z",
  "updatedAt": "2026-10-12T05:28:58.840Z",
  "archivedAt": null,
  "completedAt": "2026-10-12T05:28:58.829Z",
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
    "heymoa-web"
  ],
  "attachments": [],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-12T05:08:00.245Z",
      "endedAt": "2026-10-12T05:28:58.840Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-12T05:28:58.840Z",
      "endedAt": null
    }
  ],
  "createdBy": "한지원",
  "createdById": "9fc83db1-4485-4e07-8473-a56682c5e20e",
  "assignee": "한지원",
  "assigneeId": "9fc83db1-4485-4e07-8473-a56682c5e20e",
  "project": "[PRO-58] 서비스 온보딩과 사용자 문서",
  "projectId": "47278488-4a39-48a7-83e3-f376bd2852fa",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "f09e9835-8f5f-4b1f-8fce-05bfd7f1139c",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1024",
        "title": "사용자가 읽을 도움말 문서가 없다"
      },
      {
        "id": "APP-1023",
        "title": "첫 가입 사용자가 첫 요약까지 가는 길을 안내받지 못한다"
      },
      {
        "id": "APP-1026",
        "title": "데스크톱 앱 설치와 컴퓨터 소리 녹음 사용법 가이드가 없다"
      },
      {
        "id": "APP-1036",
        "title": "검색에서 HeyMoa 가 안 나온다 (Search Console·검색용 정적 페이지 없음)"
      },
      {
        "id": "APP-1068",
        "title": "PostHog 키가 비어 있어 제품 분석 이벤트가 하나도 수집되지 않는다"
      }
    ],
    "duplicateOf": null
  }
}
```
