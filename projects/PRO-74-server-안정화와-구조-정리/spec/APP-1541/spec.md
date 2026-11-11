# APP-1541 — 멈춘 프로젝트 요약 생성 경로 철거 (server)

갱신: 2026-11-11

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1541/멈춘-프로젝트-요약-생성-경로-철거-server)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

프로젝트 개념 요약 생성은 <issue id="abdb1811-7284-46c0-86ab-f26822d5289c" label="APP-925" href="https://linear.app/minswon/issue/APP-925/안건-정본과-회의-간-연결을-서버가-받거나-보여-줄-자리가-없습니다-server" /> 에서 멈췄습니다. 부르던 계기는 지워졌는데 요청 보관(`RequestProjectSummaryHandler` 등), 아웃박스 위임기, 콜백 수신, 만료 스윕이 남아 있습니다. 요청이 새로 생기지 않아 나머지도 영영 돌지 않는 코드입니다.

## 하는 것

- [ ] 운영 DB 의 미처리 행(아웃박스 PENDING·미종결 요청)이 0 인지 확인한다
- [ ] 요청 보관·위임기·콜백 수신·만료 스윕과 그 테스트를 지운다
- [ ] 내부 계약(콜백 엔드포인트)이 빠지면 docs 미러를 같은 흐름에서 맞춘다

## 안 하는 것

* 표(`project_analysis_requests`·`project_concept_summaries` 등) 삭제 — 데이터가 사라지므로 별도 결정
* 이미 저장된 요약을 읽는 경로가 화면에 쓰이면 그 경로는 남긴다

## 완료 기준

- [ ] 지운 뒤 main 에 요약 생성 요청을 만드는 경로가 없다
- [ ] 전체 빌드 통과

---

* 선행: 없음
* 후속: ai 쪽 소비·콜백 코드 철거(확인 뒤 이슈)
* 근거: docs `projects/PRO-74-server-안정화와-구조-정리/diagnosis.md` 5-2
```

### Linear 댓글 원문

조회된 댓글 없음.

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1541",
  "uuid": "a93b630b-f91e-462d-94d4-e5460c400fbb",
  "title": "멈춘 프로젝트 요약 생성 경로 철거 (server)",
  "priority": {
    "value": 4,
    "name": "Low"
  },
  "url": "https://linear.app/minswon/issue/APP-1541/멈춘-프로젝트-요약-생성-경로-철거-server",
  "gitBranchName": "feature/app-1541-멈춘-프로젝트-요약-생성-경로-철거",
  "createdAt": "2026-11-10T02:10:59.753Z",
  "updatedAt": "2026-11-10T03:13:43.097Z",
  "archivedAt": null,
  "completedAt": "2026-11-10T03:13:43.059Z",
  "startedAt": "2026-11-10T02:10:59.817Z",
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
  "attachments": [],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-11-10T02:10:59.753Z",
      "endedAt": "2026-11-10T03:13:43.090Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-10T03:13:43.090Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-74] heymoa-server 안정화와 구조 정리",
  "projectId": "63dda584-7312-4924-8fb1-2b6b856ca125",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "a0895d69-f625-433c-ac35-3d79516c0bb5",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-925",
        "title": "안건 정본과 회의 간 연결을 서버가 받거나 보여 줄 자리가 없습니다 (server)"
      }
    ],
    "duplicateOf": null
  }
}
```
