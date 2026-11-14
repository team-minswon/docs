# APP-1418 — 마케팅 면을 정적으로 굳히고 proxy 를 제품 면에만 걸어 Vercel Fluid Active CPU 줄이기

갱신: 2026-11-14

[PRD](../../linear-prd-2026-11-14.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1418/마케팅-면을-정적으로-굳히고-proxy-를-제품-면에만-걸어-vercel-fluid-active-cpu-줄이기)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

10-23 19:34 Vercel(minswon/heymoa-web, Hobby) 에서 Fluid Active CPU 무료 한도 4시간 중 75% 도달 경고. 초과하면 프로젝트가 자동 일시중지된다.

## 원인 (main 빌드 경로 표 기준)

* 랜딩 `/`·`/en`(`app/[lang]/page.tsx`) 이 ƒ(요청마다 SSR). `AppShell` 의 `getCurrentUserForSsr()` 가 `cookies()` 를 읽어 동적이 된다. 가장 많이 맞는 페이지다.
* 처리방침·약관 이전 판(`/privacy/[version]`, `/terms/[version]`) 도 같은 이유로 ƒ.
* `proxy.ts` matcher 가 마케팅 면 전부(정적 가이드 64쪽·랜딩·약관)에 걸려, 봇·사람의 문서 요청마다 함수가 돈다. 마케팅 면은 서버에서 로그인 상태를 읽지 않으므로 SSR 전 토큰 갱신이 필요 없다(클라이언트 fetcher 가 401 → refresh).

## 할 일

* 랜딩·이전 판을 `force-static` 으로(다른 마케팅 페이지와 같은 방식). 로그인 상태는 클라이언트가 채운다 — 랜딩 CTA 에 `checking` 상태 처리.
* proxy matcher 에서 마케팅 경로(`/`, `/en/**`, `/help/**`, `/download/**`, `/terms/**`, `/privacy/**`) 제외. 제품 면은 그대로.
* 빌드 전후 경로 표 비교.

## 결과 (main 28631f14, Vercel success)

* 빌드 경로 표: ƒ→● 3개 경로(`/[lang]` 2쪽, `/privacy/[version]` 10쪽, `/terms/[version]` 8쪽).
* 운영: `/`·`/en` x-vercel-cache MISS → HIT. 404(`/nope`, `/en/nope`, 없는 판, `/en/privacy/<판>`) 그대로.
* 게이트: test:run·lint·typecheck·build 통과, e2e 핵심 10개 파일 114건 통과(download.spec.ts:121·skip-link.spec.ts:11 은 병렬에서만 흔들림, 단독 통과).
```

### Linear 댓글 원문

조회된 댓글 없음.

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1418",
  "uuid": "0b2dee76-85c4-4e23-aa5d-cb8d33481ae2",
  "title": "마케팅 면을 정적으로 굳히고 proxy 를 제품 면에만 걸어 Vercel Fluid Active CPU 줄이기",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-1418/마케팅-면을-정적으로-굳히고-proxy-를-제품-면에만-걸어-vercel-fluid-active-cpu-줄이기",
  "gitBranchName": "feature/app-1418-마케팅-면을-정적으로-굳히고-proxy-를",
  "createdAt": "2026-10-23T11:42:46.027Z",
  "updatedAt": "2026-11-04T09:46:38.652Z",
  "archivedAt": null,
  "completedAt": "2026-10-23T11:49:05.824Z",
  "startedAt": "2026-10-23T11:42:46.113Z",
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
      "startedAt": "2026-10-23T11:42:46.027Z",
      "endedAt": "2026-10-23T11:49:05.836Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-23T11:49:05.836Z",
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
        "id": "APP-1419",
        "title": "마케팅 면 404 를 정적으로 굳히고 지운 페이지별 OG 이미지 주소를 메인 공유 이미지로 301"
      }
    ],
    "duplicateOf": null
  }
}
```

### 선정 당시 프로젝트·상위 이슈

```json
{
  "id": "APP-1418",
  "uuid": "0b2dee76-85c4-4e23-aa5d-cb8d33481ae2",
  "title": "마케팅 면을 정적으로 굳히고 proxy 를 제품 면에만 걸어 Vercel Fluid Active CPU 줄이기",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "status": "Done",
  "statusType": "completed",
  "project": "[PRO-65] 유입 분석과 광고 전환",
  "projectId": "0b725aa0-2f1a-43c4-ab0a-0745789a9b9e",
  "parentId": null,
  "createdAt": "2026-10-23T11:42:46.027Z",
  "updatedAt": "2026-11-04T09:46:38.652Z",
  "url": "https://linear.app/minswon/issue/APP-1418/마케팅-면을-정적으로-굳히고-proxy-를-제품-면에만-걸어-vercel-fluid-active-cpu-줄이기"
}
```
