# APP-1403 — 탈퇴 대화상자 「지워지는 것과 남는 것」을 사업자·내부 항목 없이 3줄로

갱신: 2026-11-14

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1403/탈퇴-대화상자-지워지는-것과-남는-것을-사업자내부-항목-없이-3줄로)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
계정 탈퇴 대화상자 목록에서 사업자 이름(PostHog)·내부 항목 나열·백업 7일을 빼고 3줄로 고친다.

1. 계정 정보와, 혼자 쓰던 워크스페이스·삭제하기로 고른 워크스페이스의 회의 기록(노트·스크립트·음성)이 바로 삭제됩니다.
2. 함께 쓰던 워크스페이스의 지난 회의 기록에는 이름과 발언이 남습니다.
3. 문의 기록 등 일부 정보는 정해진 기간 동안 보관한 뒤 삭제됩니다. + 「보관 기간 자세히 보기」 → `/privacy#section-6`(새 탭)

워크스페이스 삭제 안내·대화상자의 「노트·전사·음성·채팅·연동·초대」 나열도 같은 원칙으로 「회의 기록(노트·스크립트·음성)을 비롯한 모든 내용」으로. 1440·1024 에서 낱말 중간 줄바꿈 없음 확인.
```

### Linear 댓글 원문

#### 댓글 319c5c6c-bc97-4605-bbbc-e6ad4b3cf442

```json
{
  "id": "319c5c6c-bc97-4605-bbbc-e6ad4b3cf442",
  "attachments": [],
  "createdAt": "2026-10-23T02:34:15.143Z",
  "updatedAt": "2026-10-23T02:34:15.114Z",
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
완료 — web dev `1587f605` → `origin/main` push, Vercel success.

- 탈퇴 「지워지는 것과 남는 것」 3줄(PostHog·백업 7일 삭제), 「보관 기간 자세히 보기」 → `/privacy#section-6` 새 탭.
- 워크스페이스 삭제 안내·확인창: 「노트·전사·음성·채팅·연동·초대」 → 「회의 기록(노트·스크립트·음성)을 비롯한 모든 내용」.
- 탈퇴 사유 칩 「전사·정리 품질」 → 「스크립트·요약 품질」(코드 TRANSCRIPTION_QUALITY 그대로).
- 도움말 계정 삭제 문단(ko·en)을 같은 말로 맞추고 처리방침 6조 링크 추가.
- 1440·1024 줄 확인: 「회의 기록(노트·스크립트·음성)이」를 한 덩어리로 묶어 괄호 안에서 끊기지 않게 함. 낱말 중간 끊김은 전역 `word-break: keep-all` 로 이미 없음.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1403",
  "uuid": "7f3949d5-7914-45c7-8f26-e3361d851c23",
  "title": "탈퇴 대화상자 「지워지는 것과 남는 것」을 사업자·내부 항목 없이 3줄로",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1403/탈퇴-대화상자-지워지는-것과-남는-것을-사업자내부-항목-없이-3줄로",
  "gitBranchName": "feature/app-1403-탈퇴-대화상자-「지워지는-것과-남는",
  "createdAt": "2026-10-23T02:13:42.324Z",
  "updatedAt": "2026-10-23T02:34:10.535Z",
  "archivedAt": null,
  "completedAt": "2026-10-23T02:34:10.512Z",
  "startedAt": "2026-10-23T02:13:42.410Z",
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
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-23T02:13:42.324Z",
      "endedAt": "2026-10-23T02:34:10.530Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-23T02:34:10.530Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-66] 웹 국제화(한국어·영어)",
  "projectId": "94d17c06-84c4-46a3-bd66-4574ae54d52a",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "41437c18-1da5-4b1c-8206-958bf0fc96c5",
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
  "id": "APP-1403",
  "uuid": "7f3949d5-7914-45c7-8f26-e3361d851c23",
  "title": "탈퇴 대화상자 「지워지는 것과 남는 것」을 사업자·내부 항목 없이 3줄로",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "status": "Done",
  "statusType": "completed",
  "project": "[PRO-66] 웹 국제화(한국어·영어)",
  "projectId": "94d17c06-84c4-46a3-bd66-4574ae54d52a",
  "parentId": null,
  "createdAt": "2026-10-23T02:13:42.324Z",
  "updatedAt": "2026-10-23T02:34:10.535Z",
  "url": "https://linear.app/minswon/issue/APP-1403/탈퇴-대화상자-지워지는-것과-남는-것을-사업자내부-항목-없이-3줄로"
}
```
