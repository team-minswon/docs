# APP-1241 — 사용 가이드의 연보라 배경이 제품 화면의 중립 회색과 어긋나 튑니다

갱신: 2026-10-22

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1241/사용-가이드의-연보라-배경이-제품-화면의-중립-회색과-어긋나-튑니다)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 현상

사용 가이드(허브 히어로, 기능·상황 페이지 머리말 박스, 사이드바 패널, 카드·「이 페이지」·콜아웃 박스)의 배경·테두리가 연보라(lavender) 틴트라 제품 화면의 중립 회색과 어긋나 튑니다.

## 하는 것

* 가이드의 연보라 배경·테두리를 이 레포의 중립 회색 토큰(`--el-*`)으로 바꿉니다. 새 색을 만들지 않습니다.
* 강조색(링크, 활성 항목, 단계 번호 원, 버튼)은 그대로 유지해 위계를 지킵니다.
* 카드 hover·선택 구분이 회색 위에서 묻히지 않게 한 단계씩 벌립니다.
* 가이드 전용 하드코딩 색은 한 곳(토큰)에 모읍니다.

## 안 하는 것

* 랜딩·제품 화면 등 가이드 밖 색 변경, 모바일 전용 작업.

## 완료 기준

* 1440·1024 에서 전·후 캡처 비교, 글자 대비 WCAG AA 4.5:1 이상.
* 게이트와 가이드 e2e 통과.
```

### Linear 댓글 원문

#### 댓글 b1c615de-17f7-4e2f-b6b5-ce005ec1793f

```json
{
  "id": "b1c615de-17f7-4e2f-b6b5-ce005ec1793f",
  "attachments": [],
  "createdAt": "2026-10-18T14:27:04.297Z",
  "updatedAt": "2026-10-18T14:27:04.282Z",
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
## 완료 (⑤)
머지: dev·main b17c97bd.

**된 것**
- 가이드의 보라 틴트(`--tv-ink·body·muted·rule·lav`)를 `components/help/help-vars.ts` 한 곳에서 `--el-*` 중립 토큰으로 갈아 끼웠습니다(루트와 대화상자). 새 색 없음. 브랜드 보라·노랑 강조는 그대로.
- 머리말·판은 `surface-strong`, 사이드바·목차 판은 `canvas`로 한 단계씩 벌렸고, 회색 판 위 muted 글자는 `--el-muted` 를 `--el-body` 쪽으로 30% 당겨 4.5:1 이상(약 4.9:1)을 지켰습니다. 그림자도 중립 잉크로 토큰화.
- Lighthouse 접근성 100. 1440·1024 전·후 캡처 확인.

**안 된 것**
- 공유용 OG 이미지(`lib/help/og.tsx`)는 satori 라 CSS 변수를 못 써서 보라 배경을 그대로 뒀습니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1241",
  "uuid": "e84581ab-f2b9-41f9-b4ee-150f1883886f",
  "title": "사용 가이드의 연보라 배경이 제품 화면의 중립 회색과 어긋나 튑니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1241/사용-가이드의-연보라-배경이-제품-화면의-중립-회색과-어긋나-튑니다",
  "gitBranchName": "feature/app-1241-사용-가이드의-연보라-배경이-제품-화면의-중립-회색과",
  "createdAt": "2026-10-18T14:04:25.249Z",
  "updatedAt": "2026-10-18T14:27:14.388Z",
  "archivedAt": null,
  "completedAt": "2026-10-18T14:27:14.366Z",
  "startedAt": "2026-10-18T14:04:25.331Z",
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
      "startedAt": "2026-10-18T14:04:25.249Z",
      "endedAt": "2026-10-18T14:27:14.383Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-18T14:27:14.383Z",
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
    "relatedTo": [],
    "duplicateOf": null
  }
}
```
