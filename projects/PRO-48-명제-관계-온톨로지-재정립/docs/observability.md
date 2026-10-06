# 관측 계획

갱신: 2026-10-03.

> **현재 상태** — 기준 heymoa-ai `origin/dev` @ `7e88aa35` (2026-10-03). 채팅은 `origin/feat/app-605/agent-lane` @ `9d6570bf`.
>
> - **다르게 들어감.** 신호 경로(OpenTelemetry → Grafana Cloud, LLM 트레이스 → Langfuse)는 설계대로다. 다만 채팅 위임은 새 OTel 지표가 아니라 턴 로그 한 줄과 Langfuse 점수로 들어갔다.
> - **바뀐 이름.** 색인 지표 `heymoa.candidate_feed.*`는 코드에 없다. `heymoa.live_context.index.*`가 대신한다.
> - **아직 구현 안 됨.** 커뮤니티 계산 지표 전부, 관계 생애주기 대기 시간 지표, 위임 멈춤 사유 라벨.
> - **운영에서 고친 것.** 트레이스가 Grafana 수신 한도(429)에 걸려 버려지던 문제를 APP-812·APP-821에서 고쳤다.
>
> 관련: APP-605·APP-764(채팅 위임), APP-773(정밀 판정), APP-775(관계 흐름), APP-781(평가 관측), APP-603(안건 요약), APP-817(지식 탐색 조각), APP-812·APP-821(트레이스 양).

이미 있는 신호를 먼저 쓰고, 없는 것만 더한다. 아래 표에서 「(새, 제안)」이 붙은 이름은 아직 코드에 없다. 계측은 본문을 싣지 않는다. 개수·레인 이름·사유 코드·소요 시간만 남긴다.

## 신호 흐름

결론: 운영 신호는 Grafana에서 경보로 보고, LLM 입출력은 Langfuse에서만 본다. 실험 기록은 채택 판정에만 쓴다.

```mermaid
flowchart LR
    AI["heymoa-ai"] -->|"OTel 메트릭"| MIM["Grafana Cloud<br/>메트릭"] --> ALERT["대시보드 · 알림"]
    AI -->|"구조화 로그<br/>턴 로그 · run_key"| LOKI["Grafana Loki"] --> INVESTIGATE["원인 확인"]
    AI -->|"HTTP · 큐 스팬<br/>DB 스팬 끔"| TEMPO["Grafana Tempo"]
    AI -->|"LLM 입출력 스팬<br/>별도 TracerProvider"| LANGFUSE["Langfuse<br/>트레이스 · 턴 점수"]
    BENCH["benchmarks 실험"] --> RESULT["결과 폴더<br/>manifest · grades · report"] --> JUDGE["판정 · 채택"]
    RESULT -.->|"기준선"| ALERT
```

- **OTLP 내보내기.** 메트릭·로그·트레이스는 Grafana Cloud OTLP 게이트웨이로 간다. 압축은 gzip이다 (`deploy/ecs/task-definition.json`의 `OTEL_EXPORTER_OTLP_ENDPOINT`·`OTEL_EXPORTER_OTLP_COMPRESSION`).
- **Langfuse 분리 (APP-812).** Langfuse SDK에 전용 `TracerProvider`를 준다. 그래서 LLM 입출력이 실린 스팬은 Grafana로 나가지 않는다 (`src/heymoa/infrastructure/observability/tracing.py`).
- **폴링 스팬 제외 (APP-812).** 전사 커서 폴링 HTTP 스팬을 뺀다 (`OTEL_PYTHON_HTTPX_EXCLUDED_URLS=/internal/v1/notes/transcript-cursors`).
- **DB 스팬 끔 (APP-821).** `OTEL_PYTHON_DISABLED_INSTRUMENTATIONS=psycopg,sqlalchemy`. 10-01 16:40 부하 15분 동안 DB 스팬이 19,800건(63%)이었고 429가 약 40번 났다 (heymoa-ai `docs/issues/APP-821-trace-volume/artifact.html`). DB 지연은 이제 연결 풀 지표(`heymoa.db.pool.checked_out`)와 단계별 `stage.duration`으로 본다.

도구 궤적의 과잉·누락처럼 정답이 필요한 질문은 운영 지표로 만들지 않는다. 실험에서 본다.

## 알고 싶은 것

### 읽기 위임과 문답

