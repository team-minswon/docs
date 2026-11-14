# APP-1466 — 연결 지도 분석 이벤트 추가 — 열기·열 펼침·안건 선택·줄기 포커스·회의록 이동 (web)

갱신: 2026-11-14

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1466/연결-지도-분석-이벤트-추가-열기열-펼침안건-선택줄기-포커스회의록-이동-web)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
연결 지도(<issue id="f1457ff2-605b-4ee4-a179-fbb31e0bbf45" label="APP-1455" href="https://linear.app/minswon/issue/APP-1455/프로젝트-연결-지도-회의-열과-안건-줄기-web" />) 사용을 PostHog로 볼 수 있게 이벤트 5개를 추가합니다. 속성은 워크스페이스 id·개수·화면 이름뿐이고 회의·안건 제목은 보내지 않습니다.

- `agenda_map_opened` {workspace_id, meetings, topics}
- `agenda_map_column_expanded` {workspace_id}
- `agenda_map_agenda_selected` {workspace_id}
- `agenda_map_topic_focused` {workspace_id}
- `agenda_map_note_opened` {workspace_id, surface: panel|focus}
- [ ] `AnalyticsEvent`·`WebEventProperties`에 등록, 호출부 5곳
- [ ] vitest(track 타입·호출 검증), 전체 게이트 통과
```

### Linear 댓글 원문

조회된 댓글 없음.

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1466",
  "uuid": "c2204980-da5b-4af0-950f-1ff2a3ecf9e1",
  "title": "연결 지도 분석 이벤트 추가 — 열기·열 펼침·안건 선택·줄기 포커스·회의록 이동 (web)",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1466/연결-지도-분석-이벤트-추가-열기열-펼침안건-선택줄기-포커스회의록-이동-web",
  "gitBranchName": "feature/app-1466-연결-지도-분석-이벤트-추가-열기열",
  "createdAt": "2026-10-29T14:15:55.817Z",
  "updatedAt": "2026-10-29T14:21:28.278Z",
  "archivedAt": null,
  "completedAt": "2026-10-29T14:21:28.246Z",
  "startedAt": "2026-10-29T14:15:55.976Z",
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
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-29T14:15:55.817Z",
      "endedAt": "2026-10-29T14:21:28.270Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-29T14:21:28.270Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "06b3aa48-7203-4d2b-8bcc-a165d490a987",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [],
    "duplicateOf": null
  }
}
```

### 선정 당시 프로젝트·상위 이슈

```json
{
  "id": "APP-1466",
  "uuid": "c2204980-da5b-4af0-950f-1ff2a3ecf9e1",
  "title": "연결 지도 분석 이벤트 추가 — 열기·열 펼침·안건 선택·줄기 포커스·회의록 이동 (web)",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "status": "Done",
  "statusType": "completed",
  "project": null,
  "projectId": null,
  "parentId": null,
  "createdAt": "2026-10-29T14:15:55.817Z",
  "updatedAt": "2026-10-29T14:21:28.278Z",
  "url": "https://linear.app/minswon/issue/APP-1466/연결-지도-분석-이벤트-추가-열기열-펼침안건-선택줄기-포커스회의록-이동-web"
}
```
