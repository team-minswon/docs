# APP-1262 — 랜딩 푸터의 공식 Instagram·Threads 링크 추가

갱신: 2026-11-11

[PRD](../../linear-prd-2026-11-11.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1262/랜딩-푸터의-공식-instagramthreads-링크-추가)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

랜딩페이지에서 HeyMoa의 공식 소셜 계정을 찾을 수 없습니다. 푸터에서 Instagram과 Threads로 이동할 수 있도록 연결합니다.

## 하는 것

- [ ] 브랜드 소개 아래에 Instagram·Threads 공식 링크를 추가합니다.
- [ ] 새 탭 이동과 접근성 안내를 제공합니다.
- [ ] 이슈 번호를 커밋에 붙이고 dev 반영 후 main으로 승격합니다.

## 안 하는 것

* 소셜 프로필이나 기존 게시물 변경은 포함하지 않습니다.

## 완료 기준

- [ ] 두 링크가 공식 @heymoa.app 계정으로 열립니다.
- [ ] 필수 검증과 코드 리뷰를 통과하고 main에 push됩니다.

우선순위: 주요 사용 흐름을 바꾸지 않는 유입 경로 개선으로 Medium입니다.
```

### Linear 댓글 원문

#### 댓글 5e0a0067-2f88-46ce-8d95-467e97e7fd35

```json
{
  "id": "5e0a0067-2f88-46ce-8d95-467e97e7fd35",
  "attachments": [],
  "createdAt": "2026-10-19T11:19:07.030Z",
  "updatedAt": "2026-10-19T11:19:07.002Z",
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
머지: https://github.com/team-minswon/heymoa-web/commit/40bf9098

**된 것**
- 랜딩 브랜드 소개 아래에 Instagram·Threads 공식 링크를 추가했습니다. 새 탭 보안 속성과 접근성 안내를 포함했습니다.
- 테스트 2,776개·E2E 157개, lint·typecheck·build가 통과했습니다. 코드 리뷰에서 수정할 결함은 발견되지 않았습니다.
- dev에 squash 반영 후 main으로 fast-forward하여 양쪽 원격에 push했습니다.

**안 된 것**
- Vercel 운영 배포 완료와 실제 도메인 반영은 아직 확인하지 않았습니다.

**설계와 달라진 것**
- 별도 계약이나 설계 변경은 없습니다.
```

#### 댓글 62689dea-74fd-4bcf-967c-54a074994151

```json
{
  "id": "62689dea-74fd-4bcf-967c-54a074994151",
  "attachments": [],
  "createdAt": "2026-10-19T11:14:50.674Z",
  "updatedAt": "2026-10-19T11:14:50.647Z",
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
기존 랜딩 소셜 링크 변경을 이 이슈에 연결합니다.
최신 dev와 합친 상태에서 테스트·린트·타입 검사·빌드·E2E를 확인한 뒤 코드 리뷰를 진행하겠습니다.
검증 후 `[APP-1262]` 제목으로 dev에 반영하고 main으로 fast-forward하겠습니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1262",
  "uuid": "c6e9a8ff-7bcb-4044-b0e1-bfc8bacea10c",
  "title": "랜딩 푸터의 공식 Instagram·Threads 링크 추가",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1262/랜딩-푸터의-공식-instagramthreads-링크-추가",
  "gitBranchName": "feature/app-1262-랜딩-푸터의-공식-instagramthreads-링크",
  "createdAt": "2026-10-19T11:14:29.792Z",
  "updatedAt": "2026-11-03T14:11:05.164Z",
  "archivedAt": null,
  "completedAt": "2026-10-19T11:19:05.640Z",
  "startedAt": "2026-10-19T11:14:29.888Z",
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
      "startedAt": "2026-10-19T11:14:29.792Z",
      "endedAt": "2026-10-19T11:19:05.663Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-19T11:19:05.663Z",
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
        "id": "APP-1263",
        "title": "랜딩 푸터의 정보 위계와 소셜 아이콘 개선"
      }
    ],
    "duplicateOf": null
  }
}
```
