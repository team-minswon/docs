# APP-1425 — ai 옛 분석 테이블 삭제

갱신: 2026-10-26


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1425](https://linear.app/minswon/issue/APP-1425/ai-옛-분석-테이블-삭제). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
## 무엇

ai DB에서 더 이상 읽고 쓰는 코드가 없는 옛 테이블 둘을 지웁니다. 사용자가 삭제를 승인했습니다.

* `analysis_results` — 지운 3섹션 분석 lane의 멱등성 캐시(<issue id="ec3fc0a1-e0dd-4748-be17-ea1edbd29ee3" href="https://linear.app/minswon/issue/APP-569/회의-뒤-분석의-ai-판정-담당기한-매핑-충돌-리트리버-회의-간-관계-연결-커뮤니티">APP-569</issue> 이후 미사용)
* `project_analysis_runs` — 걷어낸 프로젝트 분석 lane의 실행 기록(<issue id="7c0a9c4c-ee8b-49c5-b74b-ae82f6b15e1c" href="https://linear.app/minswon/issue/APP-827/회의-간-연결-후보검증-2단계-닫음바꿈이어짐-안건-이어짐-ai">APP-827</issue> 이후 미사용)

## 운영 현황 (2026-10-24, 읽기 전용 count)

* `analysis_results`: 102행, 마지막 `created_at` 2026-09-12 05:56 UTC, 416 kB
* `project_analysis_runs`: 131행(시각 칸 없음), 23 MB
* 운영 이미지 `b0dd844`(dev HEAD)는 두 테이블을 읽지 않습니다. FK·뷰 의존 없음

## 완료 조건

* 새 alembic 마이그레이션이 두 테이블을 drop합니다. downgrade는 빈 테이블만 되살립니다(데이터 복구 불가)
* 남은 참조(docstring·테스트 fixture·ERD 문서·하네스 규칙) 정리
* 검사 넷 통과, PR CI 통과 후 dev 병합. 배포는 하지 않습니다
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1425",
  "uuid": "da1dcb86-2757-474b-ac90-a86729709e0b",
  "title": "ai 옛 분석 테이블 삭제",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1425/ai-옛-분석-테이블-삭제",
  "gitBranchName": "feature/app-1425-ai-옛-분석-테이블-삭제",
  "createdAt": "2026-10-24T08:58:34.456Z",
  "updatedAt": "2026-10-24T13:47:05.152Z",
  "archivedAt": null,
  "completedAt": "2026-10-24T09:07:11.910Z",
  "startedAt": "2026-10-24T08:58:34.833Z",
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [
    "heymoa-ai",
    "Improvement"
  ],
  "attachments": [
    {
      "id": "2b23c526-9de7-4069-a6fd-04dc3acd22d6",
      "title": "[PRO-69] ai 옛 표 삭제 배포(td:71) 기록 (APP-1425)",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/295"
    },
    {
      "id": "31a9170a-182b-4f28-b0bd-4fc0f8381005",
      "title": "[APP-1425] ai 옛 분석 테이블 삭제",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-ai/pull/286"
    }
  ],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-24T08:58:34.456Z",
      "endedAt": "2026-10-24T09:07:11.922Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-24T09:07:11.922Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-69] 데이터 보관 최소화와 계정·워크스페이스 삭제",
  "projectId": "d41297f4-3033-4d2e-a03f-a2232aa2fa54",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "41437c18-1da5-4b1c-8206-958bf0fc96c5",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-827",
        "title": "회의 간 연결 — 후보·검증 2단계 · 닫음/바꿈/이어짐 · 안건 이어짐 (ai)"
      }
    ],
    "duplicateOf": null
  },
  "projectSnapshot": {
    "id": "P-APP-77",
    "uuid": "d41297f4-3033-4d2e-a03f-a2232aa2fa54",
    "name": "[PRO-69] 데이터 보관 최소화와 계정·워크스페이스 삭제",
    "status": {
      "id": "ec53fb0d-6101-4681-a6dc-d6b80eb59fba",
      "name": "Backlog",
      "type": "backlog"
    },
    "completedAt": null,
    "url": "https://linear.app/minswon/project/pro-69-데이터-보관-최소화와-계정워크스페이스-삭제-99a804703f9e"
  }
}
```


### 댓글


댓글 없음.
