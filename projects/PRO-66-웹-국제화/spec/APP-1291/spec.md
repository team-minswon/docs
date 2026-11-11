# APP-1291 — 영어판이 PUBLISHED_LOCALES 를 켜기 전까지 noindex 이고 sitemap·hreflang 에서 빠진다

갱신: 2026-11-11

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1291/영어판이-published-locales-를-켜기-전까지-noindex-이고-sitemaphreflang-에서-빠진다)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

영어 주소(`/en/...`)는 <issue id="95840958-865a-49e4-a562-0400a4fbe852" label="APP-1279" href="https://linear.app/minswon/issue/APP-1279/웹-국제화-기반과-마케팅-루트-분리" /> 배포(`f5a73c43`)부터 운영에 있지만, 검색 공개를 서버 환경 변수 `PUBLISHED_LOCALES`(기본 `ko`)로 가르는 구조라 값을 따로 켜지 않으면 영어 페이지가 `noindex` 이고 `sitemap.xml`·한국어 페이지 hreflang 에서 빠집니다. 공개 전환이 Vercel 환경 변수 변경과 재배포 한 번을 요구하고(`lib/i18n/locales.ts` `publishedLocales`, `lib/i18n/metadata.ts`, `app/sitemap.ts`), 설정이 빠지면 번역해 둔 영어판이 조용히 색인에서 빠진 채 남습니다.

사용자 결정(2026-10-21): 영어판 검색 공개는 설정 없이 자동으로 한다. 번역된 언어판(`LOCALES`)은 따로 켜지 않아도 색인 대상입니다.

## 하는 것

- [ ] `PUBLISHED_LOCALES` 와 `publishedLocales()` 를 지웁니다
- [ ] `localizedMetadata` 가 `LOCALES` 전부를 hreflang 에 싣고(`x-default` 는 한국어 주소) 언어판마다 자기 주소를 canonical 로 냅니다. 페이지 단위로 `robots` 를 내지 않습니다 — 운영이 아닌 배포의 noindex 는 루트 레이아웃이 그대로 겁니다
- [ ] `app/sitemap.ts` 가 모든 언어판을 싣고 항목마다 언어판끼리의 대응(`alternates.languages`)을 답니다
- [ ] 「공개 전 noindex」를 검증하던 vitest(`lib/i18n/routes.test.ts`, `app/robots.test.ts`, `app/[lang]/help/help-pages-en.test.tsx`)와 e2e(`e2e/i18n.spec.ts`)를 새 동작 검증으로 바꿉니다
- [ ] docs `PRO-66-웹-국제화/docs` 의 `architecture.md` 8절·`rollout.md`·`README.md`·`issue-map.md` 의 공개 플래그 설명을 정리하는 패치를 만듭니다(docs 레포 수정은 별도)

## 안 하는 것

* 번역이 덜 된 언어판을 가리는 장치. 언어를 `LOCALES` 에 더하는 것이 곧 공개입니다
* 공개를 되돌리는 환경 변수. 되돌리려면 코드 변경과 재배포가 필요합니다
* 대시보드·데스크톱 영어판(<issue id="9840eae5-b7c7-46aa-8985-b6672fc1db4c" label="APP-1285" href="https://linear.app/minswon/issue/APP-1285/제품-면-언어-결정과-계정-언어-연동" />·1286·1287). 이 변경과 별개로 보류 상태입니다

## 완료 기준

- [ ] 환경 변수 없이 `/en/help` 에 `noindex` 가 없고 self-canonical, `ko`·`en`·`x-default` hreflang 이 있으며 한국어 페이지 hreflang 에도 `en` 이 오릅니다 (e2e)
- [ ] `sitemap.xml` 이 마케팅 경로·가이드 주제 목록 × `LOCALES` 의 주소를 빠짐없이 한 번씩 싣고 항목마다 서로를 대응합니다 (vitest, `app/robots.test.ts`)
- [ ] 코드·`.env*`·테스트에 `PUBLISHED_LOCALES`·`publishedLocales` 가 남지 않습니다
- [ ] `pnpm test:run`·`pnpm lint`·`pnpm typecheck`·`pnpm build` 와 i18n 관련 e2e 통과

## 위험

* 이 변경이 운영에 올라가는 순간 영어 페이지가 색인·sitemap·hreflang 에 오릅니다. 대시보드 영어판(마일스톤 3)은 보류 중이라 영어 검색 유입자가 로그인 뒤 한국어 화면을 봅니다
* main push 는 Vercel 운영 배포 한도(Hobby 일일 한도)를 씁니다

---