채팅 위임은 「오케스트레이터 → 탐색 agent(explorer, 회의·승인 지식을 찾아 보고하는 하위 agent)」 구조로 들어갔다 (heymoa-ai `docs/decisions/2026-10-01-chat-delegates-to-explorers.md`). 계측은 턴마다 한 줄 남는 **턴 로그**(`실행 지표: …`)와 Langfuse 점수다 (`src/heymoa/infrastructure/observability/metrics/report.py`).

| 질문 | 메트릭·로그·트레이스 | 분모 | 경보 조건 |
|---|---|---|---|
| 도구를 쓴 턴이 얼마나 느려졌나 | 턴 로그의 단계 시간 `context_fetch_ms`·`assemble_ms`·`model_ms`·`tool_ms`·`repair_ms`, `first_token_ms`·`first_answer_ms`·`total_ms`. Langfuse 점수 `ttft_seconds`·`total_seconds` | 턴 | 첫 글자 지연(TTFT) p95 5초 초과. 턴 전체 시간은 관찰값이다 (위 결정 문서의 되돌리는 조건) |
| 위임이 왜 멈췄나 | 멈춘 사유 라벨(완료·반복·연속 실패·단계 상한)은 **아직 구현 안 됨**. 지금은 탐색 agent의 `max_steps`·`max_failures`·`max_reports`·`max_hop_depth` 안전장치만 있다 (`src/heymoa/infrastructure/policies/profiles.yml` `explorers`) | 위임 | 미확인 |
| 위임 한 번에 몇 번 읽나 | 턴 로그 `delegations`·`explorer_calls`·`explorer_prefill_tokens`·`explorer_output_tokens`. Langfuse 점수 `delegations`·`explorer_calls`(위임한 턴에만) | 위임한 턴 | 기준선 미확인 |
| 탐색 결과를 버렸나 | 턴 로그 `dropped_findings` | 위임한 턴 | 비율이 늘면 탐색 강도(effort)를 올린다 (위 결정 문서) |
| 같은 조회를 반복하나 | 턴 로그 `tool_seq`(도구 이름 순서, `SEQUENCE_LIMIT` 12개까지)·`tool_repeats`(같은 인자 재호출 수) | 턴 | 턴 안 반복 둘 이상 |
| 불필요하게 읽거나 필요한 읽기를 빠뜨렸나 | 오프라인 실험의 도구 궤적 채점 (`benchmarks/chat`, 기대 호출 대비 과잉·누락) | 채팅 턴 | 실험 보고서 판정. 운영 경보 아님 |
| 답의 인용이 근거에 있나 | 턴 로그 `claims`·`uncited_claims`, Langfuse 점수 `uncited_ratio`. 인용 실패 답을 고쳐 쓰는 repair는 기본 꺼짐 (`profiles.yml` `repair.enabled: false`) | 인용이 있는 답 | 기준선 미확인 |
| 진행 중 회의에서 명제를 근거로 썼나 | 명제 검색·열기 도구(`proposals.search`·`proposal.open`) 호출이 `tool_seq`에 남는다. 턴 앞 명제 지도는 2026-10-02에 지웠다 | 진행 중 회의 노트를 붙인 턴 | 판정 셋·실험으로 확인 |
| 권한 밖을 읽으려 했나 | `NOT_IN_WORKSPACE` 거절 문구 (`src/heymoa/infrastructure/tools/notes.py`), 승인 지식 조회 권한 실패 코드. 거절 횟수 카운터는 (새, 제안) | 위임 | 권한 밖 대상이 근거·표시에 나타나면 즉시 ([qa.md](qa.md)에서 감지) |
| 프롬프트 캐시가 떨어졌나 | 턴 로그 `cache_read_tokens`·`cache_write_tokens`, Langfuse 점수 `cache_hit_ratio`·`cache_write_ratio` | 모델 호출 | 맥락 범위 변경 전 대비 하락 |
| 채팅 자리가 넘쳤나 | 202 전 429 거절 (`heymoa.yml` `chat_admission.max_running_turns: 12`) | 채팅 요청 | 거절 증가 |

### 검색과 관계

