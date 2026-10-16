# APP-838 — ECS 오토스케일 도입 — server·ai 최소 2 · 최대 3, CPU 목표 추적과 상한 도달 알람

갱신: 2026-10-16

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-838/ecs-오토스케일-도입-serverai-최소-2-최대-3-cpu-목표-추적과-상한-도달-알람)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Done`, 우선순위 `Medium`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

```markdown
## 배경

운영 ECS 서비스 `heymoa-server`·`heymoa-ai` 는 태스크 두 대로 고정돼 있습니다. 2026-10-02 AWS 읽기 조회에서 Application Auto Scaling 의 ECS 대상·정책·예약 작업이 모두 0건이었습니다. 그래서 부하가 늘어도 사람이 `desiredCount` 를 올리기 전까지 태스크가 늘지 않고, 채팅은 자리(태스크당 40)가 차면 429 로 거절만 합니다. 이 이슈가 끝나면 두 서비스가 최소 2·최대 3 안에서 부하에 따라 늘고 줄며, 상한에 오래 머물면 알람으로 알 수 있습니다.

최대를 3 으로 두는 근거는 하류 한도입니다. 최대 3 에서 DB 연결 이론 최댓값은 server 10 × 3 + ai 20 × 3 = 90 이고 롤링 배포 겹침까지 약 180 입니다. RDS `db.t4g.small` 의 `max_connections` 는 약 200 안팎이라 연결 수는 들어가지만 최근 7일 `FreeableMemory` 최저가 약 0.41GB 로 메모리가 먼저 빠듯합니다. Soniox 동시 한도 200 은 녹음 태스크당 약 40 으로 계산하면 3 대에서 120 이라 여유가 있습니다.

## 하는 것

- [X] `heymoa-server`·`heymoa-ai` 서비스에 `ecs:service:DesiredCount` 스케일러블 대상을 등록한다 — 최소 2, 최대 3.
- [X] 두 서비스에 `ECSServiceAverageCPUUtilization` 목표 추적 정책을 단다 — 목표 50%, 늘리기 쿨다운 60초, 줄이기 쿨다운 900초. 줄이기를 느리게 하는 이유는 태스크가 내려갈 때마다 그 위의 녹음·SSE 가 다른 태스크로 옮겨 가기 때문이다(배포와 같은 드레인 경로를 탄다).
- [X] 두 서비스에 「실행 태스크 수가 3 에 15분 이상 머묾」 CloudWatch 알람을 만든다. 알림 대상은 열린 질문에서 정한다.
- [X] 적용한 대상·정책·알람의 확인 명령과 값을 `통합/이야기/00-왜-두-대로.html` 의 한계 절에 반영한다(값의 정본은 AWS 이고 문서에는 읽는 명령을 함께 적는다).

## 안 하는 것

* RDS 인스턴스 클래스 변경. 연결·메모리 여유를 위해 한 단계 위(`db.t4g.medium`)를 권하지만 Multi-AZ 페일오버가 한 번 일어나 녹음이 끊길 수 있어(2026-09-25 운영 158초 공백) 별도 결정으로 둔다.
* 사용자 지정 지표(녹음 세션 수, 채팅 자리 점유율, 429 거절 수) 기반 확장. 지금 이 값들은 Grafana 로만 나가고 CloudWatch 에 없어서 지표 내보내기 구현이 먼저 필요하다. 후속으로 둔다.
* 녹음 중인 태스크 보호(ECS task scale-in protection). 서버가 ECS 에이전트 엔드포인트를 호출하는 코드 변경이 필요하다.
* 예약(scheduled) 확장. 정각 회의 몰림 패턴은 먼저 CPU 목표 추적으로 관측한다.
* 태스크당 한계를 재는 부하 시험. 목표값 50% 는 시작값이며 시험 뒤 조정한다.

## 완료 기준

