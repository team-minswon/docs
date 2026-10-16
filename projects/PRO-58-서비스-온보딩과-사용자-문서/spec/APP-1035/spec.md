# APP-1035 — Vercel Analytics·Speed Insights 가 없어 성능을 배포별로 볼 수 없다

갱신: 2026-10-16

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1035/vercel-analyticsspeed-insights-가-없어-성능을-배포별로-볼-수-없다)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Done`, 우선순위 `Low`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

```markdown
## 현상

web 은 Vercel 에 배포되지만 Web Analytics·Speed Insights 를 쓰지 않아, 배포마다 Core Web Vitals(LCP·INP·CLS)와 주요 화면 방문이 어떻게 바뀌었는지 볼 수 없습니다. 지금 성능 문제는 사용자 제보로만 압니다.

## 하는 일 (초안)

* Vercel Web Analytics 와 Speed Insights 를 켜고(`@vercel/analytics`·`@vercel/speed-insights`), App Router 라우트 단위로 보이는지 확인합니다.
* 커스텀 이벤트(`track`)는 **제품 분석(PostHog 이슈)과 이름·속성 규약을 맞춘다**: 같은 사건을 두 곳에서 다른 이름으로 세지 않도록 어느 도구가 무엇을 맡는지 정합니다(예: Vercel = 성능·페이지뷰, PostHog = 제품 퍼널).
* 배포 단위 비교가 되도록 환경(production/preview)을 구분하고, 목·lab 환경은 보내지 않습니다.
* 사용자가 쓴 글·제목·이메일을 URL 이나 이벤트 속성에 싣지 않습니다(노트 URL 의 TSID 는 허용).

## 완료 기준

* 운영에서 방문과 Web Vitals 가 Vercel 대시보드에 보이고, 이벤트 규약 문서가 한 곳에 있다.
```

## 댓글 원문

### 댓글 0f295ecc-5c71-4a2f-803c-70f8fd1530c4

```json
{
  "id": "0f295ecc-5c71-4a2f-803c-70f8fd1530c4",
  "attachments": [],
  "createdAt": "2026-10-12T04:25:49.054Z",
  "updatedAt": "2026-10-12T04:25:49.021Z",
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
코드 변경 없이 닫습니다. `@vercel/analytics`·`@vercel/speed-insights`는 이 이슈 전부터 `components/analytics/site-analytics.tsx`에 붙어 있었습니다.

**된 것**
- 운영 `/_vercel/insights/script.js`·`/_vercel/speed-insights/script.js`가 200으로 응답합니다(10/12). Vercel 프로젝트에서 두 기능이 켜져 있다는 뜻입니다.
- Vercel 대시보드의 Analytics(방문·페이지별)와 Speed Insights(LCP·INP·CLS, 라우트별)에 운영 데이터가 들어오는 것을 사람이 확인했습니다(10/12).
- preview 배포는 지금처럼 수집하지 않습니다(`lib/analytics/should-collect.ts`). 브랜치를 올릴 때마다 운영 지표에 섞이지 않게 하려는 것입니다.
- 도구별 역할과 이벤트 규약은 APP-1037에서 정했고, 정본은 `lib/analytics/track.ts` 주석입니다. Vercel에는 맞춤 이벤트를 보내지 않습니다.

**안 된 것**
- 페이지뷰 주소의 초대 토큰 제거는 APP-1046으로 옮겼다가 위험이 낮아 취소했습니다. 그래서 Vercel 쪽도 그대로입니다.
- 배포 전 성능 비교가 필요해지면 preview에서 Speed Insights만 켜는 방안을 다시 봅니다.

**설계와 달라진 것**
- 초안의 「켜고 맞춘다」는 이미 되어 있어서, 운영 확인과 preview 정책만 남겼습니다(10/9 댓글).
```

### 댓글 8c40d5f0-1137-43bd-b26e-6d7028591b7d

```json
{
  "id": "8c40d5f0-1137-43bd-b26e-6d7028591b7d",
  "attachments": [],
  "createdAt": "2026-10-09T07:27:15.986Z",
  "updatedAt": "2026-10-09T07:27:15.943Z",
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
이슈 본문과 지금 코드를 맞춰 보고 범위를 줄입니다.

**이미 되어 있는 것**
- `@vercel/analytics`(2.0.1)·`@vercel/speed-insights`(2.0.0)가 `components/analytics/site-analytics.tsx`에 붙어 있고, `lib/analytics/should-collect.ts`(`VERCEL_ENV=production`)로 운영에서만 켜집니다.
- 도구별 역할(Vercel = 성능·페이지뷰, PostHog = 제품 깔때기, GA = 유입)은 APP-1037에서 정했습니다. Vercel에는 맞춤 이벤트를 보내지 않습니다.

**다른 이슈로 옮긴 것**
- 페이지뷰 주소에 초대 토큰·OAuth 값이 실리는 문제는 GA와 같은 방식으로 고치므로 APP-1046에서 함께 처리합니다(`<Analytics beforeSend>`).

**이 이슈에 남는 것**
- [ ] Vercel 프로젝트 대시보드에서 Web Analytics·Speed Insights가 켜져 있고, 운영 방문과 Web Vitals가 라우트별로 들어오는지 확인합니다. 코드만으로는 수집되지 않고 대시보드에서도 켜야 합니다.
- [ ] preview 배포 수집 정책을 정합니다. 지금은 일부러 끕니다 — 브랜치를 올릴 때마다 운영 지표에 섞였기 때문입니다(`should-collect.ts` 주석). 추천은 그대로 끄는 것입니다. 배포 전 성능을 비교해야 할 일이 생기면 Speed Insights만 preview에서 켜는 방안을 다시 봅니다.

위 두 가지가 끝나면 닫습니다.
```

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1035",
  "uuid": "740d6179-52d3-4fdb-a229-8bdfe3aaa7ed",
  "title": "Vercel Analytics·Speed Insights 가 없어 성능을 배포별로 볼 수 없다",
  "priority": {
    "value": 4,
    "name": "Low"
  },
  "url": "https://linear.app/minswon/issue/APP-1035/vercel-analyticsspeed-insights-가-없어-성능을-배포별로-볼-수-없다",
  "gitBranchName": "feature/app-1035-vercel-analyticsspeed-insights-가-없어-성능을-배포별로",
  "createdAt": "2026-10-09T05:41:28.461Z",
  "updatedAt": "2026-10-12T04:25:51.075Z",
  "archivedAt": null,
  "completedAt": "2026-10-12T04:25:51.056Z",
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
      "startedAt": "2026-10-09T05:41:28.461Z",
      "endedAt": "2026-10-12T04:25:51.068Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-12T04:25:51.068Z",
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
        "id": "APP-1037",
        "title": "유입 분석 도구(GA 등)를 쓸지 정해지지 않아 사용자 유입을 모른다"
      }
    ],
    "duplicateOf": null
  }
}
```
