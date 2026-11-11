# APP-1282 — 사용 가이드 영어판과 언어별 검색·계측

갱신: 2026-11-11

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1282/사용-가이드-영어판과-언어별-검색계측)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

사용 가이드 본문은 Markdown(`content/help/`, 32개 파일)이고, 경로 계산(`help/_content/paths.ts`), 검색 색인(`/help/search-index.json`과 `use-help-index.ts`의 모듈 전역 캐시), PostHog 주제 분류(`lib/help/analytics.ts`의 `helpLocation`)가 `/help/...` 하나만 가정합니다. `/en/help/start/desktop`을 그대로 넣으면 `group=help`, `slug=start`로 잘못 기록됩니다.

## 하는 것

- [ ] 가이드 본문 영어판을 언어별 폴더에 두고, 가이드 화면 크롬(`components/help`) 문구를 언어 파일로 옮깁니다
- [ ] 경로 계산, 내부 링크, 기존 anchor가 현재 언어 접두사를 따릅니다
- [ ] 검색 색인을 언어별로 만들고(`/help/search-index.json`, `/en/help/search-index.json`), 클라이언트 캐시 키에 언어를 넣습니다
- [ ] `helpLocation`이 언어 접두사를 떼고 주제를 계산하며, 가이드 이벤트에 `language` 속성을 더합니다. 이벤트 이름은 바꾸지 않습니다
- [ ] 가이드 공유 이미지와 alt를 언어별로 냅니다
- [ ] 한국어 본문은 이미 해요체이므로 가운뎃점 나열·글머리표 안내만 정리합니다

## 안 하는 것

* 가이드 스크린샷·영상의 영어판 재촬영. 영어판도 지금 이미지를 씁니다(후속에서 판단)

## 완료 기준

- [ ] `/en/help`와 모든 주제가 영어 본문으로 열리고, 영어 검색이 영어 결과와 `/en/help/...` 링크를 냅니다
- [ ] 한국어에서 영어로 전환한 뒤 검색해도 한국어 결과가 섞이지 않습니다
- [ ] `/en/help/start/desktop`의 PostHog 이벤트가 `/help/start/desktop`과 같은 `group`·`slug`로, `language=en` 속성과 함께 기록됩니다(단위 테스트)
- [ ] 주제를 더하거나 지웠을 때 sitemap 테스트가 누락을 잡습니다
- [ ] `pnpm verify`, `pnpm test:run`이 통과합니다

## 위험과 열린 질문

* 검색 색인 Route Handler는 `next/root-params`를 쓸 수 없으므로 `[lang]` 세그먼트의 `params`로 언어를 받습니다
* 착수 조건: 마일스톤 1 배포 뒤 사람이 `/en`, 푸터 언어 전환, 영어 404, 한국어 기존 주소를 화면으로 확인했어야 합니다(issue-map 착수 조건)

---

* 선행: <issue id="e0cae22b-916d-419f-9245-32b8931701d2" label="APP-1280" href="https://linear.app/minswon/issue/APP-1280/랜딩-영어판과-한국어-문구-정리" />(사람 확인 포함)
* 후속: 없음
* 우선순위: 3 Medium — 초안·PRD에 이슈별 긴급도 근거가 없어 기본값으로 둡니다
* PRD: docs `projects/PRO-66-웹-국제화/prd.md`
* 프로젝트 문서: docs `projects/PRO-66-웹-국제화/docs/architecture.md`(1·8절, 문구 기준), `projects/PRO-66-웹-국제화/docs/rollout.md`

