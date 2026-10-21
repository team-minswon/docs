# APP-1161 — 제목 글꼴을 EB Garamond·Noto Serif KR 세리프에서 사이트 기본 산세리프로 통일합니다

갱신: 2026-10-22

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1161/제목-글꼴을-eb-garamondnoto-serif-kr-세리프에서-사이트-기본-산세리프로-통일합니다)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 현상

「모든 노트」·노트 제목·설정·랜딩 등 제목 38곳이 `font-serif`(라틴 EB Garamond + 한글 Noto Serif KR)로 그려져, 본문·버튼·내비게이션(Inter + 시스템 고딕)과 글꼴이 섞여 보입니다. 사용자가 사이트에서 보통 쓰는 글꼴로 통일하기로 했습니다.

## 할 일

* `--font-serif`·`--font-heading`을 쓰는 곳을 모두 사이트 기본 글꼴(Inter, 한글은 시스템 고딕)로 통일합니다
* 쓰지 않게 된 `@fontsource/eb-garamond`·`@fontsource/noto-serif-kr` import와 패키지를 걷어내 첫 방문 글꼴 전송량을 줄입니다
* 굵기(300)·자간이 산세리프에서 어색하면 제목 자리별로 다듬습니다
* DESIGN.md의 타이포 설명을 현재 상태로 고칩니다

## 안 하는 것

회의록 PDF의 제목 「회의록」 글꼴(PDF 문서 안에서 쓰는 별도 글꼴), 로고 이미지.
```

### Linear 댓글 원문

#### 댓글 a5587d47-178f-4c8b-bb31-050e74f70c65

```json
{
  "id": "a5587d47-178f-4c8b-bb31-050e74f70c65",
  "attachments": [],
  "createdAt": "2026-10-17T00:33:08.737Z",
  "updatedAt": "2026-10-17T00:33:08.711Z",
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
머지: b60451d8 (dev 로컬 squash → main fast-forward)

**된 것**
- 제목에 쓰던 `font-serif`를 37개 파일에서 걷어내 제목도 본문과 같은 글꼴(Inter, 한글은 시스템 고딕)로 그려집니다. `--font-heading`은 산세리프를 가리키게 했습니다(시트·다이얼로그 제목 기본값 포함)
- 쓰지 않게 된 `@fontsource/eb-garamond`·`@fontsource/noto-serif-kr` import와 패키지 의존성을 제거했습니다(404 페이지의 import 포함). 첫 방문 글꼴 전송량이 줄어듭니다
- DESIGN.md의 타이포 설명을 현재 상태(Inter 하나, 세리프 폐기)로 고쳤습니다
- 검증: vitest 2502개, lint·typecheck·build, smoke e2e 59개 통과, codex 리뷰 지적 없음. 목 환경에서 모든 노트·노트 제목·랜딩·404를 찍어 확인했습니다. 가는 굵기(300) 제목은 산세리프에서도 자연스럽게 보였습니다

**안 된 것**
- 회의록 PDF의 제목 「회의록」 글꼴(Noto Serif KR 서브셋)은 PDF 안 별도 글꼴이라 그대로 뒀습니다
- 운영 반영 뒤 실제 화면은 눈으로 확인하지 못했습니다

**설계와 달라진 것**
없습니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1161",
  "uuid": "042bce26-77f6-457b-8b84-1a4e0fdfdf2e",
  "title": "제목 글꼴을 EB Garamond·Noto Serif KR 세리프에서 사이트 기본 산세리프로 통일합니다",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1161/제목-글꼴을-eb-garamondnoto-serif-kr-세리프에서-사이트-기본-산세리프로-통일합니다",
  "gitBranchName": "feature/app-1161-제목-글꼴을-eb-garamondnoto-serif-kr-세리프에서-사이트",
  "createdAt": "2026-10-17T00:29:08.399Z",
  "updatedAt": "2026-10-17T00:33:10.028Z",
  "archivedAt": null,
  "completedAt": "2026-10-17T00:33:09.995Z",
  "startedAt": "2026-10-17T00:29:08.502Z",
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
      "startedAt": "2026-10-17T00:29:08.399Z",
      "endedAt": "2026-10-17T00:33:10.019Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-17T00:33:10.019Z",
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
