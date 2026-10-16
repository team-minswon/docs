# APP-1083 — Langfuse 제거와 Grafana 프롬프트 버전 관측

갱신: 2026-10-16

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1083/langfuse-제거와-grafana-프롬프트-버전-관측)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Done`, 우선순위 `Medium`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

````markdown
## 배경

운영 Langfuse는 사용량 한도 때문에 꺼져 있지만, 코드에는 Langfuse 콜백, `LangfusePrompts`, drift 대조, 점수 보고, 세션 묶음이 그대로 남아 있습니다. `benchmarks/`와 `tests/evaluation/`도 Langfuse production 프롬프트를 읽습니다. 그래서 지금은 "이 호출을 어느 프롬프트 버전이 만들었나"를 어디서도 볼 수 없습니다.

이 이슈가 끝나면 Langfuse 의존이 사라지고, Grafana에서 프롬프트 버전별 호출과 토큰을 봅니다.

```mermaid
flowchart LR
    CALL["모델 호출"] -->|"이름 · 버전 해시 라벨"| METRIC["호출 수 · 토큰 메트릭"]
    CALL -->|"속성만, 본문 없음"| SPAN["Tempo span"]
    METRIC --> PANEL["운영 개요 ai 행 패널"]
    LF["Langfuse 콜백 · 대조 · 점수"] -.->|"제거"| X["없음"]