| 질문 | 메트릭·로그·트레이스 | 분모 | 경보 조건 |
|---|---|---|---|
| 어느 레인이 결과를 올렸나 | `record_channels` 로그 (`src/heymoa/infrastructure/observability/retrieval.py`). 채팅 전사 검색은 의미(vector)·표면(trigram) 두 축 RRF다 (`src/heymoa/infrastructure/policies/retrieval.py`). 메트릭 `heymoa.retrieval.channel`은 (새, 제안) | 검색 호출 | 한 레인의 기여가 0으로 떨어짐 |
| 레인이 실패했나 | `SearchUnavailableError`는 있다 (`src/heymoa/domain/exceptions.py`). 레인별 실패 카운터는 (새, 제안, 라벨 `channel`) | 검색 호출 | 실패율 급증 |
| 임베딩이 느리거나 실패하나 | `heymoa.embedding.call`·`heymoa.embedding.duration`·`heymoa.embedding.token`·`heymoa.embedding.text` | 임베딩 호출 | 실패율·p95 급증 |
| 색인에 임베딩 결측이 쌓이나 | `heymoa.live_context.index.embeddings`·`index.failure`·`index.notes`·`index.duration`·`index.embedding.duration`, `heymoa.live_context.shortlist_unindexed`. 옛 문서의 `heymoa.candidate_feed.*`는 코드에 없다 (`src/heymoa/infrastructure/observability/live_index.py`) | 색인 작업, shortlist 계산 | 실패 증가 |
| 관계 탐색이 어디서 멈추나 | `heymoa.knowledge_graph.traverse`(결과 라벨: `READ_LIMIT`·`TIME_LIMIT` 등), `duration`·`reads`·`depth`, APP-817이 더한 `frontier`·`chunks` | 탐색 | 부분 결과 비율 급증, `TIME_LIMIT` 증가 |
| 진입점 선택이 몇 개를 고르나 | `heymoa.project_candidates.collect`·`duration`·`recollections`. 문답 공용화 뒤 `caller` 라벨은 (새, 제안) | 수집 | 다시 모으기 증가 |
| 실시간 선별이 명제를 놓치나 | `heymoa.live_context.shortlist`·`heymoa.live_context.drop` | cycle | 드롭 증가 (`E3` 결과와 대조) |
| 정밀 판정이 무엇을 버렸나 | `heymoa.live_context.precision.verdict`·`skipped`·`failure` (APP-773) | 판정 대상 명제 | 버림 비율·skip 사유 급증 |

### 관계 생애주기

실시간 관계 판정은 분류 cycle 밖의 별도 흐름이다 (APP-775). 사건은 heymoa-ai DB `relation_events`에 쌓인다 (heymoa-ai `docs/decisions/2026-10-01-relation-ledger-in-ai-db.md`). 최종 관계는 회의 뒤 RELATIONS callback 본문으로 서버에 간다.

```mermaid
flowchart LR
    CYCLE["분류 cycle<br/>명제 적용"] -->|"도착 신호"| FLOW["관계 흐름 그래프<br/>회의당 하나"]
    FLOW --> JUDGE["관계 판정<br/>Jev 또는 LLM"]
    JUDGE --> LEDGER["relation_events<br/>heymoa-ai DB"]
    LEDGER -->|"회의 뒤"| REFINE["회의 뒤 관계 다듬기<br/>APP-601"]
    REFINE --> CB["RELATIONS callback<br/>서버 저장"]
```

| 질문 | 메트릭·로그·트레이스 | 분모 | 경보 조건 |
|---|---|---|---|
| 관계 흐름이 느리거나 실패하나 | `heymoa.live_context.relation_flow.duration`·`failure`·`skipped`·`coalesced`, `relation_arrival`·`relation_question`·`relation_judge_failure` | 흐름 회차 | 실패 급증 |
| 회의 뒤 다듬기가 얼마나 묶나 | `heymoa.meeting_analysis.relation_refinement`·`relation_refinement.cluster_size` (APP-601) | 회의 | 영역 실패·대체 비율 악화 |
| 재확인 필요가 얼마나 기다리나 | 표시부터 최신 판 `REJUDGED`까지 시간 — **아직 구현 안 됨** (새, 제안) | 재확인 관계 | 허용치 미확인 |
| 재판정을 얼마나 호출하고 얼마를 쓰나 | 호출 수는 `relation_question`. token·비용 지표는 (새, 제안) | 회의·명제 변화 | 회의당 기준선 대비 급증 |
| 회의 끝에 얼마나 바뀌나 | 실시간 초안과 회의 뒤 다듬기 결과의 차이 비율 (새, 제안) | 회의 끝 관계 | 기준선 미확인 |
| 사람 판단과 AI가 얼마나 다른가 | 승인·기각 뒤 차이 기록 수 (새, 제안) | 사람 판단 관계 | 기준선 미확인 |
| 판정자가 얼마나 엇갈리나 | 오프라인 간선 등급 (`benchmarks.grading.edges`, `rubrics/live-relation.yaml`)과 사람 라벨 대조 | 판정 셋 | 운영 경보가 아니라 실험 판정 |
| 사람 판단을 AI가 덮었나 | 승인 유지(D4)는 원장 쓰기에서 지킨다 (APP-775). 위반 카운터는 (새, 제안) | 승인·기각 뒤 AI 사건 | 1건 이상 즉시 경보 |
| 기각 근거가 다시 제안됐나 | 같은 관계·근거 재제안 수 (새, 제안) | 기각 관계 | 1건 이상 즉시 경보 |
| 재확인 관계가 소비됐나 | 감독 입력 차단 위반 수 (PRO-50 예정, 미구현) | 재확인 관계 | 1건 이상 즉시 경보 |

