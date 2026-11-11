# APP-1279 — 웹 국제화 기반과 마케팅 루트 분리

갱신: 2026-11-11

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1279/웹-국제화-기반과-마케팅-루트-분리)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

`heymoa-web`은 루트 레이아웃 하나가 `<html lang="ko">`를 고정하고, 문구가 컴포넌트 안 한국어 문자열입니다. 영어 주소도, 언어 파일도, 언어 선택도 없습니다. 이 이슈가 끝나면 마케팅 면이 `/en` 아래에 존재하고(아직 검색 비공개), 이후 이슈들이 같은 언어 파일 구조에 문구를 옮길 수 있습니다. <issue id="b2e23653-8acb-417a-a42f-496baef31ebf" label="APP-1277" href="https://linear.app/minswon/issue/APP-1277/로그인-창-개인정보처리방침이용약관-동의-체크박스" />(로그인 동의 체크박스)도 이 언어 파일을 씁니다.

## 하는 것

- [ ] `next-intl`을 메시지·형식 처리용으로 들이고, `messages/<ko|en>/<이름공간>.json` 구조와 한국어 기준 키 타입, 영어 누락 시 한국어로 보이는 합치기를 둡니다
- [ ] 단계별 대상 이름공간 목록과 영어 키 완전성 테스트를 둡니다
- [ ] 마케팅 면을 `app/[lang]/` 루트로, 제품 면을 별도 루트 레이아웃으로 나눕니다
- [ ] 마케팅 경로 목록 하나에서 `next.config.ts` `beforeFiles` rewrite(한국어 무접두 → `/ko/...`), 랜딩 크롬 판정, sitemap을 만듭니다
- [ ] `/ko`, `/ko/...` → 무접두 주소 영구 이동, `/en/help/desktop` → `/en/help/start/desktop` 이동을 더합니다
- [ ] 404 네 경우(`architecture.md` 4절)를 현지화합니다. `global-not-found`는 `heymoa-lang` 쿠키만 읽습니다
- [ ] 랜딩 푸터에 언어 선택을 두고, 고르면 `heymoa-lang` 쿠키를 쓰고 같은 페이지의 다른 언어판으로 이동합니다
- [ ] 페이지 metadata(canonical, hreflang, robots)를 한 함수에서 만들고 `PUBLISHED_LOCALES`(기본 `ko`)로 영어판의 noindex·sitemap·hreflang 포함을 가릅니다
- [ ] `body`에 전역 줄바꿈 규칙을 두고 컴포넌트의 `break-keep`을 지웁니다
- [ ] 404·푸터·루트 레이아웃처럼 이 이슈가 만든 화면의 문구를 언어 파일로 옮깁니다

## 안 하는 것

* 랜딩 본문 번역과 문구 정리: I02
* 다운로드·약관·가이드 번역: I03, I04
* 제품 면 언어 결정(계정 연동)과 대시보드 문구: I07, I08. 이 이슈에서 제품 면은 루트만 나뉘고 한국어 그대로입니다
* `proxy.ts` 수정: 언어 처리를 넣지 않습니다(`architecture.md` 2절)

## 완료 기준

- [ ] `proxy.test.ts`가 수정 없이 통과합니다
- [ ] 정상·만료·일시 실패·폐기 토큰·mock 다섯 경우를 일반 요청과 prefetch 요청으로 여는 e2e가 통과합니다. prefetch에서 토큰 갱신이 일어나지 않고, 일반 요청에서 갱신 쿠키가 SSR과 브라우저에 전달됩니다
- [ ] 변경 전 운영 `sitemap.xml`의 모든 주소와 `/help/desktop`이 변경 전과 같은 상태 코드·이동 목적지를 냅니다(e2e)
- [ ] `/en`, `/en/download`, `/en/help`, `/en/terms`, `/en/privacy`가 `<html lang="en">`으로 열립니다(본문은 한국어여도 됨)
- [ ] `/ko/help`가 `/help`로 영구 이동합니다
- [ ] `/en/없는-주소`, `/en/w/x`는 직접 진입과 앱 안 이동 모두에서 영어 404 본문·`lang="en"`·`/en` 홈 링크·HTTP 404를 냅니다. `/없는-주소`는 쿠키가 없으면 한국어 404입니다
- [ ] 랜딩 푸터에서 English를 고르면 같은 페이지의 `/en` 주소로 이동하고 쿠키가 남습니다. `/en`에 직접 들어온 것만으로는 쿠키가 생기지 않습니다
- [ ] `PUBLISHED_LOCALES` 기본값에서 `/en` 페이지는 noindex이고 `sitemap.xml`과 한국어 페이지 hreflang에 영어 주소가 없습니다. `PUBLISHED_LOCALES=ko,en`으로 빌드하면 self-canonical, 상호 hreflang, sitemap 포함으로 바뀝니다
- [ ] 마케팅 경로나 가이드 주제를 목록에 더했는데 sitemap에 없으면 테스트가 실패합니다
- [ ] 회의록 삭제 확인창 같은 긴 문구에서 한국어 낱말이 줄 끝에서 갈리지 않고, `break-keep` 클래스가 코드에 남지 않습니다
- [ ] `pnpm verify`, `pnpm test:run`, `pnpm test:e2e`가 통과합니다

## 위험과 열린 질문

