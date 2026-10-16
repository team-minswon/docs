# APP-1037 — 유입 분석 도구(GA 등)를 쓸지 정해지지 않아 사용자 유입을 모른다

갱신: 2026-10-16

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1037/유입-분석-도구ga-등를-쓸지-정해지지-않아-사용자-유입을-모른다)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Done`, 우선순위 `Low`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

```markdown
## 현상

유입 경로(검색·링크·초대·데스크톱 앱 다운로드)별로 가입이 얼마나 되는지 볼 수 없습니다. 제품 분석(PostHog)·Vercel 분석·Search Console 이 각각 일부만 보여 주는데, **어느 도구가 무엇의 정본인지 정해져 있지 않습니다.**

## 하는 일 (초안)

* 유입 분석에 Google Analytics(GA4)를 따로 둘지, PostHog 의 웹 분석으로 충분한지 **먼저 결정**합니다. 둘 다 쓰면 동의 배너·이벤트 중복·개인정보 처리방침 갱신이 따라옵니다.
* UTM·초대 링크·다운로드 버튼 클릭을 같은 규약으로 세어 가입 전환에 잇습니다.
* 도구별 역할표(성능=Vercel, 제품 퍼널=PostHog, 검색=Search Console, 유입=결정 결과)를 문서 한 곳에 둡니다.

## 하지 않는 것

* 위 결정 없이 스크립트부터 추가하지 않습니다.

## 완료 기준

* 도구별 역할과 동의·개인정보 처리 방식이 문서로 정해지고, 유입별 가입 전환을 한 대시보드에서 본다.

## 정한 것

GA4(`G-YL06KCCE4N`)와 Vercel Analytics·Speed Insights는 이미 운영에서 켜져 있습니다(`components/analytics/site-analytics.tsx`, 운영에서만). 같은 사건을 두 도구가 따로 세지 않게 역할을 나눕니다.

| 무엇 | 정본 |
| -- | -- |
| 제품 깔때기 · 유입별 가입 전환 | PostHog — 모든 이벤트, UTM·referrer를 사람의 첫 값으로 남김 |
| 유입 경로 · 검색 유입 | GA4 — 페이지뷰와 `login_started`·`desktop_download_clicked`만. Search Console을 여기 연결 |
| 성능(Web Vitals) | Vercel Speed Insights · Analytics |
| 검색 노출 · 색인 | Search Console |

역할표의 정본은 코드 `lib/analytics/track.ts` 주석입니다. GA·Vercel 페이지뷰 주소에 초대 토큰이 실리는 문제는 토큰만으로 수락할 수 없어 위험이 낮아 닫았습니다( <issue id="7230a212-6f0b-433c-905d-582a2d9c8f6a" href="https://linear.app/minswon/issue/APP-1046/ga-%ED%8E%98%EC%9D%B4%EC%A7%80%EB%B7%B0-%EC%A3%BC%EC%86%8C%EC%97%90%EC%84%9C-%EC%B4%88%EB%8C%80-%ED%86%A0%ED%81%B0oauth-%EA%B0%92-%EC%A0%9C%EA%B1%B0">APP-1046</issue>).
```

## 댓글 원문

### 댓글 1bab389b-ead5-41ac-9c65-206ac58183bb

```json
{
  "id": "1bab389b-ead5-41ac-9c65-206ac58183bb",
  "attachments": [],
  "createdAt": "2026-10-12T04:20:49.217Z",
  "updatedAt": "2026-10-12T04:20:49.175Z",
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
머지: [f621d89](https://github.com/team-minswon/heymoa-web/commit/f621d890f7d372936e36cdadb1c6bc0b9d3b4d2a)(PRO-58 통합, dev·main). 구현은 APP-1034 커밋 [ea22c19](https://github.com/team-minswon/heymoa-web/commit/ea22c194bcb47031858f607def987ca521dd3266)에 들어 있습니다.

**된 것**
- 「정한 것」의 역할표대로 나눴습니다.
  - GA4에는 페이지뷰와 `GA_EVENTS` 두 개(`login_started`·`desktop_download_clicked`)만 갑니다.
  - 나머지 이벤트는 PostHog에만 갑니다.
- 역할표의 정본은 `lib/analytics/track.ts` 주석입니다. vitest가 「유입 이벤트만 GA로 간다」를 지킵니다.
- 운영 heymoa.app에 GA 스크립트(`G-YL06KCCE4N`)가 실려 있는 것을 10/12에 확인했습니다.
- 「이용 통계 보내기」를 끄면 GA로 가는 두 이벤트도 막힙니다. 페이지뷰는 그대로 갑니다.

**안 된 것**
- 완료 기준 「유입별 가입 전환을 한 대시보드에서 본다」는 아직입니다. 가입 완료(`login_completed`)와 첫 UTM은 PostHog로만 가는데, PostHog 키를 넣기 전이라 지금은 어디서도 볼 수 없습니다(APP-1034).
- GA 실시간 화면에서 두 이벤트가 실제로 찍히는지는 보지 않았습니다. GA 계정 접근이 없습니다.
- GA와 Search Console 연결은 Search Console 등록(APP-1036) 뒤에 사람이 합니다.

**설계와 달라진 것**
- 없습니다.
```

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1037",
  "uuid": "6163ed6c-2785-45a8-a3ab-7b31dcdb4f83",
  "title": "유입 분석 도구(GA 등)를 쓸지 정해지지 않아 사용자 유입을 모른다",
  "priority": {
    "value": 4,
    "name": "Low"
  },
  "url": "https://linear.app/minswon/issue/APP-1037/유입-분석-도구ga-등를-쓸지-정해지지-않아-사용자-유입을-모른다",
  "gitBranchName": "feature/app-1037-유입-분석-도구ga-등를-쓸지-정해지지-않아-사용자",
  "createdAt": "2026-10-09T05:41:41.341Z",
  "updatedAt": "2026-10-12T05:46:26.507Z",
  "archivedAt": null,
  "completedAt": "2026-10-12T04:20:51.051Z",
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
      "startedAt": "2026-10-09T05:41:41.341Z",
      "endedAt": "2026-10-12T04:20:51.066Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-12T04:20:51.066Z",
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
        "id": "APP-1036",
        "title": "검색에서 HeyMoa 가 안 나온다 (Search Console·검색용 정적 페이지 없음)"
      },
      {
        "id": "APP-1070",
        "title": "분석 이벤트·UTM·검색용 공개 페이지가 팀 문서에 정리돼 있지 않다"
      },
      {
        "id": "APP-1068",
        "title": "PostHog 키가 비어 있어 제품 분석 이벤트가 하나도 수집되지 않는다"
      },
      {
        "id": "APP-1034",
        "title": "제품 분석(PostHog)이 없어 가입에서 첫 요약까지 이탈 지점을 모른다"
      },
      {
        "id": "APP-1035",
        "title": "Vercel Analytics·Speed Insights 가 없어 성능을 배포별로 볼 수 없다"
      }
    ],
    "duplicateOf": null
  }
}
```
