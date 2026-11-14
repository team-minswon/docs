# APP-1419 — 마케팅 면 404 를 정적으로 굳히고 지운 페이지별 OG 이미지 주소를 메인 공유 이미지로 301

갱신: 2026-11-14

[PRD](../../linear-prd-2026-11-14.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1419/마케팅-면-404-를-정적으로-굳히고-지운-페이지별-og-이미지-주소를-메인-공유-이미지로-301)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

<issue id="0b2dee76-85c4-4e23-aa5d-cb8d33481ae2" label="APP-1418" href="https://linear.app/minswon/issue/APP-1418/마케팅-면을-정적으로-굳히고-proxy-를-제품-면에만-걸어-vercel-fluid-active-cpu-줄이기" /> 뒤에도 운영 Vercel 로그에 404 응답이 함수(ƒ)로 렌더되며 CPU 를 쓴다. 예: `/meta.json`, `/ko/help/situations/record-call-audio/o…`(<issue id="001ee868-ff0c-4a3d-9029-69e3d300b51b" label="APP-1400" href="https://linear.app/minswon/issue/APP-1400/공유-이미지og를-메인-페이지-그림-하나로-통일" /> 에서 지운 페이지별 `opengraph-image` 주소를 Meta·Slack 등이 캐시해 다시 요청하는 것으로 추정, `/ko/…` 는 한국어 rewrite 뒤 내부 경로).

## 원인

* 마케팅 면 `app/[lang]/[...rest]` · `app/[lang]/not-found.tsx` · `app/global-not-found.tsx` 가 `cookies()`(쿠키 언어, AppShell 의 SSR 유저 조회)로 동적이라 스캐너·옛 링크 요청마다 함수가 돈다.

## 할 일

* 404 를 정적으로 — 동적 API 를 빼고 정적 렌더, CDN 캐시 헤더 확인, 상태 코드 404 유지.
* 지운 페이지별 OG 주소(`/help/**/opengraph-image*`, `/download/opengraph-image*`, `/en/…` 동일)를 `next.config` redirects 로 `/opengraph-image.png` 에 301. 함수 없이 Vercel 라우팅에서 처리되는지 확인.
* `/meta.json` 같은 스캐너 경로는 정적 404 로 충분한지 판단.
* 빌드 표 전후(ƒ→○), 운영 `curl -I` 로 404·301·캐시 헤더 확인.

## 결과 (main efea970f, Vercel success)

* `app/[lang]/[...rest]` 삭제 — 언어 아래 없는 주소도 라우팅 단계에서 전역 404 로. `global-not-found` 에서 cookies() 제거, 언어별 본문을 미리 그려 두고 인라인 스크립트가 주소 접두사 → `heymoa-lang` 쿠키 → 한국어 순으로 골라 `<html lang>`·제목을 바꾼다(e2e i18n 영어 404·쿠키 404 통과).
* 빌드 경로 표: ƒ /\_not-found → ○, ƒ /\[lang\]/\[...rest\] 제거.
* 지운 OG 주소 `/(ko|en/)?(help|download)/**/opengraph-image*` → `/opengraph-image.png` 301(next.config redirects).
* 운영 curl: `/meta.json`·`/en/nope`·`/nope/x`·`/help/nope` 404, `cache-control: public, max-age=0, must-revalidate`, x-vercel-cache MISS→HIT(배포 전은 `private, no-store` + MISS). OG 3종 301 `location: /opengraph-image.png`, x-vercel-cache 없음(라우팅 처리). `scripts/check-route-status.mjs` 운영 19건 통과.
* `/meta.json` 같은 스캐너 경로는 별도 규칙 불필요 — 정적 404 CDN HIT. 단 확장자 없는 스캐너 경로(`/wp-admin`)는 proxy matcher 에 걸려 미들웨어가 한 번 돈다(이번 범위 밖).
* 게이트: test:run 3141·lint(기존 경고 1)·typecheck·build·e2e(i18n 포함 23건) 통과.
```

### Linear 댓글 원문

조회된 댓글 없음.

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1419",
  "uuid": "269ba855-5b80-4220-aeed-4d8f79603f57",
  "title": "마케팅 면 404 를 정적으로 굳히고 지운 페이지별 OG 이미지 주소를 메인 공유 이미지로 301",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1419/마케팅-면-404-를-정적으로-굳히고-지운-페이지별-og-이미지-주소를-메인-공유-이미지로-301",
  "gitBranchName": "feature/app-1419-마케팅-면-404-를-정적으로-굳히고",
  "createdAt": "2026-10-23T13:27:36.400Z",
  "updatedAt": "2026-10-30T04:17:20.062Z",
  "archivedAt": null,
  "completedAt": "2026-10-23T13:36:58.402Z",
  "startedAt": "2026-10-23T13:27:36.505Z",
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
  "attachments": [],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-23T13:27:36.400Z",
      "endedAt": "2026-10-23T13:36:58.414Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-23T13:36:58.414Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-65] 유입 분석과 광고 전환",
  "projectId": "0b725aa0-2f1a-43c4-ab0a-0745789a9b9e",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "41437c18-1da5-4b1c-8206-958bf0fc96c5",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1418",
        "title": "마케팅 면을 정적으로 굳히고 proxy 를 제품 면에만 걸어 Vercel Fluid Active CPU 줄이기"
      }
    ],
    "duplicateOf": null
  }
}
```

### 선정 당시 프로젝트·상위 이슈

```json
{
  "id": "APP-1419",
  "uuid": "269ba855-5b80-4220-aeed-4d8f79603f57",
  "title": "마케팅 면 404 를 정적으로 굳히고 지운 페이지별 OG 이미지 주소를 메인 공유 이미지로 301",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "status": "Done",
  "statusType": "completed",
  "project": "[PRO-65] 유입 분석과 광고 전환",
  "projectId": "0b725aa0-2f1a-43c4-ab0a-0745789a9b9e",
  "parentId": null,
  "createdAt": "2026-10-23T13:27:36.400Z",
  "updatedAt": "2026-10-30T04:17:20.062Z",
  "url": "https://linear.app/minswon/issue/APP-1419/마케팅-면-404-를-정적으로-굳히고-지운-페이지별-og-이미지-주소를-메인-공유-이미지로-301"
}
```
