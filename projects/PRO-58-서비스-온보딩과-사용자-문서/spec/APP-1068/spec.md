# APP-1068 — PostHog 키가 비어 있어 제품 분석 이벤트가 하나도 수집되지 않는다

갱신: 2026-10-16

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1068/posthog-키가-비어-있어-제품-분석-이벤트가-하나도-수집되지-않는다)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Done`, 우선순위 `Medium`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

```markdown
## 현상

<issue id="e8955ce0-7bdf-4b95-b581-28abbef75f3f" href="https://linear.app/minswon/issue/APP-1034/제품-분석posthog이-없어-가입에서-첫-요약까지-이탈-지점을-모른다">APP-1034</issue>에서 넣은 것들은 운영(dev·main `f621d89`)에 들어가 있습니다.

* 이벤트 이름 표
* 「이용 통계 보내기」 거부 토글
* 주소 쿼리 제거

그런데 `components/analytics/site-analytics.tsx`의 `POSTHOG_PROJECT_KEY`가 빈 문자열이라 PostHog를 초기화하지 않습니다. 그래서 아래 둘을 볼 곳이 없습니다.

* 가입 → 첫 녹음 → 첫 요약 깔때기
* 유입 경로별 실제 가입 수(<issue id="6163ed6c-2785-45a8-a3ab-7b31dcdb4f83" href="https://linear.app/minswon/issue/APP-1037/유입-분석-도구ga-등를-쓸지-정해지지-않아-사용자-유입을-모른다">APP-1037</issue>: 가입 완료는 PostHog로만 보냄)

## 하는 일

1. (사람) PostHog Cloud **US** 프로젝트를 팀 계정으로 만들고, 프로젝트 설정에서 「Discard client IP data」를 켭니다. 코드가 US 주소로 보내게 되어 있습니다.
2. (사람) 요금제의 이벤트 보관 기간과 처리방침 시행일을 정합니다.
3. 개인정보 처리방침 5·7절에 PostHog를 적습니다.
   * 수집 항목
   * 국외 이전(미국)
   * 거부 방법(내 계정 설정 「이용 통계 보내기」)
   * PostHog 연락처
   * 보관 기간
   * 시행일
4. 키와 처리방침 문안을 **한 커밋**으로 넣습니다. 키만 먼저 넣으면 처리방침에 적지 않은 사업자로 보내게 됩니다.
5. 운영에서 확인합니다.
   * 새 계정으로 가입부터 첫 요약 확인까지 이벤트가 PostHog에 들어오는지
   * 속성에 사용자가 쓴 글(제목·전사·이메일)이 없는지

## 같이 볼 것 (<issue id="e8955ce0-7bdf-4b95-b581-28abbef75f3f" href="https://linear.app/minswon/issue/APP-1034/제품-분석posthog이-없어-가입에서-첫-요약까지-이탈-지점을-모른다">APP-1034</issue>에서 남은 것)

* `할 일 완료`·`데스크톱 앱 연결` 이벤트
* 퍼널·유지 대시보드
* lab 배포가 `VERCEL_ENV=production` 조건에 걸리는지

## 하지 않는 것

* autocapture·세션 녹화·히트맵 켜기. 처리방침이 「회의 내용은 분석 도구로 보내지 않는다」고 약속합니다.
* `/ingest` 프록시. 광고 차단으로 덜 잡힌다는 근거가 생기면 따로 합니다.

## 완료 기준

