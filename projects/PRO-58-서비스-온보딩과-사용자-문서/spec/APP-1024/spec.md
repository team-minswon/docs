# APP-1024 — 사용자가 읽을 도움말 문서가 없다

갱신: 2026-10-16

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1024/사용자가-읽을-도움말-문서가-없다)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Done`, 우선순위 `Medium`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

```markdown
## 현상

docs repo 는 팀 내부 설계·결정 문서라 사용자가 읽는 사용법이 없습니다. 워크스페이스·프로젝트·회의 녹음과 전사, 참여자·화자 지정, 요약 검토와 확정, 할 일, 채팅 에이전트, 알림, 연동(Linear·GitHub 등), 설정이 각각 어떻게 동작하는지 사용자는 화면을 눌러 보며 알아야 합니다.

## 하는 일 (초안)

* 사용자 문서의 **위치와 형식을 정합니다**: 제품 안 도움말 페이지, 별도 문서 사이트, 저장소 안 마크다운 중 무엇인지, 한국어만 할지, 누가 어떻게 갱신하는지(코드와 낡는 문제).
* 핵심 기능별 짧은 사용법을 씁니다. 화면 이름과 경로는 **현재 UI 에서 확인**해서 씁니다. 스크린샷은 개인정보가 없는 시험 데이터로 만듭니다.
* 막히는 곳(마이크 권한 거부, 전사가 끊김, 화자가 안 붙음, 요약이 비었을 때)의 문제 해결을 포함합니다.
* 제품 안에서 문서로 가는 진입점(도움말 링크)을 둡니다.

## 하지 않는 것

* 내부 설계 문서의 이전, 외부 에이전트(MCP)와 데스크톱 앱 가이드(각각 별도 이슈), 영상·튜토리얼 제작.

## 결정할 것

* 위치·도구, 갱신 책임, 문서가 기능 변경과 같이 움직이게 하는 방법(PR 체크리스트 등).

## 완료 기준

