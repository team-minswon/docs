# APP-1212 — 할 일 필터를 바꿀 때 화면이 버벅이고 빈 상태가 스칩니다

갱신: 2026-10-22

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1212/할-일-필터를-바꿀-때-화면이-버벅이고-빈-상태가-스칩니다)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 현상

할 일 화면(`/w/{ws}/tasks`)에서 프로젝트 필터를 「프로젝트 전체」↔ 특정 프로젝트로 바꾸면 화면이 버벅입니다. 사용자 요청: 스켈레톤 등으로 부드럽게, 관련 다른 화면도 같은 기준으로.

## 할 일

* 필터 전환 때 RSC 왕복·빈 상태 깜빡임·long task 를 실측하고 원인을 고칩니다
* 처음 보는 조합은 최종 기하와 같은 skeleton(묶음 머리 간격 포함, <issue id="7d0773bf-e723-4afe-90c1-a99bce98cee1" href="https://linear.app/minswon/issue/APP-1207/할-일-목록에서-내용프로젝트담당기한-열이-구분되지-않습니다">APP-1207</issue> P3), 이미 그린 목록은 유지 + 옅게
* 노트 목록·프로젝트 화면·노트 탭·채팅 목록 등도 같은 기준으로 점검(설정 창 파일은 수정 안 함, 표에만)

## 기준

`harness/v002-2026-08-13/rules/error-loading.md`, `architecture.md` 「URL을 쓴다고 다 이동은 아닙니다」
```

### Linear 댓글 원문

#### 댓글 940e1730-c18d-4aaa-8833-7219852e2f5c

```json
{
  "id": "940e1730-c18d-4aaa-8833-7219852e2f5c",
  "attachments": [],
  "createdAt": "2026-10-18T09:51:43.777Z",
  "updatedAt": "2026-10-18T09:51:43.745Z",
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
머지: dev·main `56de5c7e` (main 끝 `dd39cad9`)

**원인 (목 dev 서버 3500, 응답 300ms 지연 주입·지연 없음 둘 다 실측)**
- 필터는 URL 이 아닌 지역 상태라 RSC 왕복은 원래 0건이었습니다. 원인이 아니었습니다.
- 처음 보는 프로젝트·담당 조합은 `placeholderData` 가 비어 목록 전체를 skeleton 으로 갈았습니다. 목은 즉답이라 skeleton 이 14→38ms 동안 번쩍였고, 300ms 지연에서는 목록 높이가 584→296→364px 로 출렁였습니다. skeleton 에 묶음 머리가 없어 첫 줄이 301→345px, **44px** 밀렸습니다(APP-1207 P3).
- 캐시가 있는 조합으로 바꿔도 빠지는 줄마다 `motion` 접힘(180ms)이 돌았습니다. 전체 9줄→고객 4줄 전환에서 새 목록이 서기까지 212ms 가 걸렸습니다.

**된 것**
- 필터를 바꾸면 앞 목록을 그대로 두고 `opacity-60`(150ms)·`inert`·`aria-busy` 로 표시합니다. 개수와 상태 칸도 같이 옅어집니다. 응답이 도착하면 목록 key 를 그 거르기로 바꿔, 줄이 하나씩 접히지 않고 한 번에 바뀝니다. 「더 보기」와 거르기 변경은 따로 구분합니다.
- skeleton 이 도착할 모양과 같아졌습니다. 진행 중은 `mt-3` + 묶음 머리 `h-8`, 완료·취소는 `mt-1` 입니다. 첫 줄 위치 차이는 44px → 0px 이고, e2e `skeleton-geometry` 에 첫 줄 위치 검사(≤4px)를 넣었습니다. 옛 코드에서는 이 검사가 실패하는 것을 확인했습니다.
- 상태 칸을 가리키거나 포커스하면 다른 두 상태의 첫 쪽을 미리 받습니다. 400ms 가리킨 뒤 누르면 skeleton 없이 8ms 만에 섭니다. 미리 받지 않으면 311ms 동안 skeleton 이 보입니다.
- 노트 목록에서 사이드바로 프로젝트를 바꿀 때 새 프로젝트 제목 아래에 남의 노트 16개가 진하게 남던 문제를 고쳤습니다. 이제 옅게 표시하고 손을 막습니다. skeleton 에 날짜 머리(44px)를 넣었고, 첫 로딩 때 「0개의 회의 기록」 대신 자리표시를 보입니다.
- 개인 챗 대화를 불러올 때의 skeleton 을 말풍선과 답 줄 모양으로 바꿨습니다.

**전·후 수치 (300ms 지연)**
| 전환 | 전 | 후 |
|---|---|---|
| 프로젝트 첫 조합 | 목록 → skeleton(296px) → 목록, 329ms | 앞 목록 0.6 → 새 목록, 336ms, skeleton 없음 |
| 캐시 조합 9→4줄 | 212ms(접힘) | 20ms |
| 상태 첫 탭(가리킨 뒤) | skeleton 330ms | 8ms |
| skeleton 첫 줄 위치 | 44px 밀림 | 0px |

**안 된 것 / 표에만 적은 것**
- 설정 창: `workspace-app-shell.tsx:125` 의 `?provider=` 정리가 `router.replace` 라 RSC 왕복이 1회 생깁니다. 멤버·임시 참여자 skeleton 은 떨어진 블록이라 실제 테두리 카드와 모양이 다릅니다. 지시에 따라 이 파일들은 고치지 않았습니다.
- 알림 드롭다운 skeleton 모양도 어긋나지만, 열 때 대개 이미 로딩이 끝나 있어 그대로 두었습니다.
- 프로젝트 메뉴는 미리 받지 않습니다. 프로젝트 수만큼 요청이 나가고, 앞 목록을 옅게 두는 것으로 기다림이 가려지기 때문입니다.
- 목 MSW 는 지연이 없어(수 ms) 실제 서버보다 빠릅니다. 그래서 300ms 지연을 주입해 따로 쟀습니다.

**설계와 달라진 것**: 없습니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1212",
  "uuid": "446a2152-b01e-4e68-94c3-095e7b22758b",
  "title": "할 일 필터를 바꿀 때 화면이 버벅이고 빈 상태가 스칩니다",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-1212/할-일-필터를-바꿀-때-화면이-버벅이고-빈-상태가-스칩니다",
  "gitBranchName": "feature/app-1212-할-일-필터를-바꿀-때-화면이-버벅이고-빈-상태가",
  "createdAt": "2026-10-18T09:17:34.822Z",
  "updatedAt": "2026-10-18T09:51:55.403Z",
  "archivedAt": null,
  "completedAt": "2026-10-18T09:51:55.379Z",
  "startedAt": "2026-10-18T09:17:34.908Z",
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
      "startedAt": "2026-10-18T09:17:34.822Z",
      "endedAt": "2026-10-18T09:51:55.398Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-18T09:51:55.398Z",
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
        "id": "APP-1207",
        "title": "할 일 목록에서 내용·프로젝트·담당·기한 열이 구분되지 않습니다"
      },
      {
        "id": "APP-1215",
        "title": "「더 보기」 버튼이 누르면 폭이 바뀌고 무엇을 하는 버튼인지 안 읽힙니다"
      }
    ],
    "duplicateOf": null
  }
}
```