- [X] `aws application-autoscaling describe-scalable-targets --service-namespace ecs` 가 두 서비스를 최소 2·최대 3 으로 보여 준다.
- [X] `describe-scaling-policies` 가 두 서비스의 CPU 목표 추적 정책과 쿨다운(60초·900초)을 보여 준다.
- [ ] 롤링 배포 한 번을 해도 정책이 `desiredCount` 를 2 로 되돌리거나 배포를 막지 않는다(배포 전후 `describe-services` 비교).
- [ ] 목표값을 일시적으로 낮춰(예: 10%) 늘리기 한 번을 유도해 `describe-scaling-activities` 로 확인하고, 그 사이 녹음 재부착 실패·채팅 「끊겼습니다」가 0 임을 운영 시험으로 확인한 뒤 목표값을 50% 로 되돌린다.
- [X] 상한 알람이 `INSUFFICIENT_DATA` 가 아닌 상태로 만들어졌고 알림이 도달함을 한 번 확인한다.

## 위험과 열린 질문

* 알람 알림 대상: 결정됨(Slack) — CloudWatch 알람 → SNS `heymoa-alerts` → Grafana OnCall → Slack #alert, 도달 확인(2026-10-02).
* ai 의 확장 기준으로 CPU 가 맞는지: 동시 40 턴에서 CPU 81% 였지만 먼저 깨지는 것은 실시간 회의 지연이다. 목표 50% 로 충분한지는 이 이슈의 시험 뒤 판단한다.
* OpenRouter 동시 한도는 문서에서 찾지 못했다. ai 최대 3 의 상한을 올릴 때 먼저 확인해야 한다.
* 이미지 배포가 `desiredCount` 를 덮어쓰는지: 두 `deploy.yml` 이 `update-service` 에 `--desired-count` 를 넘기지 않아 덮어쓰지 않는다(코드 확인). 실제 배포 한 번 뒤 `describe-services` 로 확정한다.

---