* 신규 사용자가 핵심 기능 사용법을 문서에서 찾을 수 있고, 제품 안에서 링크로 닿는다.
* 문서의 화면 이름·경로가 현재 UI 와 일치함을 사람이 확인했다.
```

## 댓글 원문

### 댓글 39d895b7-c558-469e-beaf-94e39689c424

```json
{
  "id": "39d895b7-c558-469e-beaf-94e39689c424",
  "attachments": [],
  "createdAt": "2026-10-12T04:04:18.000Z",
  "updatedAt": "2026-10-12T04:04:17.639Z",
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
머지: [f621d89](https://github.com/team-minswon/heymoa-web/commit/f621d890f7d372936e36cdadb1c6bc0b9d3b4d2a)(PRO-58 통합, dev·main) · 이슈 커밋 [2bb3087](https://github.com/team-minswon/heymoa-web/commit/2bb30871dcb65c8accc02ec839ff828df76b33aa)

**된 것**
- 공개 정적 페이지 `/help`를 만들었습니다. 항목은 9개입니다: 처음 시작하기, 회의 기록과 마이크, 데스크톱 앱, 참석자와 화자, 요약 검토, 할 일과 챗봇, Linear·GitHub 연동, AI 앱 연결(MCP), 막힐 때.
- 항목마다 id가 있어 제품 화면이 `/help#id`로 바로 옵니다. 앵커가 깨지지 않는지는 vitest가 지킵니다.
- 위치와 형식은 「제품 안 도움말 페이지, 한국어만」입니다. 약관과 같은 틀을 씁니다. UI 문구를 바꾸는 PR이 이 페이지도 같이 고치도록 페이지 주석에 적었습니다.
- 진입점은 왼쪽 아래 프로필 메뉴의 「도움말」입니다. 문맥 링크(녹음 오류 「해결 방법」, 화자 배너, 연동·MCP 설정)는 APP-1023에서 붙였습니다.
- 데스크톱 앱 안에서는 도움말을 같은 창에서 엽니다. 앱이 같은 주소의 새 창을 막기 때문입니다.
- 게이트 5종과 codex 리뷰를 통과했습니다.

**안 된 것**
- 완료 기준 중 「화면 이름·경로가 현재 UI와 일치함」은 사람이 직접 확인해야 합니다.
- 스크린샷은 넣지 않았습니다.
- 문서가 기능 변경을 따라가게 하는 장치(PR 체크리스트 등)는 없습니다. 페이지 주석만 있습니다.

**설계와 달라진 것**
- 진입점은 프로필 메뉴 하나만 남겼습니다.
- 문서 맨 아래의 문의 상자는 APP-1026에서 뺐습니다. 문의처는 푸터에 있습니다.
```

### 댓글 79c26f72-cda1-4e0e-ba90-bb62f80d7d5e

```json
{
  "id": "79c26f72-cda1-4e0e-ba90-bb62f80d7d5e",
  "attachments": [],
  "createdAt": "2026-10-12T03:34:01.619Z",
  "updatedAt": "2026-10-12T03:34:01.594Z",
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
착수 댓글의 「데스크톱 앱에서는 시스템 브라우저로 열림」은 틀렸습니다. 데스크톱 앱은 새 창 요청을 외부 브라우저로 넘기지만 같은 사이트 주소는 넘기지 않아(`apps/desktop/src/policy.ts`의 `externalUrl`), 앱에서 사이드바 「도움말」을 누르면 아무 일도 일어나지 않았습니다. APP-1023 커밋(`a67b5b0`)에서 앱에서는 앱 안에서 `/help`로 이동하도록 고쳤습니다(브라우저는 그대로 새 탭). 녹음 중에 눌러도 녹음은 이어집니다.
```

### 댓글 e695e9d8-9285-4b1a-9d86-c7d336fa965b

```json
{
  "id": "e695e9d8-9285-4b1a-9d86-c7d336fa965b",
  "attachments": [],
  "createdAt": "2026-10-09T07:29:43.405Z",
  "updatedAt": "2026-10-09T07:29:43.350Z",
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
착수합니다. 브랜치 `feature/app-1024-사용자가-읽을-도움말-문서가-없다`.

- **위치·형식**: heymoa-web 안 공개 정적 페이지 `/help`로 둡니다. 약관·개인정보 처리방침과 같은 틀(`app/(static)/legal-document.tsx`)을 일반화해 쓰고, 항목마다 고정 앵커(`#recording`·`#trouble` 등)를 둬서 제품 화면이 그 항목으로 바로 링크할 수 있게 합니다. 한국어만 씁니다.
- **본문**: 처음 시작하기, 회의 기록과 마이크, 데스크톱 앱, 참석자와 화자, 요약 검토, 할 일과 챗봇, Linear·GitHub 연동, 외부 에이전트 연결, 막힐 때. 화면 이름은 지금 UI 문구에서 그대로 가져옵니다. 데스크톱·외부 에이전트 항목은 다운로드 페이지와 연결 화면에 이미 적힌 사실까지만 씁니다(자세한 가이드는 APP-1025·1026).
- **제품 안 진입점**: 사이드바 계정 메뉴에 「도움말」(새 창. 데스크톱 앱에서는 시스템 브라우저로 열림).
- **갱신 책임**: 페이지 상단 주석에 「UI 문구를 바꾸는 PR은 여기도 고친다」와 앵커 id를 바꾸면 링크가 깨진다는 점을 적습니다.
- 이 이슈에서 안 하는 것: 기능 화면 곳곳의 문맥 링크·툴팁(APP-1023), sitemap 등록(APP-1036), 도움말 열람 이벤트(APP-1034).
```

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1024",
  "uuid": "31d693b3-fa36-4aca-ba77-f40997b3c527",
  "title": "사용자가 읽을 도움말 문서가 없다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1024/사용자가-읽을-도움말-문서가-없다",
  "gitBranchName": "feature/app-1024-사용자가-읽을-도움말-문서가-없다",
  "createdAt": "2026-10-09T02:29:18.941Z",
  "updatedAt": "2026-10-12T05:08:00.505Z",
  "archivedAt": null,
  "completedAt": "2026-10-12T04:04:29.406Z",
  "startedAt": "2026-10-09T07:29:42.037Z",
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
        "id": "1a84957b-42f3-41b0-a825-cb56849ce7b3",
        "name": "Backlog",
        "type": "backlog"
      },
      "startedAt": "2026-10-09T02:29:18.941Z",
      "endedAt": "2026-10-09T02:58:25.120Z"
    },
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-09T02:58:25.120Z",
      "endedAt": "2026-10-09T06:48:50.220Z"
    },
    {
      "state": {
        "id": "1a84957b-42f3-41b0-a825-cb56849ce7b3",
        "name": "Backlog",
        "type": "backlog"
      },
      "startedAt": "2026-10-09T06:48:50.220Z",
      "endedAt": "2026-10-09T07:29:42.135Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-09T07:29:42.135Z",
      "endedAt": "2026-10-12T04:04:29.428Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-12T04:04:29.428Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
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
        "id": "APP-1023",
        "title": "첫 가입 사용자가 첫 요약까지 가는 길을 안내받지 못한다"
      },
      {
        "id": "APP-1034",
        "title": "제품 분석(PostHog)이 없어 가입에서 첫 요약까지 이탈 지점을 모른다"
      },
      {
        "id": "APP-1069",
        "title": "온보딩·도움말·데스크톱 가이드를 사람이 직접 따라가 확인하지 않았다"
      },
      {
        "id": "APP-1026",
        "title": "데스크톱 앱 설치와 컴퓨터 소리 녹음 사용법 가이드가 없다"
      },
      {
        "id": "APP-1036",
        "title": "검색에서 HeyMoa 가 안 나온다 (Search Console·검색용 정적 페이지 없음)"
      }
    ],
    "duplicateOf": null
  }
}
```