* 운영에서 새 계정의 가입 → 첫 요약 확인이 PostHog 퍼널로 보인다.
* 처리방침에 PostHog가 적혀 있고 빈 자리(【】)가 없다.
```

## 댓글 원문

### 댓글 86a9b4cb-fe73-4fc2-9ea3-4e9379dbec45

```json
{
  "id": "86a9b4cb-fe73-4fc2-9ea3-4e9379dbec45",
  "attachments": [],
  "createdAt": "2026-10-12T05:27:28.042Z",
  "updatedAt": "2026-10-12T05:38:41.566Z",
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
머지: [ad42643](https://github.com/team-minswon/heymoa-web/commit/ad42643)(dev·main)

**된 것**
- PostHog 키를 `site-analytics.tsx`에 넣었습니다. 프로젝트는 Cloud US, 무료 요금제(보관 1년)이고 「Discard client IP data」를 켰습니다. 온보딩에서 autocapture·heatmaps·web vitals·Session Replay도 모두 껐습니다.
- 개인정보 처리방침을 고쳤습니다(시행일 2026-10-12).
  - 5조: PostHog로 보내는 항목과 「이용 통계 보내기」 거부 방법
  - 7조: 국외 이전(PostHog Inc., privacy@posthog.com, 미국, 1년)
  - 맨 위에 「변경 안내」를 둡니다. 문서 틀(`legal-document.tsx`)에 `notice`를 더했습니다.
- 처리방침에 빈 자리(【】)가 남지 않는지 vitest가 지킵니다. 게이트 5종을 통과했고 codex 리뷰에서 지적이 없었습니다.
- 운영 확인(10/12)
  - `/privacy`에 개정 안내와 시행일이 나옵니다.
  - PostHog Activity에 `$pageview`·`$pageleave`·`login_started`·`login_completed`·`$identify`·`onboarding_*`·`recording_started`·`summary_confirmed`가 들어왔습니다.
  - 로그인 뒤 사람은 userId(TSID)로 묶입니다.
  - 주소에는 쿼리가 실리지 않습니다(`/auth/callback`).
- 퍼널 insight 「가입 → 첫 녹음 → 첫 요약」(`login_completed` → `recording_started` → `summary_confirmed`)을 PostHog에 저장했습니다(10/12). 시험 계정 2명으로 단계별 숫자가 나오는 것까지 확인했습니다.

**안 된 것**
- `할 일 완료`·`데스크톱 앱 연결` 이벤트는 하지 않았습니다.
- 유지(retention)는 PostHog가 만든 기본 insight만 있고, 따로 맞춘 대시보드는 없습니다.
- lab 배포가 `VERCEL_ENV=production` 조건에 걸리는지 아직 확인하지 않았습니다. 걸리면 lab 방문이 운영 지표에 섞입니다.

**설계와 달라진 것**
- 이슈에는 시행일을 정하는 일만 적었는데, 처리방침 10절의 「미리 알린다」·「불리한 변경은 30일 전」 약속을 검토한 뒤 사람이 「오늘 바로 시행」을 골랐습니다. 대신 처리방침 맨 위에 개정 안내를 둡니다.
```

### 댓글 19d8caff-4b6a-4d48-b467-1f8bc4c48f21

```json
{
  "id": "19d8caff-4b6a-4d48-b467-1f8bc4c48f21",
  "attachments": [],
  "createdAt": "2026-10-12T05:18:07.411Z",
  "updatedAt": "2026-10-12T05:18:07.354Z",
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
착수합니다. PostHog Cloud US 프로젝트(무료 요금제, 보관 1년)가 만들어졌습니다.

1. `site-analytics.tsx`에 프로젝트 키를 넣습니다.
2. 같은 커밋에서 개인정보 처리방침 5·7절에 PostHog를 적습니다.
   - 7절의 이전받는 자는 PostHog Inc.(privacy@posthog.com)이고, 보관 기간은 1년입니다.
   - 시행일은 2026-10-12입니다.
   - 처리방침 맨 위에 개정 안내를 둡니다.
3. 처리방침에 빈 자리(【】)가 남지 않게 테스트로 막고, 게이트 5종과 codex 리뷰를 거쳐 dev·main에 올립니다.
4. 운영에서 첫 이벤트가 PostHog에 들어오는지 확인합니다.
```

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1068",
  "uuid": "957f5bc8-9dbc-4a49-9344-5780e060285f",
  "title": "PostHog 키가 비어 있어 제품 분석 이벤트가 하나도 수집되지 않는다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1068/posthog-키가-비어-있어-제품-분석-이벤트가-하나도-수집되지-않는다",
  "gitBranchName": "feature/app-1068-posthog-키가-비어-있어-제품-분석-이벤트가-하나도",
  "createdAt": "2026-10-12T05:07:58.186Z",
  "updatedAt": "2026-10-12T05:52:59.174Z",
  "archivedAt": null,
  "completedAt": "2026-10-12T05:27:29.239Z",
  "startedAt": "2026-10-12T05:18:06.030Z",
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
      "startedAt": "2026-10-12T05:07:58.186Z",
      "endedAt": "2026-10-12T05:18:06.045Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-12T05:18:06.045Z",
      "endedAt": "2026-10-12T05:27:29.256Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-12T05:27:29.256Z",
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
        "id": "APP-1069",
        "title": "온보딩·도움말·데스크톱 가이드를 사람이 직접 따라가 확인하지 않았다"
      },
      {
        "id": "APP-1034",
        "title": "제품 분석(PostHog)이 없어 가입에서 첫 요약까지 이탈 지점을 모른다"
      },
      {
        "id": "APP-1037",
        "title": "유입 분석 도구(GA 등)를 쓸지 정해지지 않아 사용자 유입을 모른다"
      },
      {
        "id": "APP-1071",
        "title": "서버만 아는 사건(분석 완료·화자 분리·녹음 끊김·가입)이 PostHog에 없다"
      },
      {
        "id": "APP-1070",
        "title": "분석 이벤트·UTM·검색용 공개 페이지가 팀 문서에 정리돼 있지 않다"
      }
    ],
    "duplicateOf": null
  }
}
```
