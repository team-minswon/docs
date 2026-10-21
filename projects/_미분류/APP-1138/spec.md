# APP-1138 — ai 지표 시계열이 배포마다 새로 생기고 안 쓰는 지표가 많아 Grafana 무료 한도를 넘깁니다

갱신: 2026-10-22

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1138/ai-지표-시계열이-배포마다-새로-생기고-안-쓰는-지표가-많아-grafana-무료-한도를-넘깁니다)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 배경

이번 달 Grafana Cloud 지표 과금 시계열이 10,173개로 무료 한도 10,000개를 넘었습니다. 지금 활성 시계열은 4천대인데 과금이 높은 것은, 프로세스가 뜰 때마다 `service.instance.id` 가 새 UUID 가 되어 배포·재시작마다 모든 지표가 새 시계열로 다시 생기기 때문입니다(최근 이틀 ai 인스턴스 6개, server 10개). ai 는 이틀 동안 약 1,700개 시계열을 냈고, 운영 대시보드가 쓰는 ai 지표는 그중 일부입니다. 이 작업이 끝나면 ai 쪽 시계열이 배포 횟수와 무관하게 일정해지고, 대시보드가 쓰는 지표는 그대로 남습니다.

## 하는 것

- [ ] OTel 리소스의 인스턴스 id 를 프로세스 역할 기준으로 고정합니다(API·워커 구분). 배포해도 같은 시계열을 이어 씁니다
- [ ] 라벨이 많은 지표의 라벨을 줄입니다 — `heymoa_db_hold/wait_seconds`(이틀 313개씩), 모델 호출 지표의 지시문 버전 라벨(`heymoa_model_tokens/call/cost`), `heymoa_live_context_stage_duration` 의 단계 라벨
- [ ] 아무 데서도 읽지 않는 지표를 끕니다 — 자동 계측 `http_client_*`·`http_server_*`, 끝난 기능의 지표(옛 관계 흐름 `heymoa_live_context_relation_*` 등). 대시보드·알림이 쓰는지 확인한 뒤에만
- [ ] 줄인 라벨로 보던 값(지시문 버전별 호출·비용)은 로그 줄이나 span 속성으로 남아 있는지 확인합니다

## 안 하는 것

* heymoa-server 지표(Spring Security·tomcat·jvm·relay·HTTP 라벨) — server 레포의 일이라 따로 다룹니다
* 새 지표 추가(캐시·DB 질의 관측) — 한도를 정리한 뒤 필요한 것만 더합니다

## 완료 기준

- [ ] 운영 배포 뒤 이틀 동안 ai 인스턴스 라벨 값이 역할 수만큼만 보입니다(`count by (instance) (target_info{job="heymoa/heymoa-ai"})`)
- [ ] ai 시계열이 배포 전보다 줄고, 운영 대시보드 「heymoa · 운영 개요」의 ai 패널이 모두 값을 그립니다
- [ ] 검사 넷이 통과합니다

우선순위는 High 로 둡니다 — 무료 한도를 넘긴 상태라 과금이나 수집 거부로 이어질 수 있습니다.
```

### Linear 댓글 원문

#### 댓글 0420bde1-e7b4-42b4-b719-e31b3ec6acfe

```json
{
  "id": "0420bde1-e7b4-42b4-b719-e31b3ec6acfe",
  "attachments": [],
  "createdAt": "2026-10-16T10:22:29.234Z",
  "updatedAt": "2026-10-16T10:22:29.197Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "3977c146-6f60-4340-89c5-9d1331c41711",
    "name": "이민형"
  },
  "onBehalfOf": null
}
```

```markdown
dev 에 병합했습니다(7f55dfdd, PR #273). 하려던 것과 달라진 점을 남깁니다.

- **인스턴스 id 고정은 되돌렸습니다.** api 서비스가 태스크 2~6개로 자동 확장되므로, 역할 이름 하나로 고정하면 태스크끼리 카운터가 섞입니다(교차 리뷰 P1). 그래서 완료 기준 첫 줄(instance 가 역할 수만큼)은 이 이슈로 맞출 수 없습니다. 배포마다 시계열이 새로 생기는 몫은 수집 쪽(Alloy·Adaptive Metrics 에서 instance 라벨 집계)에서 따로 다뤄야 합니다.
- **stage 라벨과 HTTP 자동 계측은 남겼습니다.** stage 라벨은 대시보드가 쓰고, HTTP 자동 계측을 끄면 트레이스도 같이 꺼질 수 있습니다. 옛 관계 지표는 지금 수집되지 않아 지울 것이 없었습니다.
- 한 것: db hold·wait 의 method, 모델 지표의 prompt_version, prompt.resolve 의 prompt 라벨을 지표에서 뺐습니다(값은 span·로그에 남습니다). 로그와 겹치는 분포 지표 19개를 지웠습니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1138",
  "uuid": "c72f6e58-3752-43ad-a398-47ca6cea7f24",
  "title": "ai 지표 시계열이 배포마다 새로 생기고 안 쓰는 지표가 많아 Grafana 무료 한도를 넘깁니다",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-1138/ai-지표-시계열이-배포마다-새로-생기고-안-쓰는-지표가-많아-grafana-무료-한도를-넘깁니다",
  "gitBranchName": "feature/app-1138-ai-지표-시계열이-배포마다-새로-생기고-안-쓰는-지표가",
  "createdAt": "2026-10-16T10:01:29.839Z",
  "updatedAt": "2026-10-16T10:22:15.863Z",
  "archivedAt": null,
  "completedAt": "2026-10-16T10:22:15.825Z",
  "startedAt": "2026-10-16T10:15:10.046Z",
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
    "Bug"
  ],
  "attachments": [
    {
      "id": "5c519e30-b676-4c06-a1a2-43ed8ee4d6c5",
      "title": "아티팩트 원본 (docs/issues/APP-1138-trim-metrics/artifact.html)",
      "subtitle": "",
      "url": "https://github.com/team-minswon/heymoa-ai/blob/dev/docs/issues/APP-1138-trim-metrics/artifact.html"
    },
    {
      "id": "bcc1c04b-a97b-402f-aad0-889eaea5d9ca",
      "title": "아티팩트: ai 지표 시계열 축소",
      "subtitle": "Try out Artifacts created by Claude users",
      "url": "https://claude.ai/artifact/4yJrXD7rretuD4DhhM89N4"
    },
    {
      "id": "05d2ffcc-473b-4839-8de5-bb8729a74b83",
      "title": "[APP-1138] ai 지표 시계열 축소",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-ai/pull/273"
    }
  ],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-16T10:01:29.839Z",
      "endedAt": "2026-10-16T10:15:10.060Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-16T10:15:10.060Z",
      "endedAt": "2026-10-16T10:15:11.552Z"
    },
    {
      "state": {
        "id": "4dc4e15f-2adc-49a2-afb2-d92a379515bb",
        "name": "In Review",
        "type": "started"
      },
      "startedAt": "2026-10-16T10:15:11.552Z",
      "endedAt": "2026-10-16T10:22:15.856Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-16T10:22:15.856Z",
      "endedAt": null
    }
  ],
  "createdBy": "이민형",
  "createdById": "3977c146-6f60-4340-89c5-9d1331c41711",
  "assignee": "이민형",
  "assigneeId": "3977c146-6f60-4340-89c5-9d1331c41711",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "f09e9835-8f5f-4b1f-8fce-05bfd7f1139c",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [],
    "duplicateOf": null
  }
}
```
