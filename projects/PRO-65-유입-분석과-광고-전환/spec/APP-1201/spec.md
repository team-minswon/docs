# APP-1201 — web 화면의 주요 행동이 PostHog 이벤트로 남지 않아 서버 이벤트만으로는 사용 흐름을 볼 수 없습니다

갱신: 2026-11-11

[PRD](../../linear-prd-2026-11-11.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1201/web-화면의-주요-행동이-posthog-이벤트로-남지-않아-서버-이벤트만으로는-사용-흐름을-볼-수-없습니다)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
## 현상

PostHog 에는 서버 이벤트(`user_signed_up`, `meeting_analysis_completed` 등, `ProductEvent.kt`)와 web 일부(`lib/analytics/track.ts`)만 있습니다. 녹음 시작·노트 열람·검토 확정·채팅·문의 같은 web 행동이 빠져 있어 퍼널을 이어 볼 수 없습니다.

## 할 일

* 현재 서버·web 이벤트와 PostHog 프로젝트의 실제 이벤트를 대조해 빠진 web 이벤트를 정합니다
* `track.ts` 의 기존 타입·거부(opt-out) 경로를 그대로 써서 추가합니다. 속성은 enum·개수·식별자만(이름·본문·제목 금지)
* 이벤트 이름 규칙은 서버와 같은 `동사_과거형`/snake_case
* 단위 시험

## 하는 일 아닌 것

대시보드·인사이트 제작, 서버 이벤트 변경
```

### Linear 댓글 원문

#### 댓글 2c6a87cb-6c0c-4edd-a850-715a14931ef4

```json
{
  "id": "2c6a87cb-6c0c-4edd-a850-715a14931ef4",
  "attachments": [],
  "createdAt": "2026-10-18T08:27:38.278Z",
  "updatedAt": "2026-10-18T08:27:38.249Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "710679e1-4518-4a46-b9c3-db2a9006bf78",
    "name": "김민수"
  },
  "onBehalfOf": null
}
```

```markdown
web main bb78604b (로컬 squash, codex gpt-6.1-sol 구현 → 감독 검토 후 병합)

**된 것**
- 새 web 이벤트 8개: `recording_start_clicked`(retry), `recording_stop_clicked`(surface), `note_opened`(view), `note_tab_opened`(tab), `review_confirmation_clicked`, `settings_tab_opened`(section), `agent_opened`, `feedback_sent`(kind, 문의 mutation 성공 경로)
- 속성은 workspace_id(TSID)·enum·불리언만. 이벤트별 속성 타입을 `track` 시그니처로 강제. 거부(opt-out) 경로는 기존 `track` 재사용
- lint·tsc·관련 vitest 17파일 290건 통과

**안 된 것**
- PostHog 플러그인 조회가 codex 승인 정책으로 막혀, 실제 수집 이벤트와의 대조는 코드 기준으로만 했습니다
- 대시보드·인사이트는 범위 밖

**설계와 달라진 것**
- 없습니다
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1201",
  "uuid": "e415318b-648f-4d95-823d-61850efeea1c",
  "title": "web 화면의 주요 행동이 PostHog 이벤트로 남지 않아 서버 이벤트만으로는 사용 흐름을 볼 수 없습니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1201/web-화면의-주요-행동이-posthog-이벤트로-남지-않아-서버-이벤트만으로는-사용-흐름을-볼-수-없습니다",
  "gitBranchName": "feature/app-1201-web-화면의-주요-행동이-posthog-이벤트로",
  "createdAt": "2026-10-18T08:23:14.559Z",
  "updatedAt": "2026-10-19T07:49:31.209Z",
  "archivedAt": null,
  "completedAt": "2026-10-18T08:27:39.786Z",
  "startedAt": "2026-10-18T08:23:14.605Z",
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
    "Feature"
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
      "startedAt": "2026-10-18T08:23:14.559Z",
      "endedAt": "2026-10-18T08:27:39.809Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-18T08:27:39.809Z",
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
  "cycleId": "f09e9835-8f5f-4b1f-8fce-05bfd7f1139c",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [],
    "duplicateOf": null
  }
}
```