* 마케팅 루트 레이아웃에서 `notFound()`를 부를 때 `global-not-found`가 그려지는지 spec 단계에서 Next 16.3.8로 확인합니다. 안 되면 `generateStaticParams`와 `dynamicParams = false`로 언어를 제한하는 방식을 비교합니다
* 제품 루트 분리 후 e2e 전체가 회귀 검사입니다. 루트 사이 이동이 전체 페이지 로드가 되는 지점(랜딩→대시보드)을 확인합니다

---

* 선행: 없음
* 후속: <issue id="e0cae22b-916d-419f-9245-32b8931701d2" label="APP-1280" href="https://linear.app/minswon/issue/APP-1280/랜딩-영어판과-한국어-문구-정리" />
* 관련: <issue id="b2e23653-8acb-417a-a42f-496baef31ebf" label="APP-1277" href="https://linear.app/minswon/issue/APP-1277/%EB%A1%9C%EA%B7%B8%EC%9D%B8-%EC%B0%BD-%EA%B0%9C%EC%9D%B8%EC%A0%95%EB%B3%B4%EC%B2%98%EB%A6%AC%EB%B0%A9%EC%B9%A8%EC%9D%B4%EC%9A%A9%EC%95%BD%EA%B4%80-%EB%8F%99%EC%9D%98-%EC%B2%B4%ED%81%AC%EB%B0%95%EC%8A%A4" />(로그인 동의 체크박스 — 문구를 이 이슈의 언어 파일에 둡니다. 먼저 병합되면 이 이슈가 그 문구를 언어 파일로 옮깁니다)
* 우선순위: 3 Medium — 초안·PRD에 이슈별 긴급도 근거가 없어 기본값으로 둡니다
* PRD: docs `projects/PRO-66-웹-국제화/prd.md`
* 프로젝트 문서: docs `projects/PRO-66-웹-국제화/docs/architecture.md`(1·2·3·4·8절, 전역 줄바꿈), `projects/PRO-66-웹-국제화/docs/rollout.md`

Source: PRO-66-I01 · docs `projects/PRO-66-웹-국제화/docs/issues/PRO-66-I01-i18n-foundation.md` @ `16c09a6d`
```

### Linear 댓글 원문

#### 댓글 2289b867-a41d-4834-abe6-6272ba28e678

```json
{
  "id": "2289b867-a41d-4834-abe6-6272ba28e678",
  "attachments": [],
  "createdAt": "2026-10-21T13:18:16.355Z",
  "updatedAt": "2026-10-21T13:18:16.302Z",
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
- 마케팅 면이 `app/[lang]` 루트로 분리돼 `/en` 주소가 생겼고, 푸터 언어 선택·hreflang·sitemap(`PUBLISHED_LOCALES` 기본 ko, 영어 noindex)·404 현지화·전역 줄바꿈이 들어갔습니다
- 운영 빌드에서 기존 sitemap 43개 주소 200, 없는 주소 9가지 404, 가이드 정적 파일 content-type 정상을 `scripts/check-route-status.mjs`로 확인했습니다

**안 된 것**
- `[lang]` 아래 `notFound()` 404는 상태 코드는 404지만 서버 HTML 본문이 비어 클라이언트가 그립니다
- 목 모드 배포에서는 없는 주소가 200입니다
- 데스크톱 앱에서 녹음 중에는 사이트 페이지가 열리지 않고 안내 토스트만 뜹니다(새 창 정책은 APP-1287)

**설계와 달라진 것**
- 마케팅 rewrite를 `beforeFiles`가 아니라 `afterFiles`로 둡니다(public 파일을 가로채던 회귀)
- 루트 레이아웃 `notFound()` 불가로 `generateStaticParams`+`dynamicParams=false`, 랜딩은 page에서 직접 `notFound()`
- 설계 문서 architecture.md 반영 완료
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1279",
  "uuid": "95840958-865a-49e4-a562-0400a4fbe852",
  "title": "웹 국제화 기반과 마케팅 루트 분리",
  "projectMilestone": {
    "id": "472b1c54-1de6-49a0-a5d5-bf36d159b689",
    "name": "1 · 국제화 기반과 랜딩"
  },
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1279/웹-국제화-기반과-마케팅-루트-분리",
  "gitBranchName": "feature/app-1279-웹-국제화-기반과-마케팅-루트-분리",
  "createdAt": "2026-10-21T11:23:32.185Z",
  "updatedAt": "2026-10-21T13:48:01.920Z",
  "archivedAt": null,
  "completedAt": "2026-10-21T13:18:17.648Z",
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
    "heymoa-web",
    "Feature"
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
      "startedAt": "2026-10-21T11:23:32.185Z",
      "endedAt": "2026-10-21T13:18:17.667Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-21T13:18:17.667Z",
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
    "blocks": [
      {
        "id": "APP-1280",
        "title": "랜딩 영어판과 한국어 문구 정리"
      }
    ],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1291",
        "title": "영어판이 PUBLISHED_LOCALES 를 켜기 전까지 noindex 이고 sitemap·hreflang 에서 빠진다"
      },
      {
        "id": "APP-1285",
        "title": "제품 면 언어 결정과 계정 언어 연동"
      },
      {
        "id": "APP-1287",
        "title": "데스크톱 앱 언어 선택과 앱 문구 영어판"
      }
    ],
    "duplicateOf": null
  }
}
```
