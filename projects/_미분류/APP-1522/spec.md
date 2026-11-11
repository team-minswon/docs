# APP-1522 — 문의 접수 알림에 본문이 없어 Slack에서 내용을 확인할 수 없습니다

갱신: 2026-11-11

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1522/문의-접수-알림에-본문이-없어-slack에서-내용을-확인할-수-없습니다)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
## 문제

Grafana→Slack 문의 접수 알림은 feedbackId·userId·kind·messageLength만 전달합니다. 운영자는 문의 내용을 바로 읽을 수 없고 현재 운영자 본문 조회 API도 없습니다.

## 범위

사용자 요청(2026-11-09)에 따라 기존 문의 접수 로그→Grafana→Slack 경로에 문의 본문을 포함합니다. 다른 사용자 글이나 회의 내용의 일반 로그 정책은 확장하지 않습니다. 여러 줄 본문과 알림 해석을 확인하고 기존 접수·검증·속도 제한을 유지합니다. 약관·처리방침 변경은 범위 밖입니다.

## 완료 기준

* Slack 문의 접수 알림에서 제출한 문의 본문을 읽을 수 있습니다.
* 여러 줄과 Slack 특수문자·멘션이 로그/알림을 깨뜨리지 않습니다.
* 서버 검증·로컬 테스트·배포 상태와 Grafana 규칙을 확인합니다.

## 운영 검증 완료

CI42580501899와 Deploy42581165082 성공, ECS heymoa-server:164 rollout COMPLETED·2 running·0 pending. 검증용 문의 0S61RVRWYJMZ0을 팀 프로필로 접수하고 저장 원문을 내 문의에서 확인했습니다. Grafana Loki와 실제 firing annotation에 본문이 포함되었으며, Slack #alert의 메시지·본문·특수문자까지 read_thread로 확인했습니다.
Slack 도착 근거: [https://minswon.slack.com/archives/C0BMMM75LD6/p1794210742960509](<https://minswon.slack.com/archives/C0BMMM75LD6/p1794210742960509>) . 로그·알림의 개행은 가짜 로그 방지를 위해 문자 \\n 형태로 표시합니다. 저장 원문은 그대로 유지됩니다. 서버4310개 테스트 통과, Claude 및 Codex 검토 완료.
```

### Linear 댓글 원문

#### 댓글 ea133479-af76-450f-ab8e-15d2a841ca05

```json
{
  "id": "ea133479-af76-450f-ab8e-15d2a841ca05",
  "attachments": [],
  "createdAt": "2026-11-09T07:40:38.137Z",
  "updatedAt": "2026-11-09T07:40:38.116Z",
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
구현 f86e9d096 및 정본 docs 5c3baa9a push 완료. 저장 원문은 유지하고 접수 로그의 마지막 message 필드만 개행·제어문자·Slack 특수문자를 변환해 추가했습니다. 이름·이메일 필드 추가 없음. 실제 Grafana 규칙 bg1kfbruy6sjkc는 전체 로그 줄을 msg로 전달해 규칙 변경 불필요 확인. 전체 spotlessCheck build: 4310 tests / failures0 / errors0 / skipped0, 서비스 회귀3개 포함. Claude 적대 리뷰 차단 결함 없음. CI 42580501899 진행 후 배포 및 실제 Slack 표시 확인 예정이며 아직 Done 아님.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1522",
  "uuid": "c1c8bbfd-35d2-4444-8702-f68f23502c31",
  "title": "문의 접수 알림에 본문이 없어 Slack에서 내용을 확인할 수 없습니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1522/문의-접수-알림에-본문이-없어-slack에서-내용을-확인할-수-없습니다",
  "gitBranchName": "feature/app-1522-문의-접수-알림에-본문이-없어",
  "createdAt": "2026-11-09T07:27:20.176Z",
  "updatedAt": "2026-11-09T07:54:46.634Z",
  "archivedAt": null,
  "completedAt": "2026-11-09T07:54:46.624Z",
  "startedAt": "2026-11-09T07:27:20.212Z",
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
    "Bug"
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
      "startedAt": "2026-11-09T07:27:20.176Z",
      "endedAt": "2026-11-09T07:54:46.634Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-09T07:54:46.634Z",
      "endedAt": null
    }
  ],
  "createdBy": "minswon",
  "createdById": "2180196e-15f1-4fb9-bad3-a6c546370cbe",
  "assignee": "minswon",
  "assigneeId": "2180196e-15f1-4fb9-bad3-a6c546370cbe",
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