```

## 하는 것

- [ ] Langfuse 콜백, `LangfusePrompts`·`ProductionPrompts`, drift 대조, 점수 보고, `langfuse_session_id`, 설정 키, 패키지를 지웁니다
- [ ] 모델 호출 수와 토큰 메트릭에 프롬프트 이름·버전 해시 라벨을 답니다. 지연 히스토그램에는 달지 않습니다
- [ ] 모델 호출 span에 모델, 토큰, 프롬프트 이름·버전 해시를 속성으로 답니다. 본문은 싣지 않습니다
- [ ] `benchmarks/`와 `tests/evaluation/`이 yml이나 지정한 버전에서 프롬프트를 읽게 바꿉니다
- [ ] 운영 개요 대시보드 ai 행에 버전별 호출·토큰 패널과 yml 대체 패널을 더하고, 활성 시계열 경고를 겁니다

## 안 하는 것

* 프롬프트·응답 본문 전송: 전사가 바깥으로 나가고 수신 한도에도 걸려서 PRD에서 뺐습니다
* 새 대시보드: 기존 ai 행에 패널만 더합니다
* ADR 정리: docs의 대체 ADR은 마감 단계에서 반영합니다

## 완료 기준

- [ ] `grep -rni langfuse src benchmarks tests pyproject.toml .github` 결과가 0건입니다(문서의 경위 설명은 제외)
- [ ] 운영 배포 뒤 Grafana에서 프롬프트 이름·버전 해시 라벨로 호출 수와 토큰을 조회할 수 있습니다
- [ ] 배포 전후 활성 시계열 증가분을 기록했고, 한도 경고가 울리지 않습니다
- [ ] 검사 넷과 `pair` 짝 검사를 통과합니다

## 착수 조건

* <issue id="a46a5067-b489-4be1-a0b9-1cdce6913cef" href="https://linear.app/minswon/issue/APP-1082/ai-db-프롬프트-버전과-배포-등록-경로">APP-1082</issue>가 운영에서 한 번 이상 안정적으로 배포돼야 합니다

---

* 선행: <issue id="a46a5067-b489-4be1-a0b9-1cdce6913cef" href="https://linear.app/minswon/issue/APP-1082/ai-db-프롬프트-버전과-배포-등록-경로">APP-1082</issue> · 후속: 없음
* 우선순위: 판단할 근거가 없어 3 Medium으로 두었습니다
* PRD: docs `projects/PRO-59-lab-벤치마크와-프롬프트-API/prd.md`
* 이슈 지도: docs `projects/PRO-59-lab-벤치마크와-프롬프트-API/docs/issue-map.md`

Source: PRO-59-I02 · docs `projects/PRO-59-lab-벤치마크와-프롬프트-API/docs/issues/PRO-59-I02-remove-langfuse-grafana-labels.md` @ `ed90e5f`
````

## 댓글 원문

### 댓글 949198e5-3ce3-47f9-91e4-922bb08d79cc

```json
{
  "id": "949198e5-3ce3-47f9-91e4-922bb08d79cc",
  "attachments": [],
  "createdAt": "2026-10-15T09:12:48.636Z",
  "updatedAt": "2026-10-15T09:12:48.612Z",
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
반영: `pro-59/lab-벤치마크와-프롬프트-API` squash `f8b8ecff` · docs `docs/pro-59/specs` `0368ca1`

**된 것**
- heymoa-ai·실험·벤치마크·평가·배포에서 Langfuse 의존을 모두 걷어냈습니다. spec의 grep(`src benchmarks tests scripts pyproject.toml .github deploy infra .env.example`) 결과가 0건입니다
- 모델 호출마다 `heymoa.model.call`(결과 ok·error·cancelled와 예외 이름), `heymoa.model.tokens`(입력·캐시 읽기·캐시 쓰기·출력·추론), `heymoa.model.cost`(게이트웨이 실비)를 프롬프트 이름·버전 라벨과 함께 남깁니다. 호출마다 `model_call` span도 하나씩 남습니다
- 실비는 게이트웨이 httpx transport에서 응답을 그대로 넘기면서 읽습니다. 받지 못한 호출은 비용을 올리지 않습니다
- lane별 토큰 카운터 둘은 이 메트릭으로 합쳤습니다
- 평가 경로는 Langfuse 키가 있어도 `prompts.yml`을 읽습니다
- 검증: 검사 넷(4571 passed), 짝 검사(84 passed), 실패 경로 테스트는 변이를 넣어 잡히는지 확인했습니다. Codex 리뷰 3회차에서 P1·P2 0건으로 수렴했습니다

**안 된 것**
- Grafana `heymoa-overview` ai 행의 패널 넷(버전별 호출·토큰, 캐시 적중률, 실비, yml 대체), 활성 시계열 80% 경고, "live context 토큰 (구간)" 패널의 새 메트릭(`heymoa_model_tokens_total{prompt=~"live/.*"}`) 이전이 남았습니다. 새 메트릭은 운영 배포 뒤에 생기므로 PRO-59를 배포할 때 적용합니다
- 하네스 문서의 Langfuse 언급은 별도 하네스 PR로 냅니다
- AWS Secrets Manager에 남은 Langfuse 키 값 삭제는 운영자가 손으로 할 일입니다(남아 있어도 해는 없습니다)
- 버전 라벨을 단 뒤 활성 시계열이 얼마나 늘었는지는 배포 뒤에 잽니다

**설계와 달라진 것**
- 기록기를 둘로 나눴습니다. LangChain 콜백(`llm/call_recorder.py`)과 LangChain을 모르는 관측 객체(`observability/model_calls.py`)입니다. 계측 계층은 그래프 프레임워크를 import하지 못하는 계약 때문입니다
- span 속성을 떠 있는 span에 다는 대신, 호출마다 `model_call` span을 직접 엽니다. 백그라운드 lane에는 떠 있는 span이 없기 때문입니다
- 취소된 호출에는 LangChain이 콜백을 부르지 않아서, 게이트웨이 모델 클래스(`GatewayChatOpenAI`)가 대신 알립니다
- 출시 문서의 1·2단계(DB 원천 전환, Langfuse 제거)는 PRO-59 배포 한 번에 함께 나가는 것으로 고쳤습니다
- 모두 spec과 rollout.md에 반영했습니다
```

### 댓글 f3e8123a-4368-4af8-9bcf-7c5887b31b0a

```json
{
  "id": "f3e8123a-4368-4af8-9bcf-7c5887b31b0a",
  "attachments": [],
  "createdAt": "2026-10-15T06:56:49.124Z",
  "updatedAt": "2026-10-15T06:56:48.635Z",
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
## ① 착수

plan을 `feat/app-1083/remove-langfuse` @ `68d5a430`(`docs/issues/APP-1083-remove-langfuse/plan.md`)에 올렸습니다. base는 `pro-59/lab-벤치마크와-프롬프트-API`입니다.

spec의 열린 질문 1(실비 수집 자리)은 답이 났습니다. LangChain의 Responses API 경로가 응답 metadata에 정해진 칸만 남겨 `usage.cost`를 버리므로, 게이트웨이 httpx transport에서 응답 id와 함께 읽습니다.

작업 순서입니다.
1. 호출 기록기와 프롬프트 metadata
2. 실비 수집
3. lane 토큰 카운터 정리
4. 서비스에서 Langfuse 걷기
5. 스크립트·평가·벤치마크·CD
6. 문서
7. 짝 검사

Grafana 패널은 새 메트릭이 운영에 생기는 PRO-59 배포 때 적용합니다.
```

### 댓글 932bfb44-a18c-4bf5-8751-c4833b7c449e

```json
{
  "id": "932bfb44-a18c-4bf5-8751-c4833b7c449e",
  "attachments": [],
  "createdAt": "2026-10-15T06:48:19.389Z",
  "updatedAt": "2026-10-15T06:48:19.358Z",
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
## ② 설계 확정

Langfuse에 기대는 부분을 서비스·실험·벤치마크·평가·배포에서 모두 지우고, 그 자리에 모델 호출 기록기 하나를 둡니다.

| 정한 것 | 내용 |
|---|---|
| 지우는 것 | 콜백, `LangfusePrompts`·`ProductionPrompts`, drift 대조, `register_prompts`, 점수 보고, `langfuse_session_id`, 데이터셋·평가 스크립트 셋, 평가 경로의 Langfuse 분기, 설정·비밀 매핑·태스크 정의의 `LANGFUSE_*`, 패키지 |
| 새 계측 | `heymoa.model.call`·`heymoa.model.tokens`(input·cache_read·cache_write·output·reasoning)·`heymoa.model.cost`. 라벨은 프롬프트 이름·버전(짧은 해시)·모델입니다. 지연 히스토그램에는 달지 않습니다 |
| 비용 | 게이트웨이 응답의 `usage.cost`(실비)를 씁니다. 가격표는 두지 않습니다. 어디서 받아낼지는 plan에서 확인합니다 |
| lane별 토큰 카운터 | 새 메트릭으로 합치고 지웁니다. 운영 개요의 "live context 토큰" 패널도 옮깁니다 |
| Grafana | 운영 개요 ai 행에 패널 넷(버전별 호출·토큰, 캐시 적중률, 실비, yml 대체)을 더하고, 활성 시계열 80% 경고를 겁니다 |

**일부러 안 하는 것**: 하네스 문서 언급(별도 하네스 PR), AWS Secrets Manager의 Langfuse 키 값 삭제(운영자 손 작업), 노드별 LLM trace 대체(이미 꺼져 있던 기능), 옛 trace·데이터셋 이관.

- spec: docs `docs/app-1083/remove-langfuse` @ `c2aae1a` · `projects/PRO-59-lab-벤치마크와-프롬프트-API/spec/APP-1083/spec.md`
```

### 댓글 e21a9882-b0d3-401d-9643-ab0e008a36eb

```json
{
  "id": "e21a9882-b0d3-401d-9643-ab0e008a36eb",
  "attachments": [],
  "createdAt": "2026-10-15T06:43:02.455Z",
  "updatedAt": "2026-10-15T06:43:02.427Z",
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
착수 조건("APP-1082가 운영에서 한 번 이상 안정")을 풀고 Todo로 옮깁니다(사용자 결정).

조건을 둔 이유는 DB 원천이 실패하면 Langfuse 경로로 돌아가려는 것이었습니다. 그런데 운영 Langfuse는 이미 꺼져 있고, `DbPrompts`는 DB를 못 읽으면 yml로 돕니다. 그래서 Langfuse 코드를 먼저 지워도 잃는 되돌림 경로가 없습니다. rollout.md의 1·2단계 분리는 마감할 때 고칩니다.

범위(사용자 요청): 서비스 코드뿐 아니라 실험·벤치마크·CI·CD에서 Langfuse에 의존하는 부분을 전부 지웁니다.
```

### 댓글 5921224a-54f5-427b-ada0-d27353bb5d89

```json
{
  "id": "5921224a-54f5-427b-ada0-d27353bb5d89",
  "attachments": [],
  "createdAt": "2026-10-15T06:36:17.298Z",
  "updatedAt": "2026-10-15T06:36:17.267Z",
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
APP-1082에서 넘어온 주의 사항입니다.

APP-1082가 배포의 `Register prompts`(Langfuse 등록)를 지우고 ai DB 활성화로 바꿨습니다. 그런데 `tests/evaluation/chatbot/deployed.py`의 `build_prompts`는 tracing이 켜져 있으면 아직 `LangfusePrompts`(production 라벨)를 읽습니다. PRO-59가 배포된 뒤 yml을 고치면, 키가 있는 환경의 채팅 평가가 마지막으로 등록된 옛 본문으로 조용히 돕니다.

이 이슈에서 Langfuse를 지울 때 평가 경로도 `prompts.yml`이나 DB 버전을 읽도록 같이 정리해 주세요. 그전까지는 Langfuse 키를 비우고 평가합니다.
```

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1083",
  "uuid": "bba3b21a-12a6-4c86-bf2a-0da5286b5638",
  "title": "Langfuse 제거와 Grafana 프롬프트 버전 관측",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1083/langfuse-제거와-grafana-프롬프트-버전-관측",
  "gitBranchName": "feature/app-1083-langfuse-제거와-grafana-프롬프트-버전-관측",
  "createdAt": "2026-10-13T05:10:54.833Z",
  "updatedAt": "2026-10-15T09:12:47.785Z",
  "archivedAt": null,
  "completedAt": "2026-10-15T09:12:47.752Z",
  "startedAt": "2026-10-15T06:55:48.631Z",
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
  "attachments": [],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "1a84957b-42f3-41b0-a825-cb56849ce7b3",
        "name": "Backlog",
        "type": "backlog"
      },
      "startedAt": "2026-10-13T05:10:54.833Z",
      "endedAt": "2026-10-15T06:43:01.306Z"
    },
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-15T06:43:01.306Z",
      "endedAt": "2026-10-15T06:55:48.651Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-15T06:55:48.651Z",
      "endedAt": "2026-10-15T09:12:47.780Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-15T09:12:47.780Z",
      "endedAt": null
    }
  ],
  "createdBy": "이민형",
  "createdById": "3977c146-6f60-4340-89c5-9d1331c41711",
  "assignee": "이민형",
  "assigneeId": "3977c146-6f60-4340-89c5-9d1331c41711",
  "project": "[PRO-59] lab 벤치마크와 프롬프트 API",
  "projectId": "15763a54-6e06-42b0-92e8-c7d7d5bf77f7",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "f09e9835-8f5f-4b1f-8fce-05bfd7f1139c",
  "relations": {
    "blocks": [],
    "blockedBy": [
      {
        "id": "APP-1082",
        "title": "ai DB 프롬프트 버전과 배포 등록 경로"
      }
    ],
    "relatedTo": [],
    "duplicateOf": null
  }
}
```
