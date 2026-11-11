# APP-1469 — AI 회의록 가이드의 검색 제목과 확정 단계 정정

갱신: 2026-11-11

[PRD](../../linear-prd-2026-11-11.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1469/ai-회의록-가이드의-검색-제목과-확정-단계-정정)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

첫 회의 가이드는 제목이 포괄적이고 설명에 AI 회의록 작성이라는 주제가 드러나지 않습니다. 연결된 요약 검토·확정 가이드에도 프로젝트 반영 항목을 직접 선택하는 단계가 빠져 있습니다. 본문은 결정과 할 일을 확인한 뒤 검토 완료만 누르면 프로젝트에 반영된다고 안내하지만, 현재 제품은 프로젝트에 추가할 항목의 스위치를 먼저 켜야 합니다. 검색으로 들어온 사용자가 실제 동작에 맞는 안내를 받도록 한국어와 영어를 함께 고칩니다.

## 하는 것

- [X] 기존 첫 회의 가이드의 제목과 세 가이드의 설명을 AI 회의록 작성·녹음·요약 검토라는 실제 내용에 맞춥니다.
- [X] 결정·할 일 선택, 기존 결정 대체·유지, 검토 완료 결과를 현재 제품 기준으로 안내합니다.
- [X] 첫 회의·요약 검토·요약 확정 가이드 세 페이지의 한국어·영어 본문과 수정일을 함께 갱신합니다.

## 안 하는 것

* slug·anchor·navTitle이나 가이드 화면 구조를 바꾸지 않습니다.
* 확인하지 않은 검색량이나 순위 상승을 약속하지 않습니다.

## 완료 기준

- [X] 제목·description·공유 카드·검색 색인·JSON-LD가 같은 콘텐츠 원본에서 생성됩니다.
- [X] 사용자가 항목 선택 후 검토 완료해야 선택한 결과만 프로젝트에 반영된다는 내용을 읽을 수 있습니다.
- [X] 두 언어의 가이드 구조·링크·메타 테스트가 통과합니다.

---

* 관련: <issue id="fdb367ba-f150-4760-9909-1f8d609ae9da" label="APP-1467" href="https://linear.app/minswon/issue/APP-1467/claude-seo-프로젝트-범위-설치와-seo-점검-절차" />, <issue id="d75cf66e-fee6-45e5-abad-2fab700b9c9c" label="APP-1270" href="https://linear.app/minswon/issue/APP-1270/결정사항할-일의-명시적-승인-ui와-소개-페이지-흐름-정합성" />
* 대상: [https://heymoa.app/help/situations/first-meeting](<https://heymoa.app/help/situations/first-meeting>)
```

### Linear 댓글 원문

#### 댓글 55132116-23e2-4bbe-88cf-2b85b9ffab05

```json
{
  "id": "55132116-23e2-4bbe-88cf-2b85b9ffab05",
  "attachments": [],
  "createdAt": "2026-10-30T04:41:19.375Z",
  "updatedAt": "2026-10-30T04:53:16.018Z",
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
머지: [e9ee062a](https://github.com/team-minswon/heymoa-web/commit/e9ee062a5c8191bcbfc01ed3d6e374bffe755369)

사용자 요청에 따라 검증한 로컬 dev 묶음을 origin/main에 push했습니다. 원격 main의 끝 커밋은 1f7a0996입니다.

**된 것**
첫 회의·요약 검토·요약 확정 가이드의 한국어·영어 6개 파일을 수정했습니다. 첫 회의의 제목·설명을 AI 회의록 작성 주제로 구체화하고, 반영할 결정·할 일의 스위치 선택과 제안 처리·확정 단계를 현재 코드에 맞췄습니다. 로컬 운영 HTML의 canonical·공유 주소·수정일과 브라우저 표시를 확인했습니다.

**검증**
단위 테스트 3,377개, 타입 검사, 빌드, 린트 오류 0건(기존 경고 2건), 새 목 서버 전체 E2E 289개 통과·1개 건너뜀을 확인했습니다. 병합 후 테스트한 브랜치와 파일 트리가 같은 것도 확인했습니다.

**안 된 것**
자동 배포 완료 여부와 검색 순위·유입 개선 효과는 아직 확인하지 않았습니다. 추가 Python·Chromium 런타임은 사용자 선택에 따라 설치하지 않았습니다.

**설계와 달라진 것**
같은 누락이 있는 연결 가이드 두 페이지도 함께 고쳤습니다.
```

#### 댓글 09d974b2-7fd8-4030-934d-712516d352ee

```json
{
  "id": "09d974b2-7fd8-4030-934d-712516d352ee",
  "attachments": [],
  "createdAt": "2026-10-30T04:18:51.648Z",
  "updatedAt": "2026-10-30T04:18:51.622Z",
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
연결된 요약 검토·확정 가이드에도 같은 선택 단계 누락이 있어 범위를 세 페이지의 한국어·영어판으로 넓혔습니다.
`review-row.tsx`의 projectSelected 스위치와 `review-board.tsx`의 확정 조건을 기준으로 안내를 맞춥니다.
스위치를 켜지 않은 결정·할 일은 회의록에만 남으며, 선택한 항목의 제안만 처리 방법을 골라야 한다고 안내합니다.
```

#### 댓글 dd1494fb-5cde-4a1b-9a82-1fc5789df85f

```json
{
  "id": "dd1494fb-5cde-4a1b-9a82-1fc5789df85f",
  "attachments": [],
  "createdAt": "2026-10-30T04:17:41.783Z",
  "updatedAt": "2026-10-30T04:17:41.759Z",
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
첫 회의 가이드와 현재 요약 검토 화면·기능 가이드를 대조합니다.
기존 경로와 섹션 ID는 유지하고, 한국어·영어의 제목·설명·선택 후 확정 단계를 함께 고칩니다.
가이드 콘텐츠 테스트와 운영 빌드 HTML에서 검색용 메타데이터와 실제 안내가 일치하는지 확인하겠습니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1469",
  "uuid": "e3475b38-1f33-4793-b095-1690fbe36f93",
  "title": "AI 회의록 가이드의 검색 제목과 확정 단계 정정",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1469/ai-회의록-가이드의-검색-제목과-확정-단계-정정",
  "gitBranchName": "feature/app-1469-ai-회의록-가이드의-검색-제목과-확정",
  "createdAt": "2026-10-30T04:17:21.862Z",
  "updatedAt": "2026-10-30T04:53:16.018Z",
  "archivedAt": null,
  "completedAt": "2026-10-30T04:41:18.074Z",
  "startedAt": "2026-10-30T04:17:40.626Z",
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
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-30T04:17:21.862Z",
      "endedAt": "2026-10-30T04:17:40.643Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-30T04:17:40.643Z",
      "endedAt": "2026-10-30T04:41:18.091Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-30T04:41:18.091Z",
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
  "cycleId": "06b3aa48-7203-4d2b-8bcc-a165d490a987",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1467",
        "title": "claude-seo 프로젝트 범위 설치와 SEO 점검 절차"
      },
      {
        "id": "APP-1270",
        "title": "결정사항·할 일의 명시적 승인 UI와 소개 페이지 흐름 정합성"
      },
      {
        "id": "APP-1470",
        "title": "검색 의도별 키워드 배치와 회의록 작성 가이드 보강"
      }
    ],
    "duplicateOf": null
  }
}
```
