# APP-1011 — PRO-57 마무리 정리가 남았다 (qa-kit, 테스트, docs 다이어그램)

갱신: 2026-10-16

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1011/pro-57-마무리-정리가-남았다-qa-kit-테스트-docs-다이어그램)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Done`, 우선순위 `Low`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

```markdown
PRO-57 중 발견했지만 범위 밖이라 미룬 가벼운 정리 묶음입니다. 하나씩 따로 올릴 만큼은 아닙니다.

- [ ] qa-kit `db-analysis-once` 시나리오 수정 (lab QA에서 실패하던 항목)
- [ ] 테스트 정리: 검토에서 나온 중복·거울 테스트 후보, 독립 리스너 순서(`@Order` 없음) 메모
- [ ] 루트 모듈의 `heymoa.persistence-conventions` 불필요 여부 확인 (Q7 발견, 동작 영향 없음)
- [ ] docs repo 다이어그램을 새 멀티모듈 구조로 수정
- [ ] 로컬 워크트리·브랜치 정리 (이슈 아님, 체크리스트로만)
- [ ] README.md 에 mermaid 모듈 구조 추가 (참고: flex-public/hexagonal-module-sample corehr/README.md)
```

## 댓글 원문

### 댓글 e46804aa-1cc9-43b5-8ac0-97a35a60d5cc

```json
{
  "id": "e46804aa-1cc9-43b5-8ac0-97a35a60d5cc",
  "attachments": [],
  "createdAt": "2026-10-09T00:58:05.305Z",
  "updatedAt": "2026-10-09T00:58:05.259Z",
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
PR: https://github.com/team-minswon/heymoa-server/pull/433 (병합), README는 #425·#426

**된 것**
- README 모듈 구조·런타임 연결 mermaid(#425, #426)와 AGENTS.md 규칙 추가.
- 루트(조립) 모듈에서 쓰지 않는 `heymoa.persistence-conventions`를 뺐습니다(#433). `spotlessCheck build` 통과(테스트 3,108건 실패 0), bootJar 위치 불변. codex(gpt-6.1-sol) 적대적 리뷰는 지적 없음(KSP·Querydsl·kotlin-jpa·allopen 효과를 열거해 루트 미사용 확인, 영속 클래스 63개 final 아님·no-arg 확인).
- lab QA 키트 `db-analysis-once`가 환경의 `ANALYSIS_TWO_PHASE`를 읽어 기대 건수(켬 2·2, 꺼짐 1·1, 못 읽으면 skip)를 정하도록 고쳤습니다(박스 저장소 `8bd12d6`, 원격 없음).

**안 된 것**
- 테스트 정리: 이전 4개 리뷰의 후보는 이미 반영돼 구체 후보가 없어 하지 않았습니다.
- docs repo 구조 다이어그램: 기존 문서가 날짜별 스냅샷(`architecture/*/날짜.md`)이라 고치지 않았습니다. 새 날짜 문서를 추가할지는 결정이 필요합니다.
- qa-kit 수정은 end-to-end 실행을 못 했습니다(다음 lab 실행의 `db.txt`에 `TWO_PHASE=true`가 찍히는지 확인 필요).
- 로컬 워크트리·브랜치 정리는 이슈 밖 작업으로 남겼습니다.

**설계와 달라진 것**
- 없습니다. (#425 병합 때 제목의 이슈 번호로 자동 Done이 된 일이 있어 이번에 의도적으로 닫습니다.)
```

### 댓글 f1ef276b-7049-426a-afbc-ca0232fb7d39

```json
{
  "id": "f1ef276b-7049-426a-afbc-ca0232fb7d39",
  "attachments": [],
  "createdAt": "2026-10-09T00:45:30.830Z",
  "updatedAt": "2026-10-09T00:45:30.803Z",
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
상태를 Backlog로 되돌립니다. README PR #425가 병합될 때 제목의 `[APP-1011]` 때문에 이슈가 자동으로 Done이 됐는데, 체크리스트가 남아 있었습니다(README 항목만 끝남).
- 남은 것: qa-kit `db-analysis-once`(two-phase 켠 환경이면 요청 2건), 테스트 정리, 루트 모듈의 `heymoa.persistence-conventions` 불필요 여부 확인, docs repo 다이어그램 수정.
- 지금은 손을 떼고 있어 Backlog로 둡니다.
```

### 댓글 557c0f4c-e109-41ba-9e5a-e4f82ffd1c47

```json
{
  "id": "557c0f4c-e109-41ba-9e5a-e4f82ffd1c47",
  "attachments": [],
  "createdAt": "2026-10-08T09:28:50.266Z",
  "updatedAt": "2026-10-08T09:28:50.229Z",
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
진행 상황(10-08): README 항목을 끝냈습니다.
- PR #425, #426 병합: 루트 `README.md`에 모듈 의존 그래프와 런타임 연결 mermaid 두 장을 추가했고, #426에서 화살표 겹침을 줄이도록 단순화했습니다. `AGENTS.md`에 「모듈 구조가 바뀌면 README 그림도 같은 PR에서 고친다」 규칙을 넣었습니다.
- 남은 체크리스트: qa-kit `db-analysis-once` 수정(two-phase 켠 환경이면 요청 2건), 테스트 정리, 루트 모듈의 `heymoa.persistence-conventions` 불필요 여부 확인, docs repo 다이어그램 수정. 이슈는 In Progress로 둡니다.
```

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1011",
  "uuid": "c8af0826-f715-4e59-95a3-3665fceb573b",
  "title": "PRO-57 마무리 정리가 남았다 (qa-kit, 테스트, docs 다이어그램)",
  "priority": {
    "value": 4,
    "name": "Low"
  },
  "url": "https://linear.app/minswon/issue/APP-1011/pro-57-마무리-정리가-남았다-qa-kit-테스트-docs-다이어그램",
  "gitBranchName": "feature/app-1011-pro-57-마무리-정리가-남았다-qa-kit-테스트-docs",
  "createdAt": "2026-10-08T05:21:07.653Z",
  "updatedAt": "2026-10-09T00:57:55.803Z",
  "archivedAt": null,
  "completedAt": "2026-10-09T00:57:55.773Z",
  "startedAt": "2026-10-09T00:55:29.724Z",
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [
    "heymoa-server",
    "Improvement"
  ],
  "attachments": [
    {
      "id": "71c18f5b-6644-4814-b132-048d45e34e7e",
      "title": "[APP-1011] 조립 모듈에서 쓰지 않는 영속 규약 플러그인을 뺀다",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/433"
    },
    {
      "id": "ee10fbcc-02a4-4b40-bcde-55b942b840c4",
      "title": "[APP-1011] README 그림 배치를 단순화합니다",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/426"
    },
    {
      "id": "289152df-357c-4b8a-9773-4f6ebf5cb50f",
      "title": "[APP-1011] README에 모듈 구조와 런타임 연결 mermaid 추가",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/425"
    }
  ],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "1a84957b-42f3-41b0-a825-cb56849ce7b3",
        "name": "Backlog",
        "type": "backlog"
      },
      "startedAt": "2026-10-08T05:21:07.653Z",
      "endedAt": "2026-10-08T05:31:21.558Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-08T05:31:21.558Z",
      "endedAt": "2026-10-08T05:34:50.401Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-08T05:34:50.401Z",
      "endedAt": "2026-10-09T00:45:29.446Z"
    },
    {
      "state": {
        "id": "1a84957b-42f3-41b0-a825-cb56849ce7b3",
        "name": "Backlog",
        "type": "backlog"
      },
      "startedAt": "2026-10-09T00:45:29.446Z",
      "endedAt": "2026-10-09T00:55:29.748Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-09T00:55:29.748Z",
      "endedAt": "2026-10-09T00:57:55.794Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-09T00:57:55.794Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "696183c3-d16d-46db-be01-647f95ad40f6",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1012",
        "title": "Soniox 끝점 최대 지연 1.5초와 실시간 화자 분리 끄기"
      }
    ],
    "duplicateOf": null
  }
}
```
