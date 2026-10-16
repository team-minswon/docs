# APP-1036 — 검색에서 HeyMoa 가 안 나온다 (Search Console·검색용 정적 페이지 없음)

갱신: 2026-10-16

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1036/검색에서-heymoa-가-안-나온다-search-console검색용-정적-페이지-없음)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Done`, 우선순위 `Medium`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

```markdown
## 현상

web 은 Next.js 인데 검색 노출을 위한 준비가 없습니다. 로그인 뒤 화면은 클라이언트 렌더링이라 검색 엔진이 읽을 내용이 없고, 소개·기능·사용법을 담은 **정적(SSG) 문서 페이지**가 없습니다. Google Search Console 도 등록하지 않아 색인 상태를 볼 수 없습니다.

## 하는 일 (초안, 설계로 확정)

* Google Search Console 도메인 등록과 소유 확인(DNS), 색인 상태·검색어 모니터링.
* 검색에 잡힐 **공개 정적 페이지**: 서비스 소개, 기능별 설명, 사용법·도움말(도움말 문서 이슈 <issue id="31d693b3-fa36-4aca-ba77-f40997b3c527" href="https://linear.app/minswon/issue/APP-1024/사용자가-읽을-도움말-문서가-없어-일반-기능-사용법을-어디서도-볼-수-없다">APP-1024</issue> 와 같은 콘텐츠를 재사용), 데스크톱 앱·외부 에이전트 안내. App Router 의 정적 생성(SSG/ISR)으로 서버 렌더된 HTML 이 나가야 합니다.
* 기술 SEO: 페이지별 `generateMetadata`(title·description·canonical·Open Graph), `sitemap.ts`, `robots.ts`(로그인 뒤 경로 `/w/**` 는 `noindex` 와 disallow), 구조화 데이터(JSON-LD `SoftwareApplication`·`FAQPage` 후보), 한국어 `lang`/`hreflang` 결정.
* 정적 문서 위치와 도구(MDX 등)는 도움말 문서 이슈의 위치 결정과 한 번에 정합니다.

## 하지 않는 것

* 로그인 뒤 화면(노트·전사 등)의 색인 — 개인 회의 내용이라 **절대 색인하지 않습니다**(`noindex` 를 테스트로 지킵니다).
* 광고·SEM.

## 완료 기준

* 공개 페이지가 서버 렌더 HTML 로 나가고 Search Console 에서 색인이 확인되며, `/w/**` 가 색인되지 않음을 확인했다.

## 정한 것

* 도움말은 heymoa-web 안 공개 정적 페이지 `/help`(<issue id="31d693b3-fa36-4aca-ba77-f40997b3c527" href="https://linear.app/minswon/issue/APP-1024/사용자가-읽을-도움말-문서가-없다">APP-1024</issue>)로 두고, sitemap에 `/download`·`/help`를 더합니다.
* `/w/**`·`/oauth/**`·`/invite`는 robots.txt `Disallow`가 아니라 **페이지 noindex**로 막습니다. `Disallow`는 크롤러가 noindex를 못 읽게 해서 이미 알려진 주소가 색인에 남습니다(`lib/site.ts`, <issue id="d212ec33-bdcf-4f46-baad-aa09cba61fd2" href="https://linear.app/minswon/issue/APP-642/siteconfigurl-이-박혀-있어-랩-호스트가-운영-canonicalsitemaprobots-를-광고한다">APP-642</issue>와 같은 이유). 공개 페이지가 같이 막히지 않는지까지 e2e로 지킵니다.
* Search Console 소유 확인은 DNS TXT(도메인 속성)로 합니다. 등록 뒤 `https://heymoa.app/sitemap.xml`을 제출하고 GA4와 연결합니다.

## 남은 것

