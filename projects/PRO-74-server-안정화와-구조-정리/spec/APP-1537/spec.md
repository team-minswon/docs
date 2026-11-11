# APP-1537 — 실시간 전사 스레드의 로그에 noteId 가 없어 녹음 사고를 노트 단위로 못 따라갑니다

갱신: 2026-11-11

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1537/실시간-전사-스레드의-로그에-noteid-가-없어-녹음-사고를-노트-단위로-못-따라갑니다)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

rule `logging` 은 가상 스레드를 스레드 안에서 `withLogContext` 로 감싸라고 하는데, `realtime` 에서 감싸는 곳은 한 곳뿐입니다. Soniox 갈래·오디오 적재·핸드오버 스레드가 MDC 없이 돌아, 「전사 갈래가 예기치 않게 멈췄습니다」 같은 녹음 사고의 핵심 줄이 `| noteId="…"` 타임라인에서 빠집니다.

## 하는 것

- [ ] 한 세션(노트)을 위해 도는 실시간 가상 스레드 본문을 `withLogContext(noteId[, userId])` 로 감싼다
- [ ] 로그 메시지·키·로거 이름은 바꾸지 않는다(대시보드 의존)

## 안 하는 것

* 전사 런타임의 동작 변경

## 완료 기준

- [ ] 갈래 스레드에서 남긴 줄의 MDC 에 `noteId` 가 실리는 것을 보는 테스트
- [ ] `./gradlew :realtime:build` 와 전체 빌드 통과

---

* 선행: 없음
* 후속: 없음
* 근거: docs `projects/PRO-74-server-안정화와-구조-정리/diagnosis.md` 4-2
```

### Linear 댓글 원문

조회된 댓글 없음.

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1537",
  "uuid": "af853854-d69b-4324-beef-bc75afbd2036",
  "title": "실시간 전사 스레드의 로그에 noteId 가 없어 녹음 사고를 노트 단위로 못 따라갑니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1537/실시간-전사-스레드의-로그에-noteid-가-없어-녹음-사고를-노트-단위로-못-따라갑니다",
  "gitBranchName": "feature/app-1537-실시간-전사-스레드의-로그에-noteid-가",
  "createdAt": "2026-11-10T02:10:33.191Z",
  "updatedAt": "2026-11-10T03:13:33.607Z",
  "archivedAt": null,
  "completedAt": "2026-11-10T03:13:33.565Z",
  "startedAt": "2026-11-10T02:10:33.248Z",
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
      "startedAt": "2026-11-10T02:10:33.191Z",
      "endedAt": "2026-11-10T03:13:33.596Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-10T03:13:33.596Z",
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
