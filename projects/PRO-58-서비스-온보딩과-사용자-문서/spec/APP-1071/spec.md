# APP-1071 — 서버만 아는 사건(분석 완료·화자 분리·녹음 끊김·가입)이 PostHog에 없다

갱신: 2026-10-16

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1071/서버만-아는-사건분석-완료화자-분리녹음-끊김가입이-posthog에-없다)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Done`, 우선순위 `Low`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

```markdown
## 현상

PostHog는 웹 브라우저가 보내는 이벤트만 받습니다(<issue id="957f5bc8-9dbc-4a49-9344-5780e060285f" href="https://linear.app/minswon/issue/APP-1068/posthog-키가-비어-있어-제품-분석-이벤트가-하나도-수집되지-않는다">APP-1068</issue>). 브라우저가 볼 수 없는 순간은 지금 어디에도 세지 않습니다.

* 회의 분석이 끝났는지 · 실패했는지
* 화자 분리가 됐는지
* 브라우저를 닫은 뒤 녹음 세션이 끊겼는지
* 가입(계정이 처음 생김)인지

그래서 제품 지표 「회의 결과 검토 완료율」의 분모(분석 결과가 생성된 회의)와 「초대 합류율」의 분모(정상 전달된 초대)를 잴 수 없습니다.

## 하는 일

후보와 근거는 docs 레포 `projects/PRO-58-서비스-온보딩과-사용자-문서/docs/analytics-and-search.md` 5절에 있습니다(<issue id="912f89e5-82a6-4370-8718-c3a2c2b3f7a0" href="https://linear.app/minswon/issue/APP-1070/분석-이벤트utm검색용-공개-페이지가-팀-문서에-정리돼-있지-않다">APP-1070</issue>).

1. 후보 가운데 무엇을 보낼지 고릅니다. 우선순위는 이렇습니다.
   * `user_signed_up`
   * `meeting_analysis_completed` · `_failed`
   * `diarization_completed` · `_failed`
   * `recording_interrupted`
   * `desktop_login_completed`
   * `agent_first_tool_called`
   * `invitation_email_sent`
2. heymoa-server에 PostHog 서버 SDK를 붙입니다.
   * 사람은 웹과 같은 userId(TSID 문자열)로 보냅니다.
   * 워크스페이스는 PostHog group으로 둡니다.
   * 커밋 뒤 비동기로 보내고, 시험 워크스페이스는 뺍니다.
3. 속성은 id · enum · 개수만 씁니다(서버 로깅 규칙과 같은 기준).

## 먼저 정할 것

* **이용자 거부**: 「이용 통계 보내기」 거부는 브라우저 localStorage에만 있어 서버가 모릅니다. 둘 중 하나를 정하고 처리방침을 맞춥니다.
  * 계정 단위 거부를 서버에 둔다
  * 서버 이벤트를 거부와 무관한 운영 지표로 정의한다
* 무료 요금제 상한(월 100만 이벤트) 안에서 빈도가 높은 사건은 첫 번째만 보냅니다.

## 하지 않는 것

* 웹과 겹치는 이벤트(`summary_confirmed`, `invite_accepted`, 웹 연동 연결)를 서버에서 다시 보내기

## 완료 기준