### 회의 뒤 분석

09-18 이후 구현이 더한 지표다. 원래 계획에는 없었다.

| 질문 | 메트릭 | 근거 |
|---|---|---|
| 영역이 얼마나 걸리나 | `heymoa.meeting_analysis.region`·`region.duration`, `call.tokens` | APP-774 |
| 평가 관찰이 버려지나 | `heymoa.meeting_analysis.evaluation.observation{axis,rubric}`·`dropped{axis,reason}`·`unavailable{rubric}` | APP-781 |
| 안건 요약이 대체로 떨어지나 | `heymoa.meeting_analysis.agenda_unit`·`agenda_fallback`·`agenda_dropped{stage}`·`agenda_changed_conclusion` | APP-603·APP-781 |
| 프로젝트 분석 단계가 느린가 | `heymoa.project_analysis.stage`·`stage.duration` | — |
| 분석 큐가 밀리나 | `heymoa.queue.message`·`message.duration`·`receive_failure`·`handler_failure` | APP-751·APP-786 |

### 커뮤니티와 온톨로지

**아직 구현 안 됨.** 커뮤니티 계산 라이브러리(`graspologic-native`)는 heymoa-ai 의존성에 없다 (`pyproject.toml`). 아래 커뮤니티 지표는 모두 제안이다.

| 질문 | 메트릭·로그·트레이스 | 분모 | 경보 조건 |
|---|---|---|---|
| 커뮤니티 계산이 오래 걸리나 | 계산 소요 시간 (새, `heymoa.community.duration` 제안), 입력 항목·관계 수 | 계산 | 확정 흐름을 늦춤 |
| 계산이 실패하나 | 계산 결과 카운터 (새, 라벨 `outcome`) | 계산 | 같은 프로젝트 반복 실패 |
| 크기 상한이 지켜지나 | 크기 상한을 넘긴 최종 묶음 비율 (새) | 최종 묶음 | 기준선 대비 증가 |
| 다시 계산해도 같은가 | 재계산 대조 결과 (구성원 집합 일치율, 운영 점검 작업) | 대조 실행 | 불일치 1건 이상 |
| 새 정의로 출력이 거절되나 | 분석 영역 실패 수, 항목 단위 버림 수와 사유 (APP-774 이후 틀린 항목 하나만 버린다) | 분석 실행 | 정의 버전 전환 뒤 급증 |
| 프롬프트가 코드와 갈렸나 | 프롬프트 로딩 시 불일치 경고 (`src/heymoa/infrastructure/llm/drift.py`), `register_prompts --check` 종료 코드 | 배포 | 경고 발생 |

## 실패 식별자

