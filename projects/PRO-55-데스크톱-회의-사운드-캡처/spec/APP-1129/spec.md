# APP-1129 — 요약 화면 공유하기 메뉴의 너비를 줄입니다

갱신: 2026-10-16

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1129/요약-화면-공유하기-메뉴의-너비를-줄입니다)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Done`, 우선순위 `No priority`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

```markdown
## 배경

요약 화면의 「공유하기」 메뉴(PDF로 내보내기·이메일로 보내기)가 항목 글자에 비해 너무 넓습니다(`w-72`, 288px). 항목은 아이콘과 한 줄 문구뿐이고 오른쪽에 「불러오는 중」·「다시 불러오기」 상태가 붙을 때만 조금 더 필요합니다.

## 할 일

* 메뉴 너비를 항목에 맞게 줄입니다(상태 글자가 붙어도 한 줄에 들어가야 합니다). 트리거 오른쪽 끝에 맞춘 정렬은 그대로 둡니다
* 같은 줄의 「복사」 메뉴(`w-64`, 설명이 두 줄)는 그대로 둡니다

## 안 하는 것

메뉴 항목 추가·문구 변경.
```

## 댓글 원문

### 댓글 d814b2f4-4b64-4d78-a2b1-4f8100189aa8

```json
{
  "id": "d814b2f4-4b64-4d78-a2b1-4f8100189aa8",
  "attachments": [],
  "createdAt": "2026-10-16T07:56:44.080Z",
  "updatedAt": "2026-10-16T07:56:44.038Z",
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
머지: dev에 로컬 squash (main은 아직 올리지 않았습니다)

**된 것**
- 「공유하기」 메뉴 너비를 `w-72`(288px)에서 `w-fit min-w-44`로 바꿨습니다. 목 환경에서 실제로 재면 176px이고, 「불러오는 중」·「다시 불러오기」 상태 글자가 붙으면 그만큼만 늘어납니다. 정렬(오른쪽 끝 맞춤)과 「복사」 메뉴는 그대로입니다
- 검증: 요약 화면 테스트 105개, lint·typecheck, codex 리뷰 지적 없음

**안 된 것**
- 상태 글자가 붙은 모습은 눈으로 확인하지 못했습니다(글자 폭만큼 늘어나는 구조입니다)

**설계와 달라진 것**
없습니다.
```

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1129",
  "uuid": "b4f976d5-1210-42e6-a35e-d4506c05a2a9",
  "title": "요약 화면 공유하기 메뉴의 너비를 줄입니다",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1129/요약-화면-공유하기-메뉴의-너비를-줄입니다",
  "gitBranchName": "feature/app-1129-요약-화면-공유하기-메뉴의-너비를-줄입니다",
  "createdAt": "2026-10-16T07:54:42.499Z",
  "updatedAt": "2026-10-16T07:56:46.471Z",
  "archivedAt": null,
  "completedAt": "2026-10-16T07:56:46.443Z",
  "startedAt": "2026-10-16T07:54:42.746Z",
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
      "startedAt": "2026-10-16T07:54:42.499Z",
      "endedAt": "2026-10-16T07:56:46.464Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-16T07:56:46.464Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-55] 데스크톱 회의 사운드 캡처",
  "projectId": "2778ac3d-e4fa-477a-96c3-2212e9685eb7",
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