Source: PRO-66-I04 · docs `projects/PRO-66-웹-국제화/docs/issues/PRO-66-I04-help-en.md` @ `16c09a6d`
```

### Linear 댓글 원문

#### 댓글 be87a0dd-1ccf-4fb3-a1dd-4952e305052a

```json
{
  "id": "be87a0dd-1ccf-4fb3-a1dd-4952e305052a",
  "attachments": [],
  "createdAt": "2026-10-21T13:18:13.969Z",
  "updatedAt": "2026-10-21T13:18:13.945Z",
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
머지: https://github.com/team-minswon/heymoa-web/commit/f5a73c43 (dev·main, 2026-10-21)

**된 것**
- 가이드 32개 주제 영어판, 언어별 검색 색인·캐시·링크, PostHog 가이드 이벤트의 `/en` 주제 분류와 `language` 속성
- 한국어 가이드 문구 12곳 정리

**안 된 것**
- 영어 본문 원어민 검수는 하지 않았습니다

**설계와 달라진 것**
- 가이드 공유 이미지 주소 끝에 `/card`가 붙어 기존 og:image URL이 바뀌었습니다
```

#### 댓글 2599165b-c3d8-44d9-a7ba-9b13ddc8c56b

```json
{
  "id": "2599165b-c3d8-44d9-a7ba-9b13ddc8c56b",
  "attachments": [],
  "createdAt": "2026-10-21T12:52:40.290Z",
  "updatedAt": "2026-10-21T12:52:40.263Z",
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
착수합니다. 브랜치 `feature/app-1282-help-en`(기준 `pro-66/web-i18n` a8f3e77d).

- 영어 본문은 `content/help/en/<그룹>/<slug>.md`에 두고, 로더·그룹·주제 메타를 언어별로 읽습니다. 섹션 id·주소는 한국어와 같습니다.
- 가이드 화면 문구는 `messages/{ko,en}/help.json` 이름공간으로 옮기고, 내부 링크·검색 색인(`/en/help/search-index.json`)·클라이언트 캐시 키를 언어별로 나눕니다.
- `helpLocation`이 언어 접두사를 떼고 같은 group·slug를 내며, 가이드 이벤트에 `language`를 더합니다(이벤트 이름 그대로).
- 대시보드 영어판이 없으므로 영어 가이드는 버튼 이름을 영어로 옮기고, 허브 첫 화면에 "앱은 아직 한국어" 안내 한 줄을 둡니다. 이미지·영상은 한국어 화면을 그대로 씁니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1282",
  "uuid": "a4f66cd0-188c-4ae8-b409-566aee8fdc04",
  "title": "사용 가이드 영어판과 언어별 검색·계측",
  "projectMilestone": {
    "id": "9623ba9d-9065-42ba-98ae-389df7ccb0d0",
    "name": "2 · 다운로드·약관·가이드"
  },
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1282/사용-가이드-영어판과-언어별-검색계측",
  "gitBranchName": "feature/app-1282-사용-가이드-영어판과-언어별",
  "createdAt": "2026-10-21T11:24:08.440Z",
  "updatedAt": "2026-11-05T08:49:15.037Z",
  "archivedAt": null,
  "completedAt": "2026-10-21T13:18:15.417Z",
  "startedAt": "2026-10-21T12:52:37.066Z",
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
        "id": "1a84957b-42f3-41b0-a825-cb56849ce7b3",
        "name": "Backlog",
        "type": "backlog"
      },
      "startedAt": "2026-10-21T11:24:08.440Z",
      "endedAt": "2026-10-21T12:52:37.083Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-21T12:52:37.083Z",
      "endedAt": "2026-10-21T13:18:15.442Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-21T13:18:15.442Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-66] 웹 국제화(한국어·영어)",
  "projectId": "94d17c06-84c4-46a3-bd66-4574ae54d52a",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "41437c18-1da5-4b1c-8206-958bf0fc96c5",
  "relations": {
    "blocks": [],
    "blockedBy": [
      {
        "id": "APP-1280",
        "title": "랜딩 영어판과 한국어 문구 정리"
      }
    ],
    "relatedTo": [
      {
        "id": "APP-1511",
        "title": "영어 사용 가이드의 이미지와 영상이 한국어 화면으로 나옵니다"
      },
      {
        "id": "APP-1296",
        "title": "영어 사용 가이드의 「시작하기」 그룹과 첫 페이지가 같은 제목(Getting started · HeyMoa Guide)이라 검색 결과에서 구분되지 않습니다"
      }
    ],
    "duplicateOf": null
  }
}
```