* DNS 등록과 sitemap 제출
* 구조화 데이터(JSON-LD `SoftwareApplication`), `hreflang` 결정
```

## 댓글 원문

### 댓글 89f61f8a-842f-4b53-a2a6-f39560093e1d

```json
{
  "id": "89f61f8a-842f-4b53-a2a6-f39560093e1d",
  "attachments": [],
  "createdAt": "2026-10-12T04:04:19.138Z",
  "updatedAt": "2026-10-12T04:04:19.106Z",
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
머지: [f621d89](https://github.com/team-minswon/heymoa-web/commit/f621d890f7d372936e36cdadb1c6bc0b9d3b4d2a)(PRO-58 통합, dev·main) · 이슈 커밋 [493f9bd](https://github.com/team-minswon/heymoa-web/commit/493f9bd93702cb6f301f40156fb05d0efebb94c4)

**된 것**
- sitemap에 `/download`·`/help`·`/help/desktop`을 더했습니다(`/help/desktop`은 APP-1026). vitest가 목록을 지킵니다.
- `/w/**`·`/oauth/**`·`/invite`에 페이지 noindex를 걸었습니다(`lib/site.ts` `privateRouteMetadata`).
- robots.txt Disallow는 기존(`/auth/callback`·`/settings`) 그대로 두었습니다.
- `e2e/noindex.spec.ts`가 서버 HTML을 직접 읽어 확인합니다. 로그인 뒤 화면은 noindex이고, 공개 페이지(`/`·`/help`·`/help/desktop`·`/download`)는 막히지 않았는지 봅니다.
- 공개 문서 페이지는 `force-static`이라 서버에서 렌더한 HTML로 나갑니다.

**안 된 것**
- Search Console DNS TXT 등록, sitemap 제출, GA4 연결은 사람이 해야 합니다. 그래서 완료 기준의 「Search Console 색인 확인」도 아직입니다.
- JSON-LD `SoftwareApplication`과 `hreflang`은 하지 않았습니다.

**설계와 달라진 것**
- 초안에 있던 「`/w/**` disallow」는 하지 않았습니다. Disallow를 걸면 크롤러가 noindex를 못 읽습니다(「정한 것」 참고).
```

### 댓글 e4f5663a-0159-4ecc-88c1-e1422e0dacfb

```json
{
  "id": "e4f5663a-0159-4ecc-88c1-e1422e0dacfb",
  "attachments": [],
  "createdAt": "2026-10-09T07:43:59.484Z",
  "updatedAt": "2026-10-09T07:43:59.433Z",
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
착수합니다. 브랜치 `feature/app-1036-검색에서-heymoa-가-안-나온다-search-console검색용`. PRO-58은 프로젝트 브랜치 `pro-58/서비스-온보딩과-사용자-문서`에 이슈별 커밋을 모은 뒤 한 번에 dev로 올리므로, 이 브랜치도 거기서 따고 거기로 돌아갑니다.

- **sitemap**: `/download`와 APP-1024의 `/help`를 더합니다.
- **색인 제외**: `/w/**`·`/oauth/**`·`/invite`에 페이지 `noindex, nofollow`를 겁니다(`lib/site.ts`에 공용 값). robots.txt `Disallow`는 쓰지 않습니다 — 크롤러가 noindex를 못 읽게 됩니다(APP-642와 같은 이유).
- **테스트**: e2e가 서버 HTML의 robots 메타를 읽어, 위 경로는 noindex이고 `/`·`/help`·`/download`는 막히지 않았는지 봅니다.
- **이번에 안 하는 것**: JSON-LD(`SoftwareApplication`)는 가격 정보가 없어 리치 결과 대상이 아니라 미룹니다. `hreflang`은 한국어 한 가지라 두지 않습니다(`<html lang="ko">`는 이미 있음).
- **머지 뒤 직접 할 일**: Search Console 도메인 속성(DNS TXT) 등록, `https://heymoa.app/sitemap.xml` 제출, GA4 연결, 색인 확인 — 완료 기준의 「Search Console에서 색인 확인」은 운영 반영 뒤에 닫습니다.
```

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1036",
  "uuid": "3c7cb3ae-899f-4d66-acce-df2953a11781",
  "title": "검색에서 HeyMoa 가 안 나온다 (Search Console·검색용 정적 페이지 없음)",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1036/검색에서-heymoa-가-안-나온다-search-console검색용-정적-페이지-없음",
  "gitBranchName": "feature/app-1036-검색에서-heymoa-가-안-나온다-search-console검색용",
  "createdAt": "2026-10-09T05:41:35.883Z",
  "updatedAt": "2026-10-12T05:46:26.502Z",
  "archivedAt": null,
  "completedAt": "2026-10-12T04:04:30.757Z",
  "startedAt": "2026-10-09T07:43:58.187Z",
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
      "startedAt": "2026-10-09T05:41:35.883Z",
      "endedAt": "2026-10-09T07:43:58.210Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-09T07:43:58.210Z",
      "endedAt": "2026-10-12T04:04:30.772Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-12T04:04:30.772Z",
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
        "id": "APP-1026",
        "title": "데스크톱 앱 설치와 컴퓨터 소리 녹음 사용법 가이드가 없다"
      },
      {
        "id": "APP-1024",
        "title": "사용자가 읽을 도움말 문서가 없다"
      },
      {
        "id": "APP-1070",
        "title": "분석 이벤트·UTM·검색용 공개 페이지가 팀 문서에 정리돼 있지 않다"
      },
      {
        "id": "APP-1069",
        "title": "온보딩·도움말·데스크톱 가이드를 사람이 직접 따라가 확인하지 않았다"
      },
      {
        "id": "APP-1037",
        "title": "유입 분석 도구(GA 등)를 쓸지 정해지지 않아 사용자 유입을 모른다"
      }
    ],
    "duplicateOf": null
  }
}
```