| 식별자 | 잇는 것 | 상태 |
|---|---|---|
| `chatId`·`turnId` | web 요청, server 턴 행, Valkey 스트림 키, heymoa-ai 턴 로그(`run_key`) | 있음 |
| `provider_request_ids` | 턴 로그와 게이트웨이 요청 | 있음 (턴 로그 필드) |
| `toolCallId` | 단계 카드와 server TOOL 행 | 있음 (`src/heymoa/application/dto/turn_events.py`의 `tool_call_id`) |
| `parentToolCallId` | 위임 카드와 안쪽 조회 카드 | **아직 구현 안 됨.** 탐색 agent의 원 도구 결과는 탐색 안에서만 살고 오케스트레이터에는 발견만 돌아간다 |
| `noteId`·`runId` | 실시간 lane 시도와 명제 원장·관계 사건 적용 | 있음 |
| `relationId`·관계 사건 식별자 | 제안·표시·재판정·사람 판단과 현재 상태 | `relation_events` 사건으로 있음. 서버 원장 이전은 APP-816(Backlog) |
| 출발·도착 `proposalId`·`revision` | 재판정 입력과 낡은 결과 거절 | 있음 |
| `requestId`·`analysisId` | 회의·프로젝트 분석 요청과 결과 callback | 있음 |
| `projectId`·`approval_version` | 승인 지식 색인, 관계 탐색, 커뮤니티 계산 | 커뮤니티를 빼고 있음 |
| `definition_version` | 분석 출력, 저장된 관계, 정의 파일 | 있음 |
| `embedding_model` | 색인 행과 임베딩 호출 | 있음 |
| 실험 이름·결과 폴더 | 실험 정의, 기록, 보고서, 원장(`ledger.jsonl`) | 있음 |

## 확인과 대응

- **기준선 먼저.** 읽기 위임 전 도구 턴 지연, 검색 전환 전 판정 셋 점수, 커뮤니티 켜기 전 확정 흐름 시간을 먼저 남긴다. 기준선 없이 켠 변경은 좋아졌는지 나빠졌는지 말할 수 없다. 채팅 모델 강도의 기준선은 합본 201(`chat-agent-pool-201`) 두 회차다 (`profiles.yml` 주석, 2026-10-01).
- **권한 밖 노출.** 위임 스위치를 끄는 배포를 먼저 하고 원인을 찾는다. `delegation.enabled: false`이면 탐색 agent의 도구를 오케스트레이터에 직결한다 (`profiles.yml`). 절차는 [rollout.md](rollout.md)를 따른다.
- **위임 반복·단계 상한 급증.** 턴 로그의 `tool_seq`·`tool_repeats`로 같은 질의 반복인지 본다. 탐색 agent 지시문이나 도구 결과 문구를 고친다.
- **TTFT p95 5초 초과·거짓 부재 증가.** 위임을 직결로 되돌린다. `dropped_findings` 비율이 늘면 탐색 강도를 올린다 (위 결정 문서의 상태도).
- **레인 기여 0.** 해당 레인의 색인 결측이나 연산 문턱을 먼저 본다. 표면 축은 `pg_trgm.similarity_threshold` 세션 문턱을 쓴다 (`src/heymoa/infrastructure/persistence/search/trgm.py`). 문턱이 너무 높으면 한국어 변형이 모두 떨어진다.
- **관계 탐색 `TIME_LIMIT` 증가.** 서버 관계 조회 지연을 먼저 본다. 탐색 예산은 `policies/knowledge-graph.yml`이다 (`max_depth` 3, `max_reads` 12, `max_frontier` 20, `timeout_seconds` 10).
- **트레이스 429 재발.** Tempo에서 스팬 종류별 양을 보고, 늘어난 계측을 끈다. APP-821은 배포 뒤 Loki에서 429 0건을 확인할 일로 적었다. 확인 결과는 미확인.
- **관계 흐름 폭주.** 10-02 01:00 KST 배포에서 실시간 관계를 켜자 20분 동안 Jev 관계 판정 3,598회, 대기 40,721건, 원장 충돌 205건이 났다 (heymoa-ai `docs/issues/APP-775-live-relation-flow/artifact.html`). 운영 시크릿으로 끄고 진행 중 회의 한정·회의 임대로 고쳤다. 같은 증상이면 `LIVE_RELATIONS_ENABLED`를 먼저 끈다. 코드 기본값은 켬이다 (`src/heymoa/infrastructure/config/settings.py`). 현재 운영 값은 미확인.
- **재확인 대기 증가.** 관계 사건과 두 끝점 판으로 표시·재판정 run을 잇고 낡은 결과가 반복되는지 본다.
- **사람 판단 덮어쓰기.** 1건이면 회의 중 관계 제안을 끄고 이력과 상태를 보존한 채 원인을 확인한다.
- **커뮤니티 계산 반복 실패.** (아직 구현 안 됨) 플래그를 끄고 입력 크기와 예외를 확인한다. 이전 승인 버전 결과가 남아 있는지 확인한다.
