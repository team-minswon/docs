# 공개 페이지를 sitemap에 올리고 로그인 뒤 화면을 페이지 noindex로 막는다

- 이슈: [APP-1036](https://linear.app/minswon/issue/APP-1036) — 관련 [APP-642](https://linear.app/minswon/issue/APP-642)(비운영 배포 noindex 원칙) · [APP-1024](https://linear.app/minswon/issue/APP-1024)(`/help`) · [APP-1026](https://linear.app/minswon/issue/APP-1026)(`/help/desktop`)
- 프로젝트: [PRO-58 서비스 온보딩과 사용자 문서](../../prd.md) — 검색에 연 페이지 · 막은 페이지 · Search Console 상태는 [분석 이벤트 · UTM · 검색 노출](../../docs/analytics-and-search.md) 2절
- 영향받는 서비스: heymoa-web. 코드 밖 운영 작업: Google Search Console, Cloudflare DNS, Google Analytics 4
- 계약 변경: 없음
- 읽은 코드: heymoa-web `493f9bd` · `origin/dev @ 3934e2f`

## 무엇이 문제인가

- **sitemap이 공개 페이지를 다 싣지 않았다.** `app/sitemap.ts`에는 랜딩 · `/terms` · `/privacy` 세 개뿐이었다. 데스크톱 다운로드 `/download`(APP-895)와 도움말 `/help`(APP-1024)는 서버가 그린 공개 페이지인데 목록에 없었다.
- **로그인 뒤 화면이 운영에서 색인 허용으로 나갔다.** `/w/**`(워크스페이스 · 회의 · 노트), `/oauth/**`(외부 AI 앱 인가), `/invite`(초대)는 따로 지시가 없어 루트 레이아웃의 `robotsDirective`(운영에서 `index, follow`)를 그대로 받았다. 로그인하지 않으면 내용은 안 보이지만 주소는 검색에 잡힐 수 있고, `/invite`와 `/oauth/**`는 주소에 토큰 · 인가 값이 실린다.
- 이 경로들이 색인되지 않는지 확인하는 테스트가 없었다.
- **색인 상태를 보지 않았다.** Search Console 도메인 속성 `heymoa.app`의 소유 확인(Cloudflare DNS TXT)은 이미 돼 있었다. 누가 언제 등록했는지는 미확인이다. sitemap을 제출하지 않았고 GA4와도 연결하지 않았다.

## 이렇게 만든다

### 공개 페이지 목록

- `app/sitemap.ts`가 공개 페이지를 `siteConfig.url` 기준 주소로 싣는다. 이 이슈에서 `/download` · `/help`를 더했고, `/help/desktop`은 APP-1026이 더했다. 지금 목록은 분석 문서 2절에 있다.
- 단위 테스트 「공개 페이지를 운영 주소로 싣는다」(`app/robots.test.ts`)가 목록과 순서를 지킨다.
- `/download` · `/help` · `/help/desktop` · `/terms` · `/privacy`는 `force-static`이라 서버가 미리 그린 HTML로 나간다. 각 페이지의 title · description · canonical은 그 페이지를 만든 이슈가 이미 두어서 이 이슈는 손대지 않았다. 랜딩에는 `force-static`이 없다. 다만 cookies · headers 같은 요청 시점 값을 읽지 않는다.

### 로그인 뒤 화면은 페이지 noindex

- `lib/site.ts`에 `noindexDirective`(`index: false, follow: false`, googleBot도 같음)를 두었다. 그 위에 `privateRouteMetadata`를 만들었다. 비운영 배포의 `robotsDirective`도 같은 `noindexDirective`를 쓴다.
- 세 자리가 `metadata`로 `privateRouteMetadata`를 내보낸다: `app/w/[workspaceId]/layout.tsx`, `app/oauth/layout.tsx`, `app/invite/page.tsx`. 하위 세그먼트의 `robots`가 루트 레이아웃 값을 덮으므로 그 아래 모든 화면이 `noindex, nofollow`가 된다.
- **크롤링은 막지 않는다.** `app/robots.ts`는 `Allow: /`이고, 이 세 경로를 `Disallow`에 넣지 않는다. 크롤러가 페이지를 가져와야 noindex를 읽기 때문이다. APP-642가 비운영 배포에 세운 원칙과 같다. 코드 주석에도 이 이유를 적었다.
- `Disallow`는 예전 그대로 `/auth/callback` · `/settings` 둘만 남았다.

### 운영이 아닌 배포

APP-642(`e05ff05`)의 동작을 그대로 쓴다. `NEXT_PUBLIC_SITE_URL`이 `https://heymoa.app`이 아니면(lab 등) 모든 페이지가 `noindex`다. sitemap · robots.txt도 그 배포 자신의 주소를 가리킨다. 끝 슬래시는 떼고 비교한다. 비교가 어긋나면 운영 전체가 noindex로 빠지기 때문이다. `app/robots.test.ts`의 「색인 지시」 네 건이 이 동작을 지킨다.

### 검사

`e2e/noindex.spec.ts`가 브라우저 이동 없이 요청으로 서버 HTML을 받는다. 그 HTML에서 `<meta name="robots">` 값을 읽는다.

- 막을 경로: `/w/<id>`, `/w/<id>/tasks`, `/invite?token=…`, `/oauth/consent`. 값에 `noindex`가 있어야 한다.
- 열 경로: `/`, `/help`, `/help/desktop`, `/download`. 값이 정확히 `index, follow`여야 한다. 실수로 루트에 noindex를 걸면 운영 전체가 빠지므로 이 방향도 같이 본다.

### Search Console (사람 작업, 코드 밖)

도메인 속성 `heymoa.app`에 `https://heymoa.app/sitemap.xml`을 제출했다. Search Console을 GA4 속성과도 연결했다. 소유 확인은 기존 DNS TXT를 그대로 쓴다. 지금 상태와 보는 방법은 분석 문서 2절에 있다.

## 무엇을 포기했나

| 대안 | 왜 안 골랐나 |
|---|---|
| robots.txt `Disallow`로 `/w/` · `/oauth/` · `/invite`를 막는다 (이슈 초안이 이렇게 적었고, 커밋 전 첫 구현도 이 줄을 넣었다) | `Disallow`는 크롤링만 막는다. 크롤러가 noindex를 못 읽으니 이미 알려진 주소가 색인에 남는다. 당시 운영의 `/w/**`는 `index, follow`였으므로 `Disallow`만 얹으면 내용 없는 주소가 색인에 남을 수 있었다 |
| `Disallow`와 noindex를 같이 건다 | 위와 같은 이유로 noindex가 읽히지 않는다 |
| e2e에서 `page.goto`로 이동해 메타를 읽는다 | dev 서버가 처음 보는 라우트를 컴파일하면서 이동이 `ERR_ABORTED`로 끊긴 적이 있다. 크롤러가 읽는 것도 서버 HTML이라 요청으로 받아도 같은 것을 본다 |
| JSON-LD `SoftwareApplication`을 지금 넣는다 | 가격 정보가 없어 리치 결과 대상이 아니다 |
| `hreflang`을 둔다 | 페이지가 한국어 하나뿐이다. `<html lang="ko">`는 이미 있다 |

## 범위 밖

- 기능별 소개 정적 페이지. 이슈 초안의 「기능별 설명」이다. PRD가 JSON-LD · `hreflang`과 함께 검색 노출의 다음 단계로 남겼다. 아직 이슈가 없다.
- 로그인 뒤 화면을 서버에서 렌더링하는 것. noindex로 막으므로 필요하지 않다.
- 광고 · SEM.

## 어떻게 실패하나

- **새 비공개 경로가 noindex를 받지 못한다.** `/w/[workspaceId]` · `/oauth` · `/invite` 밖에 로그인 뒤 경로를 새로 만들면 루트의 `index, follow`를 받는다. e2e는 정해 둔 경로만 보므로 이것을 잡지 못한다. 코드 리뷰에서 걸러야 한다.
- **공개 페이지를 sitemap에 빼먹는다.** 단위 테스트는 적힌 목록만 지킨다. 새 페이지가 빠진 것은 잡지 못한다. 페이지가 사라지지는 않고 Google이 늦게 찾을 뿐이다.
- **이미 색인된 비공개 주소.** noindex는 Google이 그 주소를 다시 가져가야 반영된다. 이전에 `/w/**` 주소가 색인된 적이 있는지는 미확인이다. 남은 것이 있으면 Search Console 「URL 검사」로 다시 읽게 한다.
- **운영 `NEXT_PUBLIC_SITE_URL`을 틀리게 준다.** 운영 전체가 noindex가 된다. 끝 슬래시는 단위 테스트가 지킨다. 다른 철자는 지키지 못한다.
- 되돌리기: 코드만 바뀌고 데이터는 없다. 커밋을 되돌리면 된다.

## 열린 질문

- [ ] Search Console이 sitemap을 읽었고 공개 페이지가 색인됐는가. 제출 직후 상태는 「가져올 수 없음」이었고 이후는 미확인이다. 「Sitemaps」와 「색인 생성 → 페이지」로 확인한다.
- [ ] `/auth/callback` · `/settings`를 noindex로 옮길지. 지금은 `Disallow`만 있고 페이지에 noindex 메타가 없다. 운영 `/settings/integrations`도 `index, follow`로 나간다. 같은 원칙이면 이 둘도 크롤링을 열고 noindex를 거는 편이 맞다. 아직 정하지 않았다.
- [ ] 소유 확인 TXT 레코드를 누가 관리하는가. 미확인이다. 이 레코드를 지우면 Search Console 접근을 잃는다.

## 다 됐다고 판단하는 기준

- [x] 운영 `https://heymoa.app/sitemap.xml`에 공개 페이지 여섯 개가 있다.
- [x] 운영 `/w/<id>` · `/invite`의 서버 HTML이 `noindex, nofollow`이고 `/help`는 `index, follow`다. robots.txt는 `Allow: /`이며 `Disallow`는 `/auth/callback` · `/settings`뿐이다.
- [x] `e2e/noindex.spec.ts`와 `app/robots.test.ts`가 통과한다.
- [x] Search Console에 sitemap을 제출했고 GA4와 연결했다.
- [ ] Search Console에서 공개 페이지가 색인된 것을 확인했다. 이슈 완료 기준의 마지막 항목이다.

## 구현 기록

- 커밋: heymoa-web `493f9bd`. PRO-58 프로젝트 브랜치 `pro-58/서비스-온보딩과-사용자-문서`에 쌓았고, 통합 머지 `f621d89`로 dev · main에 들어갔다.
- 검증: 게이트 다섯 가지(단위 · lint · 타입 · 빌드 · e2e)를 통과했다. 새 noindex e2e 두 건도 포함이다. codex 리뷰는 1회였고 지적이 없었다.
- 이슈 본문과 달라진 것: 초안의 「`/w/**` disallow」는 하지 않았다. 초안의 기능별 소개 페이지 · JSON-LD · `hreflang`도 하지 않았다. 페이지별 metadata는 이미 있어 손대지 않았다.
- 구현 중 되돌린 것: 커밋 전 미리보기 단계에서 robots.txt에 세 경로의 `Disallow`를 넣었다. 레포 원칙(APP-642)과 어긋나는 것을 찾아 빼고, 페이지 noindex로 바꿨다.
- 후속: APP-1026(`986cbaa`)이 sitemap과 e2e 공개 목록에 `/help/desktop`을 더했다. sitemap 제출과 GA4 연결은 머지 뒤 사람이 했다.
- 운영 확인: `origin/dev @ 3934e2f` 시점에 운영 sitemap.xml · robots.txt · 메타 태그를 직접 받아 위 기준과 맞는 것을 봤다.

---

## Linear 원문 보존 (2026-10-16)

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