* 선행: 없음 (RDS 클래스 변경은 별도 결정, 권고)
* 후속: 사용자 지정 지표 기반 확장 · task scale-in protection
* PRD: 없음 — 인프라 설정 변경이라 저장소 코드 변경은 없다
```

## 댓글 원문

### 댓글 9bb3b1aa-1572-430e-b9cf-d8d8377ca88b

```json
{
  "id": "9bb3b1aa-1572-430e-b9cf-d8d8377ca88b",
  "attachments": [],
  "createdAt": "2026-10-02T04:54:13.298Z",
  "updatedAt": "2026-10-02T04:54:13.282Z",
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
사용자 지시로 Done 처리했습니다(2026-10-02). 적용(스케일러블 대상·CPU 목표 추적·상한 알람)과 알람의 Slack 도달은 확인했습니다. 완료 기준 중 아래 둘은 검증하지 않은 채 닫았으므로 다음 배포·새벽 시험에서 확인합니다.

- 롤링 배포 한 번 뒤 `describe-services` 로 `desiredCount` 가 2 로 유지되는지(두 `deploy.yml` 이 `--desired-count` 를 안 넘기는 것은 코드로 확인)
- 목표값을 낮춘 확장 유도 시험과 줄이기 때 녹음·SSE 이동 확인
```

### 댓글 c5c8f2f0-976c-4aa5-abb3-0c3c17d3f055

```json
{
  "id": "c5c8f2f0-976c-4aa5-abb3-0c3c17d3f055",
  "attachments": [],
  "createdAt": "2026-10-02T04:50:29.265Z",
  "updatedAt": "2026-10-02T04:50:29.240Z",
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
## 알람 Slack 도달 확인 (2026-10-02 13:50 KST)

`heymoa-server-tasks-at-max` 를 `set-alarm-state` 로 ALARM 에 놓았더니 4~7초 안에 #alert 에 Grafana IRM 메시지(`APP-838: heymoa-server 실행 태스크가 상한 3 에 15분 이상 머묾 …`, 사유 「알람 도달 시험(실제 상한 도달 아님)」)가 떴습니다. CloudWatch → SNS `heymoa-alerts` → Grafana OnCall → Slack 경로가 끝까지 동작합니다. 완료 기준 중 「알림이 도달함」을 충족했습니다.

부수 관찰 하나: 알람을 만든 직후(13:49~13:50) 두 알람 모두 `INSUFFICIENT_DATA → OK` 로 바뀌면서 「해결」 메시지가 먼저 한 번씩 올라왔습니다(`--ok-actions` 를 달았기 때문). 앞서 불이 켜진 적이 없는 「해결」이라 처음만 소음입니다. 실제 상한 도달 뒤의 해결 알림은 유용해서 유지합니다.

남은 완료 기준: 롤링 배포 뒤 `desiredCount` 유지 확인, 목표값을 낮춘 확장 유도 시험.
```

### 댓글 c0f76899-2ac6-4b81-a4b4-868fb0fe6b53

```json
{
  "id": "c0f76899-2ac6-4b81-a4b4-868fb0fe6b53",
  "attachments": [],
  "createdAt": "2026-10-02T04:49:16.551Z",
  "updatedAt": "2026-10-02T04:49:16.527Z",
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
## 2026-10-02 AWS 적용

사용자 승인 뒤 운영에 적용했습니다. 알림 대상은 열린 질문에서 Slack 으로 정했고, 기존 경로(CloudWatch 알람 → SNS `heymoa-alerts` → Grafana OnCall → Slack #alert)를 그대로 씁니다.

- 스케일러블 대상: `heymoa-server`·`heymoa-ai` 최소 2·최대 3
- 정책: `heymoa-server-cpu-target-50`·`heymoa-ai-cpu-target-50` — `ECSServiceAverageCPUUtilization` 목표 50%, 늘리기 쿨다운 60초, 줄이기 쿨다운 900초
- 알람: `heymoa-server-tasks-at-max`·`heymoa-ai-tasks-at-max` — Container Insights `RunningTaskCount` 최솟값이 3 이상인 상태가 15분 연속이면 SNS `heymoa-alerts` 로 알림(해제도 알림), 데이터 없음은 정상 처리. 만든 직후 상태는 `INSUFFICIENT_DATA`

확인한 것: `describe-scalable-targets`·`describe-scaling-policies` 가 위 값을 보여 줍니다. 두 서비스의 `desiredCount` 는 2 그대로입니다. 열린 질문 하나가 풀렸습니다 — 배포 워크플로(server·ai `deploy.yml`)는 `update-service` 에 `--desired-count` 를 넘기지 않아서 배포가 `desiredCount` 를 덮어쓰지 않습니다.

## 남은 완료 기준

- 롤링 배포 한 번 뒤 `describe-services` 로 `desiredCount` 가 유지되는지 확인
- 목표값을 일시적으로 낮춰 늘리기 한 번을 유도하고 `describe-scaling-activities` 로 확인, 그 사이 녹음 재부착 실패·채팅 「끊겼습니다」 0 확인 뒤 50% 로 복원
- 상한 알람이 `INSUFFICIENT_DATA` 를 벗어나는지와 Slack 도달 확인

## 알려 둘 것

- 연결·메모리는 그대로입니다. 최대 3 에서 DB 연결 이론 최댓값 90, 배포 겹침 약 180 이고 `FreeableMemory` 최저가 약 0.41GB 라, 실제로 3 대까지 늘면 메모리가 먼저 빠듯할 수 있습니다. 기존 알람 `heymoa-rds-memory-low`·`heymoa-rds-connections-high` 가 같은 SNS 로 이어져 있습니다.
- 지표는 CloudWatch Container Insights 에도 있어서(`RunningTaskCount` 등), 사용자 지정 지표 확장은 후속에서 이 경로를 쓸 수 있는지부터 봅니다.
```

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-838",
  "uuid": "3b753601-93ff-49cb-81f1-316f39ef509c",
  "title": "ECS 오토스케일 도입 — server·ai 최소 2 · 최대 3, CPU 목표 추적과 상한 도달 알람",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-838/ecs-오토스케일-도입-serverai-최소-2-최대-3-cpu-목표-추적과-상한-도달-알람",
  "gitBranchName": "feature/app-838-ecs-오토스케일-도입-serverai-최소-2-최대-3-cpu-목표",
  "createdAt": "2026-10-02T04:46:43.307Z",
  "updatedAt": "2026-10-02T04:54:12.015Z",
  "archivedAt": null,
  "completedAt": "2026-10-02T04:54:11.989Z",
  "startedAt": "2026-10-02T04:49:17.969Z",
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [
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
      "startedAt": "2026-10-02T04:46:43.307Z",
      "endedAt": "2026-10-02T04:49:17.983Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-02T04:49:17.983Z",
      "endedAt": "2026-10-02T04:54:12.009Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-02T04:54:12.009Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "f7d3137b-2703-4c4e-bee9-dcf68d952b97",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [],
    "duplicateOf": null
  }
}
```
