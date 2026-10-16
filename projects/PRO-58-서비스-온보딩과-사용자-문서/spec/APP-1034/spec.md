# APP-1034 — 제품 분석(PostHog)이 없어 가입에서 첫 요약까지 이탈 지점을 모른다

갱신: 2026-10-16

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1034/제품-분석posthog이-없어-가입에서-첫-요약까지-이탈-지점을-모른다)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Done`, 우선순위 `Medium`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

```markdown
## 현상

사용자가 가입한 뒤 워크스페이스·프로젝트를 만들고 첫 회의를 녹음해 요약을 확인하기까지 어느 단계에서 멈추는지 볼 수단이 없습니다(온보딩 이슈 <issue id="77805086-0e9e-4363-b87b-588f2df368c0" href="https://linear.app/minswon/issue/APP-1023/처음-가입한-사용자가-첫-회의를-녹음해-요약을-받기까지-안내받지-못한다">APP-1023</issue> 의 완료 기준인 「가입 → 첫 녹음 → 첫 요약 확인 전환」을 잴 지표가 없음).

## 하는 일 (초안, 설계로 확정)

* PostHog(클라우드 또는 셀프호스트 선택) 도입: 이벤트 설계 먼저 — 가입, 워크스페이스·프로젝트 생성, 노트 생성, 녹음 시작·종료, 요약 열람, 검토 확정, 할 일 완료, 외부 에이전트 연결, 데스크톱 앱 연결.
* 식별: 사용자 id(TSID)만 식별자로 보내고 이메일·이름·회의 제목·전사·채팅 같은 **사용자가 쓴 글은 속성에 싣지 않는다**(`logging` 규칙과 같은 기준).
* 동의·옵트아웃: 쿠키 안내와 끄는 방법, 로컬·lab·목 환경에서는 꺼 둔다.
* 퍼널과 유지(retention) 대시보드 하나, 실패 이벤트(녹음 시작 실패·권한 거부)도 수집.

## 하지 않는 것

* 서버 이벤트 수집(필요해지면 별도), 세션 리플레이(개인정보 검토 뒤 별도 결정).

## 결정할 것

* 클라우드 vs 셀프호스트, 프록시(광고 차단 우회 여부), 이벤트 이름 규약, 데이터 보존 기간.

## 완료 기준

* 새 계정으로 가입 → 첫 요약 확인까지 이벤트가 퍼널로 보이고, 속성에 사용자가 쓴 글이 없음을 확인했다.

## 정한 것

* **이벤트**: `login_started`, `login_completed`(사람마다 처음 = 가입), `workspace_created`, `project_created`, `meeting_created`, `recording_started`, `recording_failed`(`reason`, 예: `NotAllowedError`), `meeting_ended`, `summary_viewed`, `summary_confirmed`, `invite_sent`, `invite_accepted`, `task_created`, `chat_message_sent`, `integration_connected`, `agent_connected`, `desktop_download_clicked`, `help_opened`, `onboarding_dismissed`, `onboarding_reopened`. 서버 변경 요청에서 나는 이벤트는 `lib/query/query-client.ts`의 `MutationCache.onSuccess` 한 곳에서 operationId 표로 냅니다.
* **속성**은 id·종류·개수만 싣습니다(`workspace_id`, `reason`, `provider`). 모든 이벤트에 `client`(web/desktop)를 붙입니다.
* **식별**은 userId만 쓰고, 로그아웃·세션 만료 때 초기화합니다.
* autocapture·세션 녹화·히트맵·dead click·설문은 끕니다. 전송 직전에 주소의 쿼리·해시를 지웁니다(초대 토큰, OAuth state).
* PostHog Cloud **US**, 프록시는 일단 두지 않습니다(광고 차단만큼 덜 잡히면 `/ingest` 프록시 추가).
* **거부 방법**: 내 계정 설정 「이용 통계 보내기」(브라우저별 localStorage `heymoa:analytics-opt-out`). 개인정보 처리방침 5·7절에 PostHog를 반영합니다.
* 수집은 기존 게이트대로 운영(`VERCEL_ENV=production`)에서만 켭니다.

## 남은 것

