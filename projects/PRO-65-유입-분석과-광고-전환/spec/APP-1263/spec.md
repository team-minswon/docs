# APP-1263 — 랜딩 푸터의 정보 위계와 소셜 아이콘 개선

갱신: 2026-11-11

[PRD](../../linear-prd-2026-11-11.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1263/랜딩-푸터의-정보-위계와-소셜-아이콘-개선)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

공식 소셜 링크가 텍스트로만 배치되어 있고, 푸터의 소개·탐색·문의 영역이 비슷한 무게로 보여 정보를 찾기 어렵습니다. 다른 SaaS 푸터를 참고해 HeyMoa의 색과 브랜드를 유지하면서 정돈합니다.

## 하는 것

- [ ] Instagram·Threads 브랜드 아이콘과 접근 가능한 링크를 제공합니다.
- [ ] 브랜드 소개, 제품 탐색, 다운로드·약관, 문의의 위계와 간격을 조정합니다.
- [ ] 데스크톱·모바일에서 레이아웃과 링크를 확인합니다.

## 안 하는 것

* 소셜 계정이나 게시물 변경은 포함하지 않습니다.

## 완료 기준

- [ ] 공식 계정 주소와 새 탭 안내가 유지됩니다.
- [ ] 작은 화면에서 가로 넘침 없이 링크를 누를 수 있습니다.
- [ ] 변경에 맞는 검증과 시각 확인을 마칩니다.

우선순위는 주요 제품 동작을 바꾸지 않는 디자인 개선이므로 Medium입니다.
```

### Linear 댓글 원문

#### 댓글 916cc3f1-af48-4884-b7b1-dc8e0cc421ee

```json
{
  "id": "916cc3f1-af48-4884-b7b1-dc8e0cc421ee",
  "attachments": [],
  "createdAt": "2026-10-19T12:29:45.132Z",
  "updatedAt": "2026-10-19T12:29:45.104Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "2180196e-15f1-4fb9-bad3-a6c546370cbe",
    "name": "minswon"
  },
  "onBehalfOf": null
}
```

```markdown
머지: https://github.com/team-minswon/heymoa-web/commit/14e9e24e

**된 것**
- Instagram·Threads 브랜드 아이콘과 44px 터치 영역을 추가하고, 소개·제품·안내·문의의 위계를 정리했습니다.
- 390px 모바일과 데스크톱에서 직접 확인했고 소셜 주소·새 탭 접근성 안내가 유지됩니다.
- 단위 테스트 2776개, 타입 검사, 린트, 빌드를 통과했습니다. E2E 157개 중 3개가 첫 실행에서 시간 초과했고, 실패 3개를 단독 재실행해 모두 통과했습니다.
- codex 리뷰에서 수정이 필요한 결함을 발견하지 않았습니다. dev 반영 후 main에 fast-forward push했습니다.

**안 된 것**
- 운영 배포 완료와 실제 운영 화면 반영은 확인하지 않았습니다.

**설계와 달라진 것**
- 없습니다.
```

#### 댓글 e5543074-e9b5-4aa1-9088-06c8a071832b

```json
{
  "id": "e5543074-e9b5-4aa1-9088-06c8a071832b",
  "attachments": [],
  "createdAt": "2026-10-19T11:56:22.340Z",
  "updatedAt": "2026-10-19T11:56:22.315Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "2180196e-15f1-4fb9-bad3-a6c546370cbe",
    "name": "minswon"
  },
  "onBehalfOf": null
}
```

```markdown
Notion과 tl;dv의 브랜드·탐색·소셜 구성을 확인하고 기존 푸터와 비교합니다.
Instagram·Threads는 브랜드 아이콘으로 구분하고, 소개·링크·문의의 간격과 문구를 조정합니다.
모바일과 데스크톱에서 직접 확인한 뒤 타입과 린트 검증을 진행합니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1263",
  "uuid": "3387a7c8-5a8a-40df-94a9-ca01ac9264d0",
  "title": "랜딩 푸터의 정보 위계와 소셜 아이콘 개선",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1263/랜딩-푸터의-정보-위계와-소셜-아이콘-개선",
  "gitBranchName": "feature/app-1263-랜딩-푸터의-정보-위계와-소셜-아이콘",
  "createdAt": "2026-10-19T11:54:24.723Z",
  "updatedAt": "2026-11-03T14:11:02.956Z",
  "archivedAt": null,
  "completedAt": "2026-10-19T12:29:43.431Z",
  "startedAt": "2026-10-19T11:54:24.824Z",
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
      "startedAt": "2026-10-19T11:54:24.723Z",
      "endedAt": "2026-10-19T12:29:43.462Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-19T12:29:43.462Z",
      "endedAt": null
    }
  ],
  "createdBy": "minswon",
  "createdById": "2180196e-15f1-4fb9-bad3-a6c546370cbe",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-65] 유입 분석과 광고 전환",
  "projectId": "0b725aa0-2f1a-43c4-ab0a-0745789a9b9e",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "41437c18-1da5-4b1c-8206-958bf0fc96c5",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1262",
        "title": "랜딩 푸터의 공식 Instagram·Threads 링크 추가"
      }
    ],
    "duplicateOf": null
  }
}
```