* 선행: 없음 (<issue id="95840958-865a-49e4-a562-0400a4fbe852" label="APP-1279" href="https://linear.app/minswon/issue/APP-1279/웹-국제화-기반과-마케팅-루트-분리" /> 의 `PUBLISHED_LOCALES` 구조를 걷어냅니다)
* 관련: <issue id="95840958-865a-49e4-a562-0400a4fbe852" label="APP-1279" href="https://linear.app/minswon/issue/APP-1279/웹-국제화-기반과-마케팅-루트-분리" />(공개 플래그를 만든 이슈), <issue id="e0cae22b-916d-419f-9245-32b8931701d2" label="APP-1280" href="https://linear.app/minswon/issue/APP-1280/랜딩-영어판과-한국어-문구-정리" />\~1282(영어판 본문)
* 우선순위: 3 Medium — 장애가 아니라 공개 방식 정리입니다
* docs: `projects/PRO-66-웹-국제화/docs/architecture.md`(8절), `rollout.md`
```

### Linear 댓글 원문

#### 댓글 39e188c7-5987-46da-b067-6209ea39b9f1

```json
{
  "id": "39e188c7-5987-46da-b067-6209ea39b9f1",
  "attachments": [],
  "createdAt": "2026-10-21T15:47:49.915Z",
  "updatedAt": "2026-10-21T15:47:49.897Z",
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
머지: https://github.com/team-minswon/heymoa-web/commit/22d6bed6 (운영 반영 main `e318e5c0`)

**된 것**
- 영어판이 설정 없이 자동으로 공개됩니다. 운영에서 확인했습니다: sitemap.xml 86개 중 `/en` 43개, `/en`·`/en/help` 가 `index, follow`

**안 된 것**
- Search Console 사이트맵 재제출과 `/en` 색인 요청은 사람이 할 일로 남았습니다

**설계와 달라진 것**
- `PUBLISHED_LOCALES` 공개 플래그를 없앴습니다. 설계 문서 정리는 docs#245(`9a2716e3`)로 반영했습니다
```

#### 댓글 fdaa5dee-0652-45d7-b94e-941cd517c6cb

```json
{
  "id": "fdaa5dee-0652-45d7-b94e-941cd517c6cb",
  "attachments": [],
  "createdAt": "2026-10-21T13:48:08.406Z",
  "updatedAt": "2026-10-21T13:48:08.389Z",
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
착수합니다. 이전 세션이 남긴 `chore/publish-en` 워크트리의 WIP(`PUBLISHED_LOCALES` 제거, 테스트 미수정)를 이어받습니다.

1. `PUBLISHED_LOCALES`·`publishedLocales` 남은 참조를 코드·`.env*`·문서·테스트에서 찾습니다
2. 깨진 테스트(`routes.test.ts`·`robots.test.ts`·`help-pages-en.test.tsx`·`e2e/i18n.spec.ts`)를 지우지 않고 새 동작(영어판 항상 색인 대상, hreflang·sitemap 포함) 검증으로 바꿉니다
3. 게이트를 돌린 뒤 `[APP-1291]` 커밋 하나로 정리합니다. push·병합은 사용자 승인 뒤입니다
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1291",
  "uuid": "968963d0-217c-40fa-a4eb-a72ad68004b7",
  "title": "영어판이 PUBLISHED_LOCALES 를 켜기 전까지 noindex 이고 sitemap·hreflang 에서 빠진다",
  "projectMilestone": {
    "id": "472b1c54-1de6-49a0-a5d5-bf36d159b689",
    "name": "1 · 국제화 기반과 랜딩"
  },
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1291/영어판이-published-locales-를-켜기-전까지-noindex-이고-sitemaphreflang-에서-빠진다",
  "gitBranchName": "feature/app-1291-영어판이-published_locales-를-켜기",
  "createdAt": "2026-10-21T13:48:01.288Z",
  "updatedAt": "2026-10-21T15:48:03.743Z",
  "archivedAt": null,
  "completedAt": "2026-10-21T15:48:03.723Z",
  "startedAt": "2026-10-21T13:48:01.656Z",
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
  "attachments": [
    {
      "id": "a077b46b-e405-4710-8249-70903210fc52",
      "title": "[APP-1291] 영어판 검색 공개를 설정 없이 자동으로 하는 것에 맞춰 설계 문서 정리",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/245"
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
      "startedAt": "2026-10-21T13:48:01.288Z",
      "endedAt": "2026-10-21T15:48:03.739Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-21T15:48:03.739Z",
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
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1285",
        "title": "제품 면 언어 결정과 계정 언어 연동"
      },
      {
        "id": "APP-1280",
        "title": "랜딩 영어판과 한국어 문구 정리"
      },
      {
        "id": "APP-1279",
        "title": "웹 국제화 기반과 마케팅 루트 분리"
      },
      {
        "id": "APP-1294",
        "title": "다운로드·약관·개인정보 페이지를 공유하면 og:url·제목·설명이 홈 값으로 나갑니다"
      },
      {
        "id": "APP-1293",
        "title": "sitemap.xml 의 홈·다운로드·도움말·약관·개인정보 lastmod 가 내용과 무관하게 배포 시각이고, 가이드 JSON-LD 날짜도 영어판에 맞지 않습니다"
      }
    ],
    "duplicateOf": null
  }
}
```
