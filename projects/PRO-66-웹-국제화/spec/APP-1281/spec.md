# APP-1281 — 다운로드·약관·개인정보처리방침 영어판

갱신: 2026-11-11

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1281/다운로드약관개인정보처리방침-영어판)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

다운로드 페이지와 그 공유 이미지(`download/opengraph-image.tsx`), 약관·개인정보처리방침(`legal-document.tsx`)이 한국어 고정입니다. 이 이슈가 끝나면 `/en/download`, `/en/terms`, `/en/privacy`가 영어로 열립니다.

## 하는 것

- [ ] 다운로드 페이지, 공유 이미지 문구와 alt를 언어별로 냅니다
- [ ] 약관·개인정보처리방침 영어판을 쓰고, 영어판 머리에 법적 지위 고지를 둡니다
- [ ] 한국어 원문 중 화면 안내 문구(약관 본문 제외)를 문구 기준으로 정리합니다
- [ ] 해당 이름공간을 영어 키 완전성 테스트 대상에 더합니다

## 안 하는 것

* 한국어 약관 본문의 조항 내용 변경
* 사용 가이드: I04

## 완료 기준

- [ ] `/en/download`, `/en/terms`, `/en/privacy`의 본문·`<title>`·공유 이미지가 영어이고 화면 검사에서 한국어가 남지 않습니다
- [ ] `/en/download/opengraph-image`가 영어 이미지를 냅니다
- [ ] 한국어 세 주소의 본문과 상태 코드가 바뀌지 않습니다(약관 본문 diff 없음)
- [ ] `pnpm verify`, `pnpm test:run`이 통과합니다

## 위험과 열린 질문

* 약관 영어판의 법적 지위(프로젝트 문서 README 열린 결정, 추천: "한국어본이 우선한다" 고지)가 착수 전에 정해져야 합니다
* 착수 조건: 마일스톤 1 배포 뒤 사람이 `/en`, 푸터 언어 전환, 영어 404, 한국어 기존 주소를 화면으로 확인했어야 합니다(issue-map 착수 조건)

---

* 선행: <issue id="e0cae22b-916d-419f-9245-32b8931701d2" label="APP-1280" href="https://linear.app/minswon/issue/APP-1280/랜딩-영어판과-한국어-문구-정리" />(사람 확인 포함)
* 후속: 없음
* 우선순위: 3 Medium — 초안·PRD에 이슈별 긴급도 근거가 없어 기본값으로 둡니다
* PRD: docs `projects/PRO-66-웹-국제화/prd.md`
* 프로젝트 문서: docs `projects/PRO-66-웹-국제화/docs/architecture.md`(문구 기준)

Source: PRO-66-I03 · docs `projects/PRO-66-웹-국제화/docs/issues/PRO-66-I03-download-legal-en.md` @ `16c09a6d`
```

### Linear 댓글 원문

#### 댓글 75862a5b-416f-400c-84d4-a6552a10a977

```json
{
  "id": "75862a5b-416f-400c-84d4-a6552a10a977",
  "attachments": [],
  "createdAt": "2026-10-21T13:18:13.945Z",
  "updatedAt": "2026-10-21T13:18:13.919Z",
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
- `/en/download`, `/en/terms`, `/en/privacy` 영어판(한글 0건), 약관 영어판 머리에 한국어본 우선 고지
- 한국어 약관 본문은 바이트 단위로 그대로, 다운로드 한국어 문구는 정리

**안 된 것**
- 영어 법률 번역은 법률 검토를 받지 않았습니다

**설계와 달라진 것**
- 다운로드 공유 이미지 주소가 `/download/opengraph-image`로 바뀌었습니다
```

#### 댓글 8570706d-fb8f-4230-a1a1-7fa7545fede5

```json
{
  "id": "8570706d-fb8f-4230-a1a1-7fa7545fede5",
  "attachments": [],
  "createdAt": "2026-10-21T12:44:37.492Z",
  "updatedAt": "2026-10-21T12:44:37.472Z",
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
착수합니다. 브랜치 `feature/app-1281-download-legal-en`(기준 a8f3e77d, pro-66/web-i18n).
- 다운로드 페이지·공유 이미지·alt 문구를 `messages/{ko,en}/download.json`으로 옮기고 한국어 문구를 문구 기준으로 정리합니다.
- 약관·개인정보처리방침 영어판은 `legal` 이름공간에 두고, 영어판 맨 위에 「참고용 번역이며 한국어본이 우선」 고지를 둡니다. 한국어 본문과 조항 번호·앵커는 그대로입니다.
- 새 이름공간을 영어 키 완전성 테스트 대상에 더하고, `/en/download`·`/en/terms`·`/en/privacy`에 한글이 남지 않는지 e2e로 봅니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1281",
  "uuid": "093295fd-ff31-40a0-b429-0c7c3b23822b",
  "title": "다운로드·약관·개인정보처리방침 영어판",
  "projectMilestone": {
    "id": "9623ba9d-9065-42ba-98ae-389df7ccb0d0",
    "name": "2 · 다운로드·약관·가이드"
  },
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1281/다운로드약관개인정보처리방침-영어판",
  "gitBranchName": "feature/app-1281-다운로드약관개인정보처리방침",
  "createdAt": "2026-10-21T11:23:57.676Z",
  "updatedAt": "2026-10-21T13:18:15.575Z",
  "archivedAt": null,
  "completedAt": "2026-10-21T13:18:15.537Z",
  "startedAt": "2026-10-21T12:44:35.047Z",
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
      "startedAt": "2026-10-21T11:23:57.676Z",
      "endedAt": "2026-10-21T12:44:35.067Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-21T12:44:35.067Z",
      "endedAt": "2026-10-21T13:18:15.567Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-21T13:18:15.567Z",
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
    "relatedTo": [],
    "duplicateOf": null
  }
}
```