* `할 일 완료`·`데스크톱 앱 연결` 이벤트, 퍼널·유지 대시보드
* PostHog 프로젝트 생성 → 「Discard client IP data」 켜기 → 처리방침 7절의 PostHog 연락처·이벤트 보관 기간 채우기와 시행일 → 키 투입
* lab 배포가 `VERCEL_ENV=production` 조건에 걸리는지 확인
```

## 댓글 원문

### 댓글 74763f11-5318-4355-b0dc-0daf9ec55aa6

```json
{
  "id": "74763f11-5318-4355-b0dc-0daf9ec55aa6",
  "attachments": [],
  "createdAt": "2026-10-12T04:04:20.216Z",
  "updatedAt": "2026-10-12T04:04:20.176Z",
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
머지: [f621d89](https://github.com/team-minswon/heymoa-web/commit/f621d890f7d372936e36cdadb1c6bc0b9d3b4d2a)(PRO-58 통합, dev·main) · 이슈 커밋 [ea22c19](https://github.com/team-minswon/heymoa-web/commit/ea22c194bcb47031858f607def987ca521dd3266)

**된 것**
- `lib/analytics/track.ts`에 이벤트 이름 표를 두었습니다(APP-1023의 `onboarding_completed`까지 21개).
- 서버 변경 요청에서 나는 이벤트는 mutation operationId → 이벤트 표 한 곳에서 냅니다(`MutationCache.onSuccess`).
- PostHog 설정과 전송 처리
  - autocapture·세션 녹화·히트맵·dead click·설문과 `/flags` 요청을 껐습니다.
  - 전송 직전에 주소의 쿼리·해시를 지웁니다(초대 토큰, OAuth state).
  - 초기화 전에 난 이벤트는 20개까지 쌓았다가 보냅니다.
- 식별은 userId만 쓰고, 로그아웃·세션 만료 때 초기화합니다.
- 내 계정 설정에 「이용 통계 보내기」 토글을 두었습니다.
  - 끄면 PostHog를 아예 초기화하지 않고, GA로 가는 기능 이벤트도 막습니다.
  - 저장소가 막힌 브라우저에서도 그 문서 동안은 지켜집니다.
- GA에는 유입 이벤트 둘만 보냅니다(APP-1037).
- vitest(`track`·`track-init`), 게이트 5종, codex 6회를 통과했습니다.

**안 된 것**
- **`POSTHOG_PROJECT_KEY`가 비어 있어 아직 아무것도 수집하지 않습니다.** 키를 넣는 순서는 이렇습니다.
  1. PostHog 프로젝트를 만듭니다.
  2. Discard client IP data를 켭니다.
  3. 처리방침 5·7절 PostHog 문안을 완성합니다(연락처·이벤트 보관 기간·시행일).
  4. 키와 그 문안을 한 커밋으로 넣습니다.
- 그래서 완료 기준의 「퍼널로 보인다」는 키를 넣은 뒤에 확인합니다.
- 할 일 완료·데스크톱 앱 연결 이벤트와 퍼널·유지 대시보드는 하지 않았습니다.
- lab 배포가 `VERCEL_ENV=production` 조건에 걸리는지도 아직 확인하지 않았습니다.

**설계와 달라진 것**
- 「정한 것」의 처리방침 5·7절 반영은 이번 머지에서 뺐습니다. 수집하지 않는 도구를 처리방침에 먼저 적지 않으려고, 키와 같이 넣습니다.
- 거부 상태의 원본은 SDK의 opt_out이 아니라 우리 키(`heymoa:analytics-opt-out`) 하나입니다. `reset()`이 SDK의 동의 상태를 지우기 때문입니다.
```

### 댓글 abd2a3a1-1900-4f35-9b31-ce9742ef8c90

```json
{
  "id": "abd2a3a1-1900-4f35-9b31-ce9742ef8c90",
  "attachments": [],
  "createdAt": "2026-10-09T08:21:57.253Z",
  "updatedAt": "2026-10-09T08:21:57.235Z",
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
codex 리뷰 6회 끝에 PRO-58 프로젝트 브랜치에 넣었습니다(`ea22c19`, dev 반영은 프로젝트를 마칠 때 한 번에).

리뷰가 짚은 것은 모두 **PostHog 키를 넣었을 때** 생기는 개인정보 경계였고, 지금은 키가 비어 있어 실제로 나간 것은 없습니다. 착수 때 안과 달라진 점이 있어 남깁니다.

- **초기화 전 이벤트**: 첫 화면의 effect가 PostHog 초기화보다 먼저 돌아 `integration_connected`·`summary_viewed`가 버려졌습니다 → 20개까지 모아 켤 때 보냅니다.
- **주소의 토큰**: 이름 목록(`$current_url` 등)으로 쿼리를 지우면 SDK가 붙이는 `$session_entry_url`·`$session_entry_referrer`에 초대 토큰·OAuth state가 남았습니다(P1) → 이름이 아니라 값이 절대 주소인 모든 속성에서 지웁니다.
- **거부의 원본을 하나로**: 처음에는 SDK의 동의 저장(`opt_out_capturing`)과 우리 키를 같이 썼는데, 로그아웃 `reset()`이 SDK 동의를 지우고 저장 공간이 꽉 차면 저장도 안 돼 둘이 어긋났습니다. 기능 플래그 요청(`/flags`)은 `before_send`를 거치지 않아 거부한 사람의 userId도 나갔습니다. → 거부의 원본은 localStorage `heymoa:analytics-opt-out` 하나이고, 거부한 브라우저에서는 PostHog를 켜지 않으며, 켜진 뒤 거부하면 `before_send`가 버립니다. 기능 플래그는 쓰지 않아 끕니다(`advanced_disable_flags`). 저장하지 못한 선택은 그 문서 동안 메모리로 지킵니다.

검증: 단위 2232 · lint · typecheck · build · e2e 94 통과.
```

### 댓글 7827b793-30ce-4800-b42e-2d7a3658b254

```json
{
  "id": "7827b793-30ce-4800-b42e-2d7a3658b254",
  "attachments": [],
  "createdAt": "2026-10-09T07:50:18.763Z",
  "updatedAt": "2026-10-09T07:50:18.723Z",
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
착수합니다. 브랜치 `feature/app-1034-제품-분석posthog이-없어-가입에서-첫-요약까지-이탈`을 PRO-58 프로젝트 브랜치에서 따고 거기로 돌아갑니다.

- **이번 커밋**: `posthog-js` 추가, `lib/analytics/track.ts`(이벤트 이름 표 · `MutationCache.onSuccess` 한 곳 · 주소 쿼리 제거 · 거부 플래그), 로그인·녹음·요약·연동·다운로드·도움말 이벤트, 로그아웃 때 초기화, 내 계정 설정 「이용 통계 보내기」 토글. APP-1037 결정대로 GA에는 `login_started`·`desktop_download_clicked`만 보냅니다.
- **PostHog는 꺼진 채로 들어갑니다.** 프로젝트 키 자리(`components/analytics/site-analytics.tsx`)가 비어 있어 PostHog로는 아무것도 나가지 않습니다.
- **처리방침 5·7절 PostHog 문안은 이번 커밋에서 뺍니다.** 7절에 PostHog 연락처·보관 기간이 비어 있어 지금 넣으면 운영 `/privacy`에 자리표시가 그대로 보입니다. PostHog 프로젝트를 만든 뒤 키·처리방침 문안·시행일을 한 커밋으로 넣고, 그때 「Discard client IP data」도 켭니다.
- 남은 이벤트(`할 일 완료`·`데스크톱 앱 연결`)와 퍼널·유지 대시보드는 이번 커밋에 넣지 않습니다.
```

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1034",
  "uuid": "e8955ce0-7bdf-4b95-b581-28abbef75f3f",
  "title": "제품 분석(PostHog)이 없어 가입에서 첫 요약까지 이탈 지점을 모른다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1034/제품-분석posthog이-없어-가입에서-첫-요약까지-이탈-지점을-모른다",
  "gitBranchName": "feature/app-1034-제품-분석posthog이-없어-가입에서-첫-요약까지-이탈",
  "createdAt": "2026-10-09T05:41:24.113Z",
  "updatedAt": "2026-10-12T05:59:19.243Z",
  "archivedAt": null,
  "completedAt": "2026-10-12T04:04:32.288Z",
  "startedAt": "2026-10-09T07:50:17.335Z",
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
      "startedAt": "2026-10-09T05:41:24.113Z",
      "endedAt": "2026-10-09T07:50:17.362Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-09T07:50:17.362Z",
      "endedAt": "2026-10-12T04:04:32.305Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-12T04:04:32.305Z",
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
      },
      {
        "id": "APP-1023",
        "title": "첫 가입 사용자가 첫 요약까지 가는 길을 안내받지 못한다"
      },
      {
        "id": "APP-1072",
        "title": "화자 지정·결과 수정·외부 실행 승인·할 일 완료 같은 핵심 행동이 분석 이벤트에 없다"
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
        "id": "APP-1024",
        "title": "사용자가 읽을 도움말 문서가 없다"
      }
    ],
    "duplicateOf": null
  }
}
```
