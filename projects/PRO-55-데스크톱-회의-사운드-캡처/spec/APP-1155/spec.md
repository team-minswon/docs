# APP-1155 — 데스크톱 로그인 후 브라우저에 Google 로딩 화면이 남습니다

갱신: 2026-10-22

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1155/데스크톱-로그인-후-브라우저에-google-로딩-화면이-남습니다)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 배경

데스크톱 Google 로그인 뒤 앱은 열리지만 브라우저에 Google 로딩 화면이 남는 제보가 있습니다. 서버는 OAuth 콜백에서 앱 프로토콜로 직접 302 이동하며 브라우저용 완료 문서가 없습니다.

## 하는 것

* 데스크톱 로그인 성공·실패 콜백에서 브라우저에 종료 안내 문서를 표시하고 앱 열기와 수동 재열기 링크를 제공합니다.
* PKCE·state·일회용 코드 교환은 유지하고 캐시·리퍼러·외부 리소스로 인증 값이 유출되지 않게 합니다.
* 일반 웹 로그인과 외부 연동 시작 redirect를 유지합니다.

## 안 하는 것

앱 세션 교환 완료를 브라우저 인증만으로 단정하지 않습니다. 녹음 권한 수정은 <issue id="4805a86a-732d-4598-927e-004e55174d30" href="https://linear.app/minswon/issue/APP-1153/macos-첫-녹음-권한-허용-뒤-재시작-필요-여부가-미확인입니다">APP-1153</issue>에서 다룹니다.

## 완료 기준

* 데스크톱 로그인 콜백은 완료 문서와 고정 앱 콜백을 제공합니다.
* 성공·실패·일반 웹 로그인·연동 시작 회귀 테스트를 통과합니다.
* 선행: 없음
```

### Linear 댓글 원문

#### 댓글 0493b7f4-d3fb-4699-8c05-36a53e42c611

```json
{
  "id": "0493b7f4-d3fb-4699-8c05-36a53e42c611",
  "attachments": [],
  "createdAt": "2026-10-16T17:22:04.795Z",
  "updatedAt": "2026-10-16T17:22:04.767Z",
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
반영: https://github.com/team-minswon/heymoa-server/pull/465 · dev `68f7a8775f808cbbdeab37c1946bc78f9d8ead42`
배포: https://github.com/team-minswon/heymoa-server/actions/runs/38938043319 · heymoa-server:107 · COMPLETED
문서: docs main `efc3117c`

**된 것**
- 데스크톱 OAuth 성공·실패 콜백에 브라우저 완료 문서와 앱 다시 열기 링크를 제공합니다. 일반 웹 로그인·외부 연동 시작 redirect를 유지합니다.
- 전체 spotlessCheck/build 및 테스트 3,462개, API 로그 필터 누적 방지 회귀 1개, 최종 codex 리뷰를 통과했습니다. 공통 API 테스트 초기화에서 로그 필터가 누적되던 문제도 수정했습니다.
- 운영 서버에서 실제 자격증명을 사용하지 않은 합성 OAuth 취소 흐름을 호출해 HTTP 200 완료 문서, 앱 열기 링크, 주소 정리 스크립트, no-store/no-referrer/nonce CSP를 확인했습니다.

**안 된 것**
- 이번 배포 후 실제 Google 계정의 성공 로그인을 다시 수행하지 않았습니다. 성공 경로는 회귀 테스트로 검증했습니다.

**설계와 달라진 것**
- 브라우저 문구는 앱의 토큰 교환 성공을 단정하지 않습니다.
```

#### 댓글 2e01f078-275d-4cad-91dd-4db424ed495e

```json
{
  "id": "2e01f078-275d-4cad-91dd-4db424ed495e",
  "attachments": [],
  "createdAt": "2026-10-16T16:26:50.097Z",
  "updatedAt": "2026-10-16T16:26:50.080Z",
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
로컬 검증 결과: 완료 문서 테스트 3개와 OAuth 성공·동시 웹/앱 로그인 회귀 15개가 통과했습니다. spotlessCheck, api assemble, bootJar도 통과했습니다. 코드 리뷰에서 수정 필요 결함은 발견되지 않았습니다. 실제 배포 서버에서 Google→브라우저 완료 문서→앱 교환 왕복은 아직 수행하지 않았으며 서버 배포 전입니다. 일반 웹 로그인과 외부 연동 시작 redirect는 유지합니다.
```

#### 댓글 da88c580-945d-4b6e-a350-679117d6f20d

```json
{
  "id": "da88c580-945d-4b6e-a350-679117d6f20d",
  "attachments": [],
  "createdAt": "2026-10-16T16:23:46.501Z",
  "updatedAt": "2026-10-16T16:23:46.481Z",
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
데스크톱 로그인 성공·실패에만 자체 HTML 완료 문서를 반환하도록 구현했습니다. 문서 로드 후 고정 앱 콜백을 열고, 브라우저에는 ‘브라우저 인증을 마쳤습니다 / HeyMoa 앱에서 계속해 주세요’와 수동 앱 열기 링크를 남깁니다. 일반 웹 로그인과 연동 공급자 인가 redirect는 유지합니다. 인증값은 외부 리소스에 보내지 않으며 no-store·no-referrer·nonce CSP를 적용하고 주소창의 OAuth 쿼리를 지웁니다. 회귀 테스트와 리뷰를 진행합니다. 서버 배포 전입니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1155",
  "uuid": "3e1ad9f1-b50e-428d-8fd7-840a2e93fc2d",
  "title": "데스크톱 로그인 후 브라우저에 Google 로딩 화면이 남습니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1155/데스크톱-로그인-후-브라우저에-google-로딩-화면이-남습니다",
  "gitBranchName": "feature/app-1155-데스크톱-로그인-후-브라우저에-google-로딩-화면이",
  "createdAt": "2026-10-16T16:19:25.085Z",
  "updatedAt": "2026-10-18T06:11:45.465Z",
  "archivedAt": null,
  "completedAt": "2026-10-16T17:08:29.758Z",
  "startedAt": "2026-10-16T16:19:25.226Z",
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
      "id": "b9213b53-e154-44b9-b3f5-1fe886a7da38",
      "title": "[APP-1155] 데스크톱 로그인 후 브라우저에 완료 화면을 남깁니다",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/465"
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
      "startedAt": "2026-10-16T16:19:25.085Z",
      "endedAt": "2026-10-16T17:08:29.790Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-16T17:08:29.790Z",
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
        "id": "APP-1153",
        "title": "macOS 첫 녹음에서 화면 권한 창과 녹음 오류가 함께 나타납니다"
      },
      {
        "id": "APP-1181",
        "title": "데스크톱 로그인 완료 화면의 일회용 code 가 탭이 열려 있는 동안 DOM 에 남습니다"
      }
    ],
    "duplicateOf": null
  }
}
```
