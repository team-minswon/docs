# APP-1467 — claude-seo 프로젝트 범위 설치와 SEO 점검 절차

갱신: 2026-11-11

[PRD](../../linear-prd-2026-11-11.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1467/claude-seo-프로젝트-범위-설치와-seo-점검-절차)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

heymoa-web에는 페이지 메타데이터와 색인 제외 테스트가 있지만 SEO 전용 스킬과 운영 지표를 함께 확인하는 절차가 없습니다. claude-seo를 프로젝트 안에 설치하고 Search Console·GA4·PostHog와 운영 사이트를 근거로 개선 작업을 이어갈 수 있게 합니다.

## 하는 것

- [X] claude-seo를 출처와 커밋을 고정해 heymoa-web 범위에 설치합니다.
- [X] Codex·Claude의 기존 프로젝트 스킬 경로에서 실행하고 참조할 수 있게 합니다.
- [X] 운영 URL·색인·유입 지표의 점검 순서와 후속 이슈 기준을 남깁니다.

## 안 하는 것

* 다른 저장소나 사용자 전역의 스킬 설정은 변경하지 않습니다.
* 외부 유료 SEO 서비스나 새 분석 추적기를 추가하지 않습니다.

## 완료 기준

- [X] 프로젝트 스킬 경로가 유효하고 런타임 진단 명령이 실행됩니다.
- [X] 고정한 upstream 버전과 로컬 경로 변경을 확인할 수 있습니다.
- [X] SEO 점검에서 확인한 결함은 중복 확인 후 별도 Linear 이슈로 추적합니다.

---

