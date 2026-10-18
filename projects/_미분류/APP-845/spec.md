# APP-845 — [ai] 분석 동시 처리를 SQS 소비자 일꾼 수로 정하고 기능별 연결 몫 상한을 걷는다, 채팅 입장 상한 40→12

갱신: 2026-10-18

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-845/ai-분석-동시-처리를-sqs-소비자-일꾼-수로-정하고-기능별-연결-몫-상한을-걷는다-채팅-입장-상한-4012)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 배경

* 락이 연결을 쥐는 구조가 후(<issue id="6b311bc2-20e9-4fa6-b185-69a0a44a87d3" href="https://linear.app/minswon/issue/APP-766/모델-호출-중-db-연결-점유-해소-실행-임대-관계-이력-증분-조회">APP-766</issue>)에서 사라져, 분석·실시간의 「연결 몫 ÷ 2」 상한은 풀을 지킬 이유가 없어졌다. 그런데 값이 여전히 풀 산수(`analysis_share 8 ÷ 2 = 4 → 회의 2·프로젝트 2`)에서 나온다.
* 소비자(`AnalysisQueueConsumer`)는 받은 메시지마다 태스크를 띄워서, 상한을 그냥 지우면 큐에 쌓인 만큼 한꺼번에 돈다. 개수는 소비자가 직접 정해야 한다.
* 채팅 자리 40 은 CPU 를 못 지킨다(2026-10-02 AWS 정시 피크 시험: 후 코드 동시 24 부터 CPU 97%, 40 에서 실패 60건 / 운영 채팅 단계 시험: 태스크당 약 15 에서 CPU 평균 77%·표본 최대 100%). 12 로 정했다(근거 범위 10\~14, 12 와 14 의 차이는 미측정).
* 근거 문서: `통합/채팅-몰림-대응/08-정시피크-시험/README.md`, `통합/이야기/03-채팅-몰림-대응.html`

## 범위

1. **분석 소비자**: 회의 분석·프로젝트 분석 소비자를 `aioboto3` 기반으로 옮기고, 큐마다 고정 일꾼 2개로 동시 처리를 제한한다(일꾼 하나는 메시지 하나를 끝낸 뒤 다음을 받는다). 총 동시 수 = 태스크 수 × 2.
2. **기능별 연결 상한 제거**: `LimitedSingleFlight`·`AnalysisSlots`·`build_analysis_running`, 실시간 `_share_capped`, 정책의 `live/analysis/chat/background_share`, `_CONNECTIONS_PER_RUN`. 풀은 `pool_size`/`max_overflow`/체크포인트를 직접 설정(`max_connections_per_task` 합 검증은 RDS 예산 확인용으로 유지).
3. **채팅 입장 제어**: `chat_admission.max_running_turns` 40→12, 기본값 16→12. 넘으면 0.3초 기다린 뒤 202 전에 429 `CAPACITY`(기존 동작 유지).

## 비범위

체크포인트 풀, 채팅 Valkey 락, 분석 임대, 실시간 lane 자체의 `max_concurrency`, API·워커 서비스 분리, server 변경.

## 그대로 옮겨야 하는 동작 (회귀 방지, 테스트로 고정)

성공한 메시지만 삭제 / 실패는 가시성 만료 뒤 재수신 / 처리 중 30초마다 가시성 120초 연장 / 종료 시 드레인 90초 뒤 취소하고 즉시 되돌림 / 재수신 10회 이상 ERROR 경고 / 받기 실패 5분 이상 ERROR 알림 / 모르는 eventType 은 삭제.

## 검증

* 단위·통합(ministack SQS): 일꾼 2개, 가시성 연장, 종료 드레인, 입장 12 / 429.
* `uv run ruff check . && uv run mypy && uv run lint-imports --cache-dir .cache/import-linter && uv run pytest`
* AWS 시험 불필요.

## 위험

* 소비자 교체가 가장 크고 분석 요청 유실·중복 위험이 있다 → PR 을 나누고 위 동작 목록을 테스트로 고정.
* 풀 크기를 몫이 아니라 직접 설정으로 바꾸므로 기동 검증이 달라진다.
* 이 변경은 락이 연결을 쥐는 전 구조에는 의미가 없고 dev(락 분리 후) 위에서만 의미가 있다.

## PR 분리 (제안)