* 운영 PostHog에서 웹 이벤트와 같은 사람으로 묶인 서버 이벤트가 보인다.
* 「분석 결과가 생성된 회의 중 검토 완료한 비율」을 PostHog에서 계산할 수 있다.
```

## 댓글 원문

### 댓글 a8338961-d3fe-4e72-a60b-929f12a82165

```json
{
  "id": "a8338961-d3fe-4e72-a60b-929f12a82165",
  "attachments": [],
  "createdAt": "2026-10-12T06:56:27.679Z",
  "updatedAt": "2026-10-12T06:56:27.652Z",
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
PR: https://github.com/team-minswon/heymoa-server/pull/455 (dev `54c69353`) · web 처리방침 `2959477`(dev·main, 운영 반영 확인)

**된 것**
- 서버만 아는 사건 9종을 web과 같은 userId로 PostHog에 보냅니다.
  - `user_signed_up`
  - `meeting_analysis_completed` · `_failed`
  - `diarization_completed` · `_failed`
  - `recording_interrupted`
  - `desktop_login_completed`
  - `agent_first_used`
  - `invitation_email_sent`
- 속성은 `workspace_id`와 enum · 개수만 씁니다.
- 커밋 뒤 전용 단일 스레드 풀에서 HTTP 한 번이고, 실패는 WARN 한 줄로 끝납니다. 본 요청에는 영향이 없습니다.
- 키는 prod 프로필 문서에만 있어 local · dev · test에서는 꺼집니다. 시험 워크스페이스 사건은 뺍니다.
- 처리방침 5조에 「서버에서 처리된 기록은 이용 통계 설정과 별개로 보낸다」를 더해 운영에 반영했습니다.
- 검증
  - Docker JDK 25 `spotlessCheck build`: 1828건 중 3건이 실패했습니다. 손대지 않은 dev에서도 같은 환경에서 똑같이 실패하는 시간 정밀도 시험이라 이번 변경과 무관합니다.
  - 새 단위 시험 4개와 MockWebServer IT를 더했고, PR CI(Build and format)를 통과했습니다.
  - codex 지적 1건(공통 설정의 키)은 사실이 아님을 확인해 PR에 근거를 적었습니다.

**안 된 것**
- **운영 배포 전입니다.** `deploy.yml`을 사람이 눌러야 합니다. 배포 뒤 PostHog Activity에서 `$lib = heymoa-server` 사건이 보이는지 확인해야 완료 기준을 채웁니다.
- 「분석 결과가 생성된 회의 중 검토 완료한 비율」 insight는 아직 만들지 않았습니다. 사건이 쌓인 뒤 `meeting_analysis_completed`(summary=true) → `summary_confirmed`로 만듭니다.
- 가입 · 데스크톱 로그인 사건은 워크스페이스가 없어 시험 계정을 서버에서 거르지 못합니다. PostHog 쪽에서 거릅니다.

**설계와 달라진 것**
- `stage` 속성 대신 `summary`(참·거짓)를 보냅니다. 전송 풀은 MDC를 옮기지 않습니다(③ 댓글).
```

### 댓글 f71fec19-4deb-4be9-82a0-de17b91ce58a

```json
{
  "id": "f71fec19-4deb-4be9-82a0-de17b91ce58a",
  "attachments": [],
  "createdAt": "2026-10-12T06:47:48.492Z",
  "updatedAt": "2026-10-12T06:47:48.474Z",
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
spec과 다르게 간 곳이 둘 있습니다.

1. **`meeting_analysis_completed`의 `stage` 속성을 `summary`(참·거짓)로 바꿨습니다.** 분석 요청 행은 단계 이름을 따로 들고 있지 않고, 요청한 영역 목록만 있습니다. 「분석 결과가 생성된 회의」를 세는 데 필요한 것은 요약을 요청했는지뿐이라, 영역에 SUMMARY가 들어 있으면 `summary=true`로 보냅니다. 성공·실패 영역 수(`succeeded_regions` · `failed_regions`)는 spec대로 실었습니다.
2. **전송 풀은 MDC(requestId)를 옮기지 않습니다.** 어댑터가 `shared` 패키지라 `common`의 MDC 데코레이터를 import하면 층 규칙(BoundaryRuleTest)에 걸립니다. 전송 실패 WARN에는 사건 이름만 남습니다.

그 밖에 화자 분리 실패 사유를 코드로 보내려고 `DiarizationJobStateHandler.finish`에 `failureCode` 인자를 더했습니다. 기본값은 `assembly_failed`이고 복구 스윕은 `stale`입니다. spec이 정한 코드 목록 그대로입니다.
```

### 댓글 107aad09-fe9f-4b9e-bd28-cb7afa2e9459

```json
{
  "id": "107aad09-fe9f-4b9e-bd28-cb7afa2e9459",
  "attachments": [],
  "createdAt": "2026-10-12T06:25:13.265Z",
  "updatedAt": "2026-10-12T06:25:13.248Z",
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
착수합니다. 설계는 docs `projects/PRO-58-서비스-온보딩과-사용자-문서/spec/APP-1071/spec.md`(docs#211 병합)입니다.

**정한 것**
- 「이용 통계 보내기」 거부는 서버 계정까지 넓히지 않습니다. 서버 이벤트는 그 설정과 별개로 userId로 보내고, 처리방침 5조에 그 사실을 한 줄 더합니다(사용자 결정 10/12).
- 이벤트는 9개입니다.
  - `user_signed_up`
  - `meeting_analysis_completed` · `_failed`
  - `diarization_completed` · `_failed`
  - `recording_interrupted`
  - `desktop_login_completed`
  - `agent_first_used`
  - `invitation_email_sent`
- 속성은 `workspace_id`와 enum · 개수만 씁니다. note_id 같은 새 식별자는 보내지 않습니다.
- 구조는 core 포트 → 커밋 뒤 → `infra/posthog` 전용 실행기에서 HTTP 한 번입니다. 키가 비면 꺼지고 시험 워크스페이스는 뺍니다.

**일부러 안 한 것**
- 계정 단위 거부
- PostHog SDK 추가
- MCP 도구 호출 매번 보내기
- 가입 이벤트의 web · desktop 구분

**순서**
1. server 구현과 테스트, PR
2. web 처리방침 한 줄
3. server 병합
4. server 배포(사람)
```

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1071",
  "uuid": "8e542d6c-d53c-4ece-878b-1913182bc099",
  "title": "서버만 아는 사건(분석 완료·화자 분리·녹음 끊김·가입)이 PostHog에 없다",
  "priority": {
    "value": 4,
    "name": "Low"
  },
  "url": "https://linear.app/minswon/issue/APP-1071/서버만-아는-사건분석-완료화자-분리녹음-끊김가입이-posthog에-없다",
  "gitBranchName": "feature/app-1071-서버만-아는-사건분석-완료화자-분리녹음",
  "createdAt": "2026-10-12T05:52:58.918Z",
  "updatedAt": "2026-10-12T06:55:53.306Z",
  "archivedAt": null,
  "completedAt": "2026-10-12T06:55:53.280Z",
  "startedAt": "2026-10-12T06:25:12.048Z",
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [
    "heymoa-server"
  ],
  "attachments": [
    {
      "id": "b96203c8-9670-4173-a729-96514cb12e28",
      "title": "[APP-1071] 서버만 아는 제품 사건을 PostHog로 보낸다",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/455"
    }
  ],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "1a84957b-42f3-41b0-a825-cb56849ce7b3",
        "name": "Backlog",
        "type": "backlog"
      },
      "startedAt": "2026-10-12T05:52:58.918Z",
      "endedAt": "2026-10-12T06:25:12.067Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-12T06:25:12.067Z",
      "endedAt": "2026-10-12T06:55:53.299Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-12T06:55:53.299Z",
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
        "id": "APP-1068",
        "title": "PostHog 키가 비어 있어 제품 분석 이벤트가 하나도 수집되지 않는다"
      },
      {
        "id": "APP-1070",
        "title": "분석 이벤트·UTM·검색용 공개 페이지가 팀 문서에 정리돼 있지 않다"
      },
      {
        "id": "APP-1072",
        "title": "화자 지정·결과 수정·외부 실행 승인·할 일 완료 같은 핵심 행동이 분석 이벤트에 없다"
      }
    ],
    "duplicateOf": null
  }
}
```