* 선행: 없음
* 관련: <issue id="fdcf3005-3b6d-4834-bf73-93a5f397a789" label="APP-1235" href="https://linear.app/minswon/issue/APP-1235/heymoa헤이모아-검색-노출seo을-사이트-전체에서-높임" />, <issue id="15b11799-bc93-448d-9230-733702862aa2" label="APP-1293" href="https://linear.app/minswon/issue/APP-1293/sitemapxml-의-홈다운로드도움말약관개인정보-lastmod-가-내용과-무관하게-배포-시각이고-가이드-json-ld-날짜도" />, <issue id="efbe7f6c-3428-463e-8c75-f613393c7bb1" label="APP-1294" href="https://linear.app/minswon/issue/APP-1294/다운로드약관개인정보-페이지를-공유하면-ogurl제목설명이-홈-값으로-나갑니다" />, <issue id="8a500e2a-99f9-4d98-b7c4-adb165a2ed8f" label="APP-1295" href="https://linear.app/minswon/issue/APP-1295/로그인-뒤-화면초대인가-페이지가-noindex-이면서-홈을-canonical-로-내고-robotstxt-가-막은-두-경로의" />, <issue id="ff774ad2-ce91-4d52-91af-38cf36be24c0" label="APP-1296" href="https://linear.app/minswon/issue/APP-1296/영어-사용-가이드의-시작하기-그룹과-첫-페이지가-같은-제목getting-started-heymoa-guide이라-검색-결과에서" />
```

### Linear 댓글 원문

#### 댓글 f022d52f-7ddc-4627-8fea-9ec1786225c8

```json
{
  "id": "f022d52f-7ddc-4627-8fea-9ec1786225c8",
  "attachments": [],
  "createdAt": "2026-10-30T04:41:11.876Z",
  "updatedAt": "2026-10-30T04:53:10.598Z",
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
머지: [7730a82c](https://github.com/team-minswon/heymoa-web/commit/7730a82cb0cc016c4527ff75ae10ab86474c4e58)

사용자 요청에 따라 검증한 로컬 dev 묶음을 origin/main에 push했습니다. 원격 main의 끝 커밋은 1f7a0996입니다.

**된 것**
claude-seo 2.5.0을 upstream 커밋 고정으로 프로젝트에 설치했습니다. 26개 스킬과 Claude 에이전트 경로를 확인했고, 담당자·로컬 병합·브라우저/MCP 사용 기준을 운영 지침에 남겼습니다.

운영 기준선: 사이트맵 86개 URL 모두 200, 제목·설명 중복 없음, canonical·noindex 오류 없음. GSC 사이트맵 성공(발견 86), 색인 보고서 88개 색인·31개 제외(과거 이미지·폰트 등이 포함되어 공개 본문 누락과 같지 않습니다). GSC 3개월 실적은 62클릭·251노출이며 보이는 브랜드 검색어 heymoa는 23클릭·96노출입니다. GA4 지난 7일 Google 자연검색은 31세션, PostHog 10/23~29 자연검색은 8방문자·56페이지뷰입니다. 도구별 정의가 달라 합산하지 않습니다.
PageSpeed 모바일 단일 실험실 측정: 성능 85·접근성 100·SEO 100, LCP 1.4초·TBT 420ms·CLS 0.031. 보고서: https://pagespeed.web.dev/analysis/https-heymoa-app/q09kbz9xqh?form_factor=mobile
Google/ PostHog의 실제 사용자 Web Vitals는 데이터 부족으로 미측정입니다. 키워드별 페이지 배치와 콘텐츠 보강은 APP-1470에서 이어갑니다.

**검증**
단위 테스트 3,377개, 타입 검사, 빌드, 린트 오류 0건(기존 경고 2건), 새 목 서버 전체 E2E 289개 통과·1개 건너뜀을 확인했습니다. 병합 후 테스트한 브랜치와 파일 트리가 같은 것도 확인했습니다.

**안 된 것**
자동 배포 완료 여부와 검색 순위·유입 개선 효과는 아직 확인하지 않았습니다. 추가 Python·Chromium 런타임은 사용자 선택에 따라 설치하지 않았습니다.

**설계와 달라진 것**
없습니다.
```

#### 댓글 851f5d02-b033-4578-a575-c05d50fe750e

```json
{
  "id": "851f5d02-b033-4578-a575-c05d50fe750e",
  "attachments": [],
  "createdAt": "2026-10-30T04:35:53.325Z",
  "updatedAt": "2026-10-30T04:35:52.941Z",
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
검증 환경에서 운영 빌드 뒤 개발 서버를 재사용하자 가이드 정적 경로 생성 오류와 목 워크스페이스 로딩 실패가 반복되어 첫 E2E 실행을 중단했습니다.
생성된 `.next`를 정리하고 이 작업이 띄운 서버를 종료한 뒤, 목 모드를 명시한 새 서버에서 스모크 테스트를 재실행해 통과했습니다.
컴퓨터 부하를 줄여 워커 3개로 전체 290개 E2E를 다시 확인하고 있습니다. 제품 코드나 기존 테스트의 기대값은 이 문제 때문에 변경하지 않았습니다.
```

#### 댓글 5a98e4ce-0242-4e4e-9a1c-2f5b5f70706a

```json
{
  "id": "5a98e4ce-0242-4e4e-9a1c-2f5b5f70706a",
  "attachments": [],
  "createdAt": "2026-10-30T04:13:41.978Z",
  "updatedAt": "2026-10-30T04:13:41.953Z",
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
claude-seo upstream의 설치 구조와 프로젝트의 공유 스킬 경로를 확인했습니다.
전역 설정을 바꾸지 않고 프로젝트 하네스에 버전을 고정해 설치합니다.
Search Console·GA4와 운영 사이트 점검에서 확인한 결함은 별도 이슈로 나누어 처리하겠습니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1467",
  "uuid": "fdb367ba-f150-4760-9909-1f8d609ae9da",
  "title": "claude-seo 프로젝트 범위 설치와 SEO 점검 절차",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1467/claude-seo-프로젝트-범위-설치와-seo-점검-절차",
  "gitBranchName": "feature/app-1467-claude-seo-프로젝트-범위-설치와-seo",
  "createdAt": "2026-10-30T04:13:26.113Z",
  "updatedAt": "2026-10-30T04:53:10.598Z",
  "archivedAt": null,
  "completedAt": "2026-10-30T04:41:10.294Z",
  "startedAt": "2026-10-30T04:13:40.122Z",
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
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-30T04:13:26.113Z",
      "endedAt": "2026-10-30T04:13:40.143Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-30T04:13:40.143Z",
      "endedAt": "2026-10-30T04:41:10.308Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-30T04:41:10.308Z",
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
        "id": "APP-1295",
        "title": "로그인 뒤 화면·초대·인가 페이지가 noindex 이면서 홈을 canonical 로 내고, robots.txt 가 막은 두 경로의 noindex 는 읽히지 않습니다"
      },
      {
        "id": "APP-1235",
        "title": "HeyMoa·헤이모아 검색 노출(SEO)을 사이트 전체에서 높임"
      },
      {
        "id": "APP-1296",
        "title": "영어 사용 가이드의 「시작하기」 그룹과 첫 페이지가 같은 제목(Getting started · HeyMoa Guide)이라 검색 결과에서 구분되지 않습니다"
      },
      {
        "id": "APP-1294",
        "title": "다운로드·약관·개인정보 페이지를 공유하면 og:url·제목·설명이 홈 값으로 나갑니다"
      },
      {
        "id": "APP-1293",
        "title": "sitemap.xml 의 홈·다운로드·도움말·약관·개인정보 lastmod 가 내용과 무관하게 배포 시각이고, 가이드 JSON-LD 날짜도 영어판에 맞지 않습니다"
      },
      {
        "id": "APP-1470",
        "title": "검색 의도별 키워드 배치와 회의록 작성 가이드 보강"
      },
      {
        "id": "APP-1469",
        "title": "AI 회의록 가이드의 검색 제목과 확정 단계 정정"
      },
      {
        "id": "APP-1468",
        "title": "옛 홈 공유 이미지 주소가 404로 남아 있습니다"
      }
    ],
    "duplicateOf": null
  }
}
```
