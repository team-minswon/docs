# APP-1070 — 분석 이벤트·UTM·검색용 공개 페이지가 팀 문서에 정리돼 있지 않다

갱신: 2026-10-16

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1070/분석-이벤트utm검색용-공개-페이지가-팀-문서에-정리돼-있지-않다)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Done`, 우선순위 `Medium`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

```markdown
## 현상

PRO-58에서 분석과 검색 노출을 운영에 붙였지만, 무엇을 어디로 보내는지가 코드 주석(`heymoa-web/lib/analytics/track.ts`)과 Linear 댓글에만 흩어져 있습니다.

* GA4 · PostHog · Vercel · Search Console의 역할
* 이벤트 목록과 속성
* 검색에 열어 둔 공개 페이지와 막은 페이지
* UTM(`?utm_source=chatgpt` 등)으로 유입 경로를 보는 법

팀이 이 질문들에 답하려면 코드를 열어야 합니다.

## 하는 일

docs 레포 `projects/PRO-58-서비스-온보딩과-사용자-문서/`에 문서를 둡니다.

1. **검색용 공개 페이지**: sitemap에 든 페이지, noindex로 막은 경로와 이유, Search Console 등록 상태
2. **도구 역할표**: GA4 = 유입, PostHog = 제품 깔때기, Vercel = 성능, Search Console = 검색 노출
3. **이벤트 목록**: 이름 · 언제 · GA로도 가는지 · 속성. 보내지 않는 것(회의 제목·전사·이메일)도 적습니다
4. **UTM**: GA와 PostHog에서 각각 어디서 보는지, 링크를 만드는 규칙
5. **heymoa-server 핵심 이벤트 후보**: 서버만 아는 사건을 조사해 제안으로 적습니다. 구현은 따로 이슈로 둡니다

## 하지 않는 것

* 서버 이벤트 구현(별도 이슈)
* `product/definition/metrics.md`의 지표 정의 변경. 제품 지표 판단은 기획 문서가 맡습니다

## 완료 기준

* 위 다섯 가지가 docs 레포 한 문서에 있고, 정본(코드)이 어디인지 링크돼 있다.
```

## 댓글 원문

### 댓글 e1eb5a5c-69f7-46cc-9bc9-c1b741bb7ab7

```json
{
  "id": "e1eb5a5c-69f7-46cc-9bc9-c1b741bb7ab7",
  "attachments": [],
  "createdAt": "2026-10-12T06:08:12.366Z",
  "updatedAt": "2026-10-12T06:08:12.332Z",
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
머지: https://github.com/team-minswon/docs/pull/209 (`c61e5a9`)

**된 것**
- docs `projects/PRO-58-서비스-온보딩과-사용자-문서/docs/analytics-and-search.md` 한 문서에 다섯 가지를 모았습니다.
  1. 도구 역할표와 PostHog 프로젝트 설정
  2. 검색용 공개 페이지 6개, noindex로 막은 경로와 이유, Search Console 상태
  3. web 이벤트 28개(APP-1072로 7개 추가 포함)와 보는 곳
  4. UTM을 GA와 PostHog에서 보는 법, 링크 규칙(제안)
  5. heymoa-server 핵심 이벤트 후보(제안)
- 정본(heymoa-web 코드) 경로를 문서에 적었고, 링크 · 앵커 검사를 통과했습니다.

**안 된 것**
- 문서에 「미확인」으로 남긴 것이 셋입니다.
  - Search Console sitemap 처리 결과
  - UTM이 운영에서 실제로 찍히는지
  - 외부 도구 실행 결과를 서버가 아는지
- 서버 이벤트 구현은 APP-1071(Backlog)입니다. 「이용 통계 보내기」 거부를 서버에서 어떻게 다룰지부터 정해야 합니다.

**설계와 달라진 것**
- 이슈에 없던 「이벤트 보는 곳」 표를 사용자 요청으로 더했습니다. 「web 후보 이벤트」 절은 APP-1072에서 구현해 이벤트 표로 옮겼습니다.
```

### 댓글 c575aa47-3356-407f-b70d-149301ca2cde

```json
{
  "id": "c575aa47-3356-407f-b70d-149301ca2cde",
  "attachments": [],
  "createdAt": "2026-10-12T05:53:38.190Z",
  "updatedAt": "2026-10-12T05:53:38.059Z",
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
문서를 PR로 올렸습니다: https://github.com/team-minswon/docs/pull/209

- `projects/PRO-58-서비스-온보딩과-사용자-문서/docs/analytics-and-search.md`
- 1~4절(도구 역할 · 검색 공개 페이지 · web 이벤트 21개 · UTM)은 heymoa-web 코드와 운영 설정(10/12)을 보고 썼습니다.
- 5절 서버 이벤트 후보는 heymoa-server 코드(`972c310d`)를 읽고 고른 제안이고, 구현은 APP-1071로 나눴습니다.
- 미확인으로 남긴 것은 셋입니다.
  - Search Console sitemap 처리 결과
  - UTM이 운영에서 실제로 찍히는지
  - 외부 도구 실행 결과를 서버가 아는지
```

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1070",
  "uuid": "912f89e5-82a6-4370-8718-c3a2c2b3f7a0",
  "title": "분석 이벤트·UTM·검색용 공개 페이지가 팀 문서에 정리돼 있지 않다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1070/분석-이벤트utm검색용-공개-페이지가-팀-문서에-정리돼-있지-않다",
  "gitBranchName": "feature/app-1070-분석-이벤트utm검색용-공개-페이지가-팀-문서에",
  "createdAt": "2026-10-12T05:46:26.124Z",
  "updatedAt": "2026-10-12T06:07:35.162Z",
  "archivedAt": null,
  "completedAt": "2026-10-12T06:07:35.114Z",
  "startedAt": "2026-10-12T05:46:26.195Z",
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [],
  "attachments": [
    {
      "id": "f4796945-43c3-4c1a-ac72-a4d32bd641a8",
      "title": "[APP-1070] PRO-58 분석 이벤트 · UTM · 검색 공개 페이지 문서",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/209"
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
      "startedAt": "2026-10-12T05:46:26.124Z",
      "endedAt": "2026-10-12T06:07:35.143Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-12T06:07:35.143Z",
      "endedAt": null
    }
  ],
  "createdBy": "한지원",
  "createdById": "9fc83db1-4485-4e07-8473-a56682c5e20e",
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
      },
      {
        "id": "APP-1034",
        "title": "제품 분석(PostHog)이 없어 가입에서 첫 요약까지 이탈 지점을 모른다"
      },
      {
        "id": "APP-1036",
        "title": "검색에서 HeyMoa 가 안 나온다 (Search Console·검색용 정적 페이지 없음)"
      },
      {
        "id": "APP-1068",
        "title": "PostHog 키가 비어 있어 제품 분석 이벤트가 하나도 수집되지 않는다"
      },
      {
        "id": "APP-1072",
        "title": "화자 지정·결과 수정·외부 실행 승인·할 일 완료 같은 핵심 행동이 분석 이벤트에 없다"
      },
      {
        "id": "APP-1071",
        "title": "서버만 아는 사건(분석 완료·화자 분리·녹음 끊김·가입)이 PostHog에 없다"
      }
    ],
    "duplicateOf": null
  }
}
```
