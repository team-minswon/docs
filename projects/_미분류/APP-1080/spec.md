# APP-1080 — 사용 가이드(도움말) 진입점을 사이드바와 랜딩 상단 바로 꺼낸다

갱신: 2026-10-16

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1080/사용-가이드도움말-진입점을-사이드바와-랜딩-상단-바로-꺼낸다)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Done`, 우선순위 `No priority`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

```markdown
## 배경

도움말이 계정 메뉴(왼쪽 아래 프로필 → 설정 드롭다운) 안에 있어, 찾으려면 설정 메뉴를 열어야 해서 불편합니다.

## 할 일

* 워크스페이스 사이드바: 계정 드롭다운의 「도움말」을 빼고, 「모든 노트」·「할 일」 아래에 같은 이름·같은 동작(`openSitePage("/help")`, `help_opened` 이벤트 유지)으로 둡니다
* 랜딩 상단 바: 「도구 연결」 오른쪽에 「|」 구분선을 두고 「사용 가이드」를 `/help` 로 링크합니다. 푸터 「둘러보기」(`NAV`)는 바꾸지 않습니다

## 안 하는 것

* `/help` 페이지 내용·URL 변경
```

## 댓글 원문

### 댓글 16e68e29-8024-4300-8b48-1a46e9eb92c8

```json
{
  "id": "16e68e29-8024-4300-8b48-1a46e9eb92c8",
  "attachments": [],
  "createdAt": "2026-10-13T00:35:44.794Z",
  "updatedAt": "2026-10-13T00:35:44.772Z",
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
머지: 6379ab0 (dev squash → main ff, push 완료)

**된 것**
- 워크스페이스 사이드바: 「도움말」을 계정 드롭다운에서 빼서 「모든 노트」·「할 일」 아래로 옮겼습니다. `help_opened` 이벤트와 `openSitePage("/help")` 동작은 그대로입니다
- 랜딩 상단 바: 「도구 연결」 옆에 구분선과 「사용 가이드」(`/help`)를 두었습니다. 1280px에서 DOM 위치·href 확인
- test:run 2304 통과, lint 에러 0, typecheck, build, e2e 95 통과, codex 리뷰 지적 없음

**안 된 것 / 설계와 달라진 것**
- 사용 가이드 링크는 lg(1024px) 이상에서만 보입니다. 768px에서는 메뉴 다섯 + 새 링크가 시작하기 버튼을 12px 밀어 가로 스크롤이 생겨서(실측) 뺐습니다. md 폭에서도 보이게 하려면 메뉴 간격 조정이 필요합니다
- 화면 스크린샷은 브라우저 창이 가려져 못 찍었습니다
```

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1080",
  "uuid": "701ccb43-2aa3-4528-940f-6e1fe813d226",
  "title": "사용 가이드(도움말) 진입점을 사이드바와 랜딩 상단 바로 꺼낸다",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1080/사용-가이드도움말-진입점을-사이드바와-랜딩-상단-바로-꺼낸다",
  "gitBranchName": "feature/app-1080-사용-가이드도움말-진입점을-사이드바와-랜딩-상단",
  "createdAt": "2026-10-13T00:31:57.066Z",
  "updatedAt": "2026-10-13T11:41:30.586Z",
  "archivedAt": null,
  "completedAt": "2026-10-13T00:35:46.115Z",
  "startedAt": "2026-10-13T00:31:57.142Z",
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
      "startedAt": "2026-10-13T00:31:57.066Z",
      "endedAt": "2026-10-13T00:35:46.141Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-13T00:35:46.141Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "f09e9835-8f5f-4b1f-8fce-05bfd7f1139c",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1088",
        "title": "랜딩 상단 바 메뉴 정리와 구간 이동 위치 정정"
      }
    ],
    "duplicateOf": null
  }
}
```
