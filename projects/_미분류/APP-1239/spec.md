# APP-1239 — 사용 가이드 페이지의 검색이 머리말 구석에 작게 있어 눈에 띄지 않습니다

갱신: 2026-10-22

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1239/사용-가이드-페이지의-검색이-머리말-구석에-작게-있어-눈에-띄지-않습니다)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 현상

기능·상황 가이드 페이지의 검색 「가이드 검색 ⌘K」가 머리말 박스 오른쪽 위 구석에 작은 버튼으로만 있어 눈에 띄지 않습니다. 허브에는 큰 검색창이 있는데 하위 페이지와 모양이 다릅니다.

## 하는 것

* 머리말 박스 안, 제목·요약 문단 바로 아래로 검색 트리거를 내리고 허브 히어로 검색창과 같은 생김새(폭·높이·글자 크기)로 키웁니다.
* 플레이스홀더 「검색어를 입력하세요 (예: 녹음, 용어 사전)」, 오른쪽에 `⌘K`/`/` 표시. 누르거나 포커스하면 기존 ⌘K 팔레트가 열립니다.
* 「최종 수정일」 줄이 빠진 자리와 함께 머리말 순서(제목 → 요약 → 검색)와 간격을 정리합니다. 박스 높이 점프 없음.

## 안 하는 것

* 팔레트·검색 색인·사이드바의 「찾기」 입력 동작 변경, 모바일 전용 작업.

## 완료 기준

* 1440·1024 에서 머리말 검색이 제목·요약 아래에 크게 보이고, 클릭·⌘K 로 팔레트가 열린다.
* 단위·e2e(help-search 등) 통과, 타입·린트·빌드 통과.
```

### Linear 댓글 원문

#### 댓글 abba284a-6943-4122-95c8-1be16d25b644

```json
{
  "id": "abba284a-6943-4122-95c8-1be16d25b644",
  "attachments": [],
  "createdAt": "2026-10-18T14:26:57.768Z",
  "updatedAt": "2026-10-18T14:26:57.744Z",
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
머지: dev·main ea46ab9e, 접근성 이름 보정 0e8515c8.

**된 것**
- 머리말 검색을 제목·요약 아래 허브와 같은 큰 검색창 모양(h-14, 16px)으로 내렸습니다. 누르거나 ⌘K 를 누르면 기존 팔레트가 열립니다. 기능·상황·그룹 페이지 공통, 박스 높이 점프 없음.
- Lighthouse 접근성 100·SEO 100(허브·기능 페이지).

**안 된 것 / 판단**
- 단축키 표시는 `⌘K` 만 둡니다. `/` 는 사이드바의 「찾기」 입력으로 가므로 같은 칸에 두 단축키를 적으면 오해를 줍니다.
- 사이드바의 「찾기」는 이 페이지 안 찾기라 역할이 달라 그대로 뒀습니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1239",
  "uuid": "773bab3c-7814-47b2-83db-ca5a8f593436",
  "title": "사용 가이드 페이지의 검색이 머리말 구석에 작게 있어 눈에 띄지 않습니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1239/사용-가이드-페이지의-검색이-머리말-구석에-작게-있어-눈에-띄지-않습니다",
  "gitBranchName": "feature/app-1239-사용-가이드-페이지의-검색이-머리말-구석에-작게-있어",
  "createdAt": "2026-10-18T14:04:08.203Z",
  "updatedAt": "2026-10-18T14:27:10.972Z",
  "archivedAt": null,
  "completedAt": "2026-10-18T14:27:10.959Z",
  "startedAt": "2026-10-18T14:04:08.280Z",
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
      "startedAt": "2026-10-18T14:04:08.203Z",
      "endedAt": "2026-10-18T14:27:10.969Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-18T14:27:10.969Z",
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
        "id": "APP-1237",
        "title": "사용 가이드 화면에 전환·진입 애니메이션이 없어 딱딱하게 느껴집니다"
      }
    ],
    "duplicateOf": null
  }
}
```
