# APP-1533 — 주기 쿼리와 확정 기록 조회의 인덱스 정합 — 턴 워치독 · 만료 스윕 · 확정 FK · 멤버십 · 업체 잡 ID

갱신: 2026-11-11

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1533/주기-쿼리와-확정-기록-조회의-인덱스-정합-턴-워치독-만료-스윕-확정-fk-멤버십-업체-잡-id)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

운영 누적 통계에서 인덱스를 못 타는 조회가 확인됐습니다. 채팅 턴 워치독(1초 주기)은 상태를 바인드 값으로 넘겨 부분 인덱스를 못 탔고(`agent_chat_turns` 순차 스캔 344만 회), 회의 분석 요청 만료 스윕은 V20261006_1659 뒤로 쿼리 조건과 부분 인덱스 조건이 어긋났습니다(순차 스캔 10.5만 회). 확정 기록을 가리키는 FK 와 멤버십·업체 잡 ID 조회에는 맞는 인덱스가 없었습니다. 표가 작아 지금 비용은 낮지만 행이 늘수록 기울기가 커집니다.

## 하는 것

- [X] 턴 워치독 조회의 상태를 리터럴로 적어 `uq_agent_chat_turns_live` 를 타게 한다
- [X] `V20261110_1056`: 만료 스윕 부분 인덱스를 지금 조건으로 교체
- [X] `V20261110_1057`: `meeting_approvals(project_id, approval_version)` 와 확정 기록 FK 인덱스 셋
- [X] `V20261110_1058`: `workspace_members(user_id, created_at, id)`, `diarization_jobs(provider_job_id)` 부분 인덱스

## 안 하는 것

* `CREATE INDEX CONCURRENTLY` — 기존 판단(V20260929_2224)대로 `lock_timeout` 만 건다. 대상 표가 수백\~2만 행
* 회의 목록 정렬 키의 열 백필, 안 쓰이는 인덱스 삭제

## 완료 기준

- [X] 저장소가 실제로 내는 SQL 을 잡아 계획으로 보는 `PartialIndexUsageIT` 통과
- [ ] 배포 뒤 `pg_stat_user_indexes` 에서 새 인덱스의 `idx_scan` 이 오른다

---

* 선행: 없음
* 후속: 없음
* 근거: docs `projects/PRO-74-server-안정화와-구조-정리/diagnosis.md` 3-1\~3-4 · 3-7
```

### Linear 댓글 원문

조회된 댓글 없음.

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1533",
  "uuid": "fd7b8a61-898c-4407-95c9-fa4dd1e01326",
  "title": "주기 쿼리와 확정 기록 조회의 인덱스 정합 — 턴 워치독 · 만료 스윕 · 확정 FK · 멤버십 · 업체 잡 ID",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1533/주기-쿼리와-확정-기록-조회의-인덱스-정합-턴-워치독-만료-스윕-확정-fk-멤버십-업체-잡-id",
  "gitBranchName": "feature/app-1533-주기-쿼리와-확정-기록-조회의-인덱스",
  "createdAt": "2026-11-10T02:10:01.827Z",
  "updatedAt": "2026-11-10T03:13:29.905Z",
  "archivedAt": null,
  "completedAt": "2026-11-10T03:13:29.884Z",
  "startedAt": "2026-11-10T02:10:02.173Z",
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
      "startedAt": "2026-11-10T02:10:01.827Z",
      "endedAt": "2026-11-10T03:13:29.900Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-10T03:13:29.900Z",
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
    "relatedTo": [],
    "duplicateOf": null
  }
}
```
