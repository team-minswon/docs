# APP-1468 — 옛 홈 공유 이미지 주소가 404로 남아 있습니다

갱신: 2026-11-11

[PRD](../../linear-prd-2026-11-11.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1468/옛-홈-공유-이미지-주소가-404로-남아-있습니다)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

Search Console의 크롤링됨·현재 색인되지 않음 목록에 `/opengraph-image?4568eca8368142d7`와 `/opengraph-image?4a933a1097fa88c1`이 남아 있습니다. 현재 운영에서도 두 주소는 404입니다. <issue id="269ba855-5b80-4220-aeed-4d8f79603f57" label="APP-1419" href="https://linear.app/minswon/issue/APP-1419/마케팅-면-404-를-정적으로-굳히고-지운-페이지별-og-이미지-주소를-메인-공유-이미지로-301" />가 처리한 도움말·다운로드 공유 이미지와 달리 홈의 옛 동적 이미지 주소는 이동 규칙에 포함되지 않았습니다.

## 하는 것

- [X] 옛 홈 공유 이미지 `/opengraph-image`를 현재 공통 PNG로 301 이동합니다.
- [X] 쿼리 문자열이 붙은 옛 주소도 이동하고 현재 PNG 주소는 그대로 응답하는지 검증합니다.

## 안 하는 것

* 삭제된 해시 폰트를 임의의 다른 폰트로 이동하지 않습니다.
* 공개 HTML 페이지의 색인 설정은 변경하지 않습니다.

## 완료 기준

- [X] 운영 빌드에서 옛 주소는 한 번의 301 뒤 image/png 응답에 도달합니다.
- [X] 기존 도움말·다운로드 리디렉션과 현재 PNG 응답이 유지됩니다.

---

* 관련: <issue id="269ba855-5b80-4220-aeed-4d8f79603f57" label="APP-1419" href="https://linear.app/minswon/issue/APP-1419/마케팅-면-404-를-정적으로-굳히고-지운-페이지별-og-이미지-주소를-메인-공유-이미지로-301" />, <issue id="fdb367ba-f150-4760-9909-1f8d609ae9da" label="APP-1467" href="https://linear.app/minswon/issue/APP-1467/claude-seo-프로젝트-범위-설치와-seo-점검-절차" />
* 근거: [https://search.google.com/search-console/index/drilldown?resource_id=sc-domain%3Aheymoa.app&item_key=CAMYFyAC](<https://search.google.com/search-console/index/drilldown?resource_id=sc-domain%3Aheymoa.app&item_key=CAMYFyAC>)
```

### Linear 댓글 원문

#### 댓글 b56e0c9d-58d1-49ef-8c0f-898da4c1be4e

```json
{
  "id": "b56e0c9d-58d1-49ef-8c0f-898da4c1be4e",
  "attachments": [],
  "createdAt": "2026-10-30T04:41:16.072Z",
  "updatedAt": "2026-10-30T04:53:13.768Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "2180196e-15f1-4fb9-bad3-a6c546370cbe",
    "name": "minswon"
  },
  "onBehalfOf": null
}
```

```markdown
머지: [af999ea4](https://github.com/team-minswon/heymoa-web/commit/af999ea4fb2c8fa439d18b08c3c370318c7332f8)

사용자 요청에 따라 검증한 로컬 dev 묶음을 origin/main에 push했습니다. 원격 main의 끝 커밋은 1f7a0996입니다.

**된 것**
옛 홈 공유 이미지 두 주소가 공통 PNG로 301 이동하도록 수정했습니다. 운영 방식의 로컬 빌드에서 쿼리 보존·한 번의 리디렉션·최종 image/png 응답을 확인했고 기존 도움말·다운로드 이미지와 404 검사도 통과했습니다.

**검증**
단위 테스트 3,377개, 타입 검사, 빌드, 린트 오류 0건(기존 경고 2건), 새 목 서버 전체 E2E 289개 통과·1개 건너뜀을 확인했습니다. 병합 후 테스트한 브랜치와 파일 트리가 같은 것도 확인했습니다.

**안 된 것**
자동 배포 완료 여부와 검색 순위·유입 개선 효과는 아직 확인하지 않았습니다. 추가 Python·Chromium 런타임은 사용자 선택에 따라 설치하지 않았습니다.

**설계와 달라진 것**
없습니다.
```

#### 댓글 c50a07ef-0966-44cf-9f2a-29d3268553a7

```json
{
  "id": "c50a07ef-0966-44cf-9f2a-29d3268553a7",
  "attachments": [],
  "createdAt": "2026-10-30T04:17:32.378Z",
  "updatedAt": "2026-10-30T04:17:32.347Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "2180196e-15f1-4fb9-bad3-a6c546370cbe",
    "name": "minswon"
  },
  "onBehalfOf": null
}
```

```markdown
Search Console에 남은 홈 공유 이미지 두 주소가 운영에서 404인 것을 확인했습니다.
기존 도움말·다운로드 리디렉션은 정상이며 홈 주소만 빠져 있습니다.
같은 공용 리디렉션 목록에 정확한 경로 한 개를 추가하고 운영 빌드에서 쿼리 보존·PNG 응답까지 확인하겠습니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1468",
  "uuid": "d6725b81-2beb-4108-ba6a-9a44d2fcab9b",
  "title": "옛 홈 공유 이미지 주소가 404로 남아 있습니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1468/옛-홈-공유-이미지-주소가-404로-남아-있습니다",
  "gitBranchName": "feature/app-1468-옛-홈-공유-이미지-주소가-404로-남아",
  "createdAt": "2026-10-30T04:17:19.728Z",
  "updatedAt": "2026-10-30T04:53:13.768Z",
  "archivedAt": null,
  "completedAt": "2026-10-30T04:41:14.163Z",
  "startedAt": "2026-10-30T04:17:30.952Z",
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
    "Bug"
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
      "startedAt": "2026-10-30T04:17:19.728Z",
      "endedAt": "2026-10-30T04:17:30.966Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-30T04:17:30.966Z",
      "endedAt": "2026-10-30T04:41:14.184Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-30T04:41:14.184Z",
      "endedAt": null
    }
  ],
  "createdBy": "minswon",
  "createdById": "2180196e-15f1-4fb9-bad3-a6c546370cbe",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-65] 유입 분석과 광고 전환",
  "projectId": "0b725aa0-2f1a-43c4-ab0a-0745789a9b9e",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "06b3aa48-7203-4d2b-8bcc-a165d490a987",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1467",
        "title": "claude-seo 프로젝트 범위 설치와 SEO 점검 절차"
      },
      {
        "id": "APP-1419",
        "title": "마케팅 면 404 를 정적으로 굳히고 지운 페이지별 OG 이미지 주소를 메인 공유 이미지로 301"
      }
    ],
    "duplicateOf": null
  }
}
```
