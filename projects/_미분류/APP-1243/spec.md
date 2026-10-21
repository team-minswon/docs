# APP-1243 — 신규 가입 알림이 5분 집계라 「새 가입자 0명」 해결 알림이 오고 누가 가입했는지 알 수 없습니다

갱신: 2026-10-22

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1243/신규-가입-알림이-5분-집계라-새-가입자-0명-해결-알림이-오고-누가-가입했는지-알-수-없습니다)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 현상

운영 Slack(#alert)에 「\[운영\] 새 가입자 0명」 해결 알림이 옵니다. 알림 규칙 `신규 가입자 발생`(uid `heymoa-new-signup`)이 `sum(increase(heymoa_user_signups_total[5m])) > 0` 시간 창 집계라서, 5분이 지나 값이 0으로 돌아오면 「0명」으로 해결 메시지가 뜹니다. 또 어떤 가입이었는지(사용자 id, 시각) 알림만으로는 알 수 없습니다. 신규 워크스페이스 회의 시작 알림(`eg1l9id78737kd`)은 서버 로그 한 줄을 그대로 알리는 방식이라 이런 문제가 없습니다.

## 하는 것

* 신규 가입이 커밋된 직후(`afterCommit`, 동시 첫 로그인 경합에서 롤백된 쪽은 제외) 서버가 로그 한 줄을 남깁니다: `신규 가입 완료: userId={}, provider={}`. 이메일·이름·사진은 싣지 않습니다(rule `logging`).
* Grafana 알림 규칙을 로그 기반으로 바꿉니다: `|= "신규 가입 완료"` 줄 하나가 곧 알림 하나, 요약 「\[운영\] 새 가입자가 생겼습니다」, 설명에 그 로그 줄. 규칙 구성은 `heymoa 신규 워크스페이스 회의 시작` 과 같게(group_by msg, 해결 메시지가 의미 있게).
* 새 규칙이 동작하는 것을 확인한 뒤 옛 시간 창 규칙 `heymoa-new-signup` 을 삭제합니다. `heymoa_user_signups_total` 지표와 운영 개요 대시보드는 그대로 둡니다.
* rule `logging` 의 「운영 대시보드·알림이 의존하는 로그」 표에 이 줄을 더합니다.

## 안 하는 것

* 가입자 이름·이메일을 알림에 싣기(요청 없음), 제외 계정 목록, 지표 제거

## 완료 기준

* `./gradlew spotlessCheck build` 통과, 운영 배포 뒤 ERROR 0건
* 새 규칙이 운영 로그에서 평가에 성공하고(데이터 없음 OK), 옛 규칙이 삭제되어 「0명」 해결 알림이 더 오지 않음
```

### Linear 댓글 원문

#### 댓글 2192aea1-8cc7-4874-8d8d-8f1e07ed4805

```json
{
  "id": "2192aea1-8cc7-4874-8d8d-8f1e07ed4805",
  "attachments": [],
  "createdAt": "2026-10-18T15:14:34.726Z",
  "updatedAt": "2026-10-18T15:14:34.661Z",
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
## 완료 (⑤)

**된 것**
- server PR #487 (squash `3e55afd340da96989a8a77f86706fb78b7303bce`): 신규 가입이 커밋되면(`afterCommit`) `신규 가입 완료: userId={}, userName={}, provider={}` 한 줄. `harness/rules/logging.md` 「운영 대시보드·알림이 의존하는 로그」 표에 추가. 단위 시험 2건(신규 가입 때 로그 / 재로그인엔 없음). `./gradlew spotlessCheck build` 통과.
- 운영 배포: `deploy.yml` 로 sha `3e55afd3…` → ECS `heymoa-server` task definition 리비전 114, 롤아웃 완료. 배포 후 20분 ERROR 0건(Loki).
- Grafana 새 규칙 `heymoa 신규 가입` uid `fg1lz1s11s5j4d` (폴더 `cftdq5wol40e8e`, 그룹 `heymoa-log-alerts`): 구성은 `eg1l9id78737kd` 와 동일, 쿼리만 `|= "신규 가입 완료"`. 평가 health ok, Normal (NoData). 쿼리가 Loki 에서 에러 없이 빈 결과로 파싱되는 것 확인.
- 옛 규칙 `heymoa-new-signup` 삭제(백업: scratchpad `heymoa-new-signup.rule.json`). 지표 `heymoa_user_signups_total` 과 운영 개요 대시보드는 그대로.

**설계와 달라진 것**
- 사용자 요청으로 로그에 `userName`(구글 계정 이름) 포함 — 「신규 워크스페이스 회의 시작」과 같은 의도된 예외로 규칙 문서에 명시. 이메일·사진은 싣지 않음. 이슈 본문의 「이름 제외」는 이 요청으로 대체.

**못 한 것**
- 운영 시험 금지에 따라 실제 가입 시 로그 수집·Slack 알림 수신은 확인하지 못했습니다(다음 실가입 때 확인 필요).
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1243",
  "uuid": "18030632-7457-4361-8fba-295e379a71b7",
  "title": "신규 가입 알림이 5분 집계라 「새 가입자 0명」 해결 알림이 오고 누가 가입했는지 알 수 없습니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1243/신규-가입-알림이-5분-집계라-새-가입자-0명-해결-알림이-오고-누가-가입했는지-알-수-없습니다",
  "gitBranchName": "feature/app-1243-신규-가입-알림이-5분-집계라-「새-가입자-0명」-해결",
  "createdAt": "2026-10-18T14:54:29.216Z",
  "updatedAt": "2026-10-18T15:14:34.661Z",
  "archivedAt": null,
  "completedAt": "2026-10-18T15:01:04.886Z",
  "startedAt": "2026-10-18T14:54:29.435Z",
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
      "id": "f6107456-af83-40d7-98d5-6cee3ac579a2",
      "title": "[APP-1243] 신규 가입 로그를 남겨 가입 알림을 로그 기반으로 바꿈",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/487"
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
      "startedAt": "2026-10-18T14:54:29.216Z",
      "endedAt": "2026-10-18T15:01:04.920Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-18T15:01:04.920Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "41437c18-1da5-4b1c-8206-958bf0fc96c5",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [],
    "duplicateOf": null
  }
}
```
