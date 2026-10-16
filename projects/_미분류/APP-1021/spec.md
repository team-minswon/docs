# APP-1021 — Langfuse 크레딧 소진으로 span 내보내기가 403 으로 실패해 ERROR 알림이 울린다

갱신: 2026-10-16

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1021/langfuse-크레딧-소진으로-span-내보내기가-403-으로-실패해-error-알림이-울린다)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Done`, 우선순위 `Medium`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

```markdown
## 현상 (2026-10-09 Grafana 조사)

* 지난 24시간 `heymoa-ai` ERROR 1,092건이 전부 한 종류입니다: `opentelemetry.exporter.otlp.proto.http.trace_exporter` 의 `Failed to export span batch code: 403, reason: Forbidden`. `heymoa-server` ERROR 는 0건입니다.
* 10-08 18:50\~23:00 KST 에 몰렸고(시간당 74·350·440·228건) 그 뒤로는 0건입니다. LLM 호출이 있을 때만 납니다.
* 같은 시간대에 Grafana Tempo 에는 `heymoa-ai` span 이 정상으로 들어왔습니다(4분 단위 66\~294건). 그래서 이 403 은 Grafana OTLP 게이트웨이가 아니라 **Langfuse 내보내기**로 보입니다. 두 내보내기가 같은 로거(`opentelemetry.exporter.otlp.proto.http.trace_exporter`)를 써서 로그만으로는 구분이 안 됩니다. Langfuse 크레딧 소진은 담당자가 확인(콘솔에서만 보임).
* 알림 규칙 `heymoa error logs` 는 ERROR 를 메시지로 묶어 울립니다.

## Langfuse 가 주던 것 / 끄면 잃는 것

* LLM 실행 trace(노드별 소요·토큰·상태 전이). 토큰 사용량은 Grafana 메트릭이 이미 갖고 있습니다: `heymoa_meeting_analysis_call_tokens_total`, `heymoa_live_context_model_token_total`, `heymoa_embedding_token_total`, 채팅 턴별 토큰은 로그 한 줄(`heymoa.infrastructure.observability.metrics`).
* 프롬프트 저장소: 키가 있으면 Langfuse 에서 프롬프트를 당기고(`LangfusePrompts`), 없으면 코드의 `prompts.yml`(`StaticPrompts`)만 씁니다. 지난 7일 Loki 에 「Langfuse production이 코드와 갈렸습니다」 경고는 0건이라 코드와 production 이 같다고 봅니다(점검이 돌고 있었다면).
* 잃는 것: Langfuse 화면의 호출 단위 trace, 비용(달러), Langfuse UI 에서 프롬프트를 고쳐 바로 반영하던 방식.

## 하는 일

* `LANGFUSE_ENABLED`(기본 true) 스위치를 더하고, `tracing_enabled` 가 키와 이 스위치를 함께 봅니다. 운영 task definition 에서만 `false` 로 둡니다.
* 운영 시크릿(`heymoa/ai/prod`, 앱이 `APP_SECRET_ID` 로 직접 읽음)은 고치지 않습니다. 키는 그대로 두어 스위치만 뒤집으면 다시 켜집니다.
* 끄면 Langfuse 클라이언트·콜백이 안 만들어지고 프롬프트는 `StaticPrompts`(코드)를 씁니다. Grafana OTLP(트레이스·메트릭·로그)는 그대로입니다.
* 옛 결정(`docs/decisions/2026-07-22-observability-tool.md`)의 「켜는 스위치를 따로 두지 않는다」와 어긋나는 부분을 같은 문서에서 정정합니다(끄는 스위치는 키가 있어도 끄기 위한 것).

## 하지 않는 것

* Langfuse 계정·크레딧·시크릿 변경. 끄는 것을 되돌리는 방법은 스위치 값뿐입니다.
* 채팅 토큰 로그를 메트릭으로 승격(별도 이슈).

## 완료 기준

* `LANGFUSE_ENABLED=false` 에서 Langfuse 클라이언트가 안 만들어지고 프롬프트가 코드 값이다(단위 테스트).
* 배포 뒤 24시간 안에 `heymoa-ai` 의 `trace_exporter` 403 ERROR 가 0건이다.
```

## 댓글 원문

### 댓글 5fcc0961-89bc-446d-8df1-4de73f26ff64

```json
{
  "id": "5fcc0961-89bc-446d-8df1-4de73f26ff64",
  "attachments": [],
  "createdAt": "2026-10-09T04:26:01.585Z",
  "updatedAt": "2026-10-09T04:26:01.543Z",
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
PR: team-minswon/heymoa-ai#258 (병합)

**된 것**
- `LANGFUSE_ENABLED`(기본 true)를 더했고 운영 task definition은 false로 둡니다. 끄면 span 내보내기, 종료 시 flush, 배포 단계의 프롬프트 등록(`register_prompts`, 키가 있어도 아무것도 안 하고 0으로 끝남)이 모두 Langfuse를 부르지 않습니다. 프롬프트는 코드의 `prompts.yml` 값을 씁니다(Langfuse 값과 같음을 확인).
- 토큰 사용량은 Prometheus 지표(`heymoa_meeting_analysis_call_tokens_total` 등)로 계속 볼 수 있습니다. 채팅 턴별 토큰만 로그 한 줄에 있습니다.

**안 된 것**
- 운영 ai에 이번 반영이 실제로 돌고 있는지, `trace_exporter` 403 ERROR가 0으로 유지되는지는 LLM 호출이 일어난 뒤 다시 봐야 합니다(이번 검증 시점에는 확인하지 못했습니다).

**설계와 달라진 것**
- 없습니다.
```

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1021",
  "uuid": "9479f371-0ae1-4aa7-9771-db2d17da89a7",
  "title": "Langfuse 크레딧 소진으로 span 내보내기가 403 으로 실패해 ERROR 알림이 울린다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1021/langfuse-크레딧-소진으로-span-내보내기가-403-으로-실패해-error-알림이-울린다",
  "gitBranchName": "feature/app-1021-langfuse-크레딧-소진으로-span-내보내기가-403-으로-실패해",
  "createdAt": "2026-10-09T02:14:27.372Z",
  "updatedAt": "2026-10-09T05:49:30.293Z",
  "archivedAt": null,
  "completedAt": "2026-10-09T02:41:00.501Z",
  "startedAt": "2026-10-09T02:14:27.441Z",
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
      "id": "a1749f9d-00c2-4b1e-b839-2e4d852d6c8e",
      "title": "[APP-1021] Langfuse 끄기 스위치 추가와 운영 비활성화",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-ai/pull/258"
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
      "startedAt": "2026-10-09T02:14:27.372Z",
      "endedAt": "2026-10-09T02:41:00.521Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-09T02:41:00.521Z",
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
    "relatedTo": [],
    "duplicateOf": null
  }
}
```