1. 채팅 12  2) 연결 몫 상한 제거  3) 소비자 aioboto3 + 일꾼 2.
```

### Linear 댓글 원문

#### 댓글 65dd846c-2405-4079-aa1b-bc1e2f19f853

```json
{
  "id": "65dd846c-2405-4079-aa1b-bc1e2f19f853",
  "attachments": [],
  "createdAt": "2026-10-02T16:33:39.821Z",
  "updatedAt": "2026-10-02T16:33:39.775Z",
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
병합·배포 완료입니다.

- PR: team-minswon/heymoa-ai#238 (squash `7e88aa35`), 피어 리뷰(Codex) 2회: P2 셋 → 둘 수정·하나 수용, 재리뷰 P1·P2 없음
- 검증: ruff·mypy·lint-imports·pytest 4252 통과, ministack 에서 실제 소비자 5건(동시 최대 2·전부 삭제·정상 종료)
- 배포: deploy 런 `37033630496` 성공(이미지 `7e88aa35`). 새 태스크 둘이 `pool_size=4 max_overflow=12` 로 기동했고 이후 ERROR 로그 없음
- 주의: 이번 배포에는 같은 시점에 dev 에 있던 APP-605(#237)가 함께 나갔습니다(운영 이미지 `61440679` 이후 dev 커밋은 이 둘뿐, 마이그레이션 없음)
- 알려진 변화: 분석 자리 부족 지표·로그는 없어졌고(큐 대기 `queued_ms` 가 남은 신호), 종료 때 유휴 long poll 이 끝나길 기다려 최대 약 20초 늦을 수 있음
```

#### 댓글 5bd6ede1-7853-452f-9ad9-503a8e1d8bd1

```json
{
  "id": "5bd6ede1-7853-452f-9ad9-503a8e1d8bd1",
  "attachments": [],
  "createdAt": "2026-10-02T15:56:12.991Z",
  "updatedAt": "2026-10-02T15:56:12.956Z",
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
착수합니다. 브랜치 `feature/app-845/chat-cap-pool-share-sqs-workers`, 단계 셋입니다.

1. 채팅 입장 `max_running_turns` 40→12 (커밋 완료)
2. 기능별 연결 몫 상한 제거 (`LimitedSingleFlight`·`AnalysisSlots`·네 몫 정책), 풀은 `pool_size` 4 + `max_overflow` 12
3. 분석 SQS 소비를 aioboto3 + 큐마다 고정 일꾼 2개로

계획: `docs/issues/APP-845-chat-cap-pool-share-sqs-workers/plan.md`
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-845",
  "uuid": "f4b4ed69-26fe-4219-9a90-8dfbdadaa676",
  "title": "[ai] 분석 동시 처리를 SQS 소비자 일꾼 수로 정하고 기능별 연결 몫 상한을 걷는다, 채팅 입장 상한 40→12",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-845/ai-분석-동시-처리를-sqs-소비자-일꾼-수로-정하고-기능별-연결-몫-상한을-걷는다-채팅-입장-상한-4012",
  "gitBranchName": "feature/app-845-ai-분석-동시-처리를-sqs-소비자-일꾼-수로-정하고",
  "createdAt": "2026-10-02T15:44:24.741Z",
  "updatedAt": "2026-10-03T06:08:44.077Z",
  "archivedAt": null,
  "completedAt": "2026-10-02T16:22:41.843Z",
  "startedAt": "2026-10-02T15:56:11.781Z",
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
      "id": "0d138c7c-525a-4c33-8945-71636a67a71d",
      "title": "[APP-845] 분석 큐 일꾼 고정·기능별 연결 몫 상한 제거·채팅 입장 12",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-ai/pull/238"
    }
  ],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "1a84957b-42f3-41b0-a825-cb56849ce7b3",
        "name": "Backlog",
        "type": "backlog"
      },
      "startedAt": "2026-10-02T15:44:24.741Z",
      "endedAt": "2026-10-02T15:45:31.768Z"
    },
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-02T15:45:31.768Z",
      "endedAt": "2026-10-02T15:56:11.797Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-02T15:56:11.797Z",
      "endedAt": "2026-10-02T16:22:22.598Z"
    },
    {
      "state": {
        "id": "4dc4e15f-2adc-49a2-afb2-d92a379515bb",
        "name": "In Review",
        "type": "started"
      },
      "startedAt": "2026-10-02T16:22:22.598Z",
      "endedAt": "2026-10-02T16:22:23.216Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-02T16:22:23.216Z",
      "endedAt": "2026-10-02T16:22:41.861Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-02T16:22:41.861Z",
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
    "relatedTo": [
      {
        "id": "APP-605",
        "title": "에이전트 채팅 lane 고도화 — 탐색 구조 · 한국어 검색 · 웹과 Guardrail"
      },
      {
        "id": "APP-766",
        "title": "모델 호출 중 DB 연결 점유 해소 — 실행 임대 · 관계 이력 증분 조회"
      }
    ],
    "duplicateOf": null
  }
}
```
