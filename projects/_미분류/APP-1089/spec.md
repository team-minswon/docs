# APP-1089 — 데스크탑 브라우저에서 요약 복사가 「브라우저가 클립보드 접근을 막았습니다」로 실패한다

갱신: 2026-10-16

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1089/데스크탑-브라우저에서-요약-복사가-브라우저가-클립보드-접근을-막았습니다로-실패한다)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Done`, 우선순위 `No priority`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

```markdown
## 배경

노트 요약의 「복사」를 누르면 데스크탑에서만 「복사하지 못했습니다 / 브라우저가 클립보드 접근을 막았습니다」 토스트가 뜹니다. `CopyMarkdownButton` 이 `navigator.clipboard.writeText` 하나만 부르고, 그 API가 던지면(포커스 없음·권한·미지원 환경) 곧바로 실패로 처리합니다.

## 할 일

* 복사 공용 함수를 `lib/ui/` 에 둡니다. `navigator.clipboard.writeText` 가 없거나 거부하면 임시 textarea + `document.execCommand("copy")` 로 한 번 더 시도하고, 둘 다 안 되면 그때만 실패로 알립니다
* 같은 패턴을 쓰는 복사 버튼(`CopyMarkdownButton`·`CopyBlock`·채팅 답 복사·코드 블록 복사)이 공용 함수를 씁니다
* 공용 함수 단위 테스트를 둡니다

## 안 하는 것

* 복사 문구·토스트 모양 변경
```

## 댓글 원문

### 댓글 b6aa340f-bb16-4cbf-a1dc-ab651969fec4

```json
{
  "id": "b6aa340f-bb16-4cbf-a1dc-ab651969fec4",
  "attachments": [],
  "createdAt": "2026-10-13T11:28:44.999Z",
  "updatedAt": "2026-10-13T11:28:44.764Z",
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
머지: dev 94407fd (squash)

**된 것**
- `lib/ui/copy-text.ts` 의 `copyText` 가 `navigator.clipboard.writeText` 를 먼저 쓰고, 없거나 거부하면 임시 textarea + `execCommand("copy")` 로 한 번 더 시도합니다. 둘 다 안 되면 reject 해서 호출부가 실패를 알립니다
- 요약·전사 복사(`CopyMarkdownButton`), `CopyBlock`, 채팅 답 복사, 코드 블록 복사가 모두 이 함수를 씁니다
- 단위 테스트 4건 추가. vitest 2308건·lint·typecheck·build·e2e 95건 통과, codex 리뷰 지적 없음

**안 된 것**
- 실제 데스크탑 브라우저(스크린샷의 환경)에서 직접 눌러 확인하지는 못했습니다. 원인을 단정하지 않고 폴백으로 막았으므로, 같은 환경에서 다시 안 되면 그 환경의 권한 정책을 따로 봐야 합니다

**설계와 달라진 것**
- 없습니다
```

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1089",
  "uuid": "4246505b-7e6e-473e-be24-10e88a801225",
  "title": "데스크탑 브라우저에서 요약 복사가 「브라우저가 클립보드 접근을 막았습니다」로 실패한다",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1089/데스크탑-브라우저에서-요약-복사가-브라우저가-클립보드-접근을-막았습니다로-실패한다",
  "gitBranchName": "feature/app-1089-데스크탑-브라우저에서-요약-복사가-「브라우저가-클립보드",
  "createdAt": "2026-10-13T11:25:23.603Z",
  "updatedAt": "2026-10-13T11:44:51.656Z",
  "archivedAt": null,
  "completedAt": "2026-10-13T11:28:43.423Z",
  "startedAt": "2026-10-13T11:25:23.647Z",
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
    "Bug"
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
      "startedAt": "2026-10-13T11:25:23.603Z",
      "endedAt": "2026-10-13T11:28:43.439Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-13T11:28:43.439Z",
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
