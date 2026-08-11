# heymoa-ai (MVP1)

> 갱신일 2026-07-26 · 기준 커밋 [`60ee59a`](https://github.com/team-minswon/heymoa-ai/tree/60ee59a2717c959075bc33a65e054f92b5a275fc) (`dev`)
> 아래 "확인한 사실"은 이 커밋의 코드를 읽고 적었다. "제안"은 아직 반영되지 않은 의견이다.
> 파일 목록은 [INDEX.md](INDEX.md), 계약 원본은 [contracts/](../contracts/README.md).

## 책임

FastAPI + LangGraph로 도는 **내부 전용** 서비스다. 브라우저는 직접 닿지 않고 heymoa-server만 호출한다. 그래서 인증도 CORS도 갖지 않는다.

| 하는 것 | 하지 않는 것 |
|---|---|
| 전사 분석 (요약 3종 + 전사 임베딩) | 유저 인증, public edge |
| agent 채팅 루프와 SSE 스트리밍 | 노트·유저·워크스페이스 원본 보관 |
| 쓰기 도구 승인 게이트 | 잡 상태·재시도·워치독 (heymoa-server 소유) |
| 파생 데이터 보관 (분석 캐시·checkpoint·임베딩) | OAuth refresh token 보관 |

**우리 DB가 통째로 사라져도 heymoa-server 데이터로 다시 만들 수 있어야 한다.** 그래서 cross-database 쿼리를 금지하고 데이터는 API payload로만 오간다.

## 구성

```mermaid
flowchart LR
    S[heymoa-server]

    subgraph AI["heymoa-ai (FastAPI)"]
        R1["분석 라우터<br/>`api/analyses.py`"]
        Q["인메모리 큐<br/>소비자 2"]
        GA["분석 그래프<br/>요약 3 + 임베딩 1 병렬"]
        R2["채팅 라우터<br/>`api/agent_chats.py`"]
        GC["채팅 그래프<br/>agent ↔ tools 루프"]
        AP["승인 레지스트리"]
    end

    DB[("heymoa_ai DB<br/>Postgres + pgvector")]
    LLM[["OpenAI<br/>gpt-5 · embedding"]]
    LF[["Langfuse<br/>키가 있을 때만"]]
    EXT[["Linear · GitHub"]]

    S -->|"POST /internal/v1/analyses"| R1
    R1 -->|"202로 끊는다"| S
    R1 --> Q --> GA --> DB
    GA -->|"결과 callback"| S

    S -->|"POST .../messages"| R2 --> GC
    GC -->|"SSE 8종"| S
    GC -->|"노트·전사 조회<br/>X-Internal-Token"| S
    GC <-->|"승인 대기·재개"| AP
    S -->|"POST .../approvals/{id}"| AP
    GC --> DB
    GC -.-> EXT
    GA & GC --> LLM
    GA & GC -.-> LF
```

## 입출력

### 받는 것

| 엔드포인트 | 응답 | 핵심 |
|---|---|---|
| `POST /internal/v1/analyses` | 202 + callback | `analysisId`가 멱등성 키다. 같은 값이 다시 오면 LLM을 다시 돌리지 않고 보관된 결과를 재발송한다. `callbackUrl`은 `HEYMOA_SERVER_BASE_URL`과 origin이 같아야 하고, 아니면 400이다 |
| `POST /internal/v1/agent-chats/{chatId}/messages` | SSE 스트림 | 헤더가 나간 뒤의 실패는 상태 코드로 못 알려서 `error` 이벤트로 끝낸다. 이벤트가 15초 이상 비면 comment keepalive를 흘린다 |
| `POST /internal/v1/agent-chats/{chatId}/approvals/{approvalId}` | 204 / 404 | 쓰기 도구 승인. 대기가 없거나 만료됐으면 404이고 본문은 `{code, message}`다 |
| `GET /health` | 200 | DB에 묶이지 않는다. 기동도 lifespan에서 커넥션을 열지 않는다 |

SSE 이벤트는 8종이다 — `message_start` · `token` · `tool_call_start` · `tool_approval_request` · `tool_approval_resolved` · `tool_call_result` · `message_end` · `error`.

### 보내는 것

| 대상 | 무엇 | 인증 |
|---|---|---|
| heymoa-server | 분석 결과 callback (`SUCCEEDED` / `FAILED`) | `X-Internal-Token` |
| heymoa-server | 노트 컨텍스트·워크스페이스 노트 목록 조회 | `X-Internal-Token` |
| OpenAI | 요약·채팅 호출, 전사 임베딩 | `OPENAI_API_KEY` |
| Linear · GitHub | 채팅 도구 호출 | 요청의 `toolCredentials` |
| Langfuse | 노드별 소요·토큰, 상태 전이 | 키가 곧 스위치다. 없으면 아무것도 안 나간다 |

**`toolCredentials`는 LangGraph runtime context로만 흐른다.** state에도 `configurable`에도 넣지 않는다 — 후자는 문자열이어도 checkpoint metadata로 영속화된다.

### 계약

| 경계 | 파일 |
|---|---|
| server → ai 내부 REST + 분석 callback | [`openapi3-ai.yml`](../contracts/openapi3-ai.yml) |
| server ↔ ai 채팅 SSE | [`asyncapi-server-ai.yml`](../contracts/asyncapi-server-ai.yml) (이벤트 스키마는 [`asyncapi-web-server.yml`](../contracts/asyncapi-web-server.yml)을 `$ref`) |
| ai → server 내부 조회 | [`openapi3-server.yml`](../contracts/openapi3-server.yml)의 `InternalAgentContext` |

## 인프라

| 무엇 | 지금 상태 |
|---|---|
| DB | Postgres 17 + pgvector (`pgvector/pgvector:pg17`). heymoa-server와 인스턴스는 같아도 **database가 다르다** |
| 테이블 | `analysis_results`(멱등성 캐시) · `transcript_embeddings`(1536차원, HNSW) · LangGraph `checkpoint*` |
| 마이그레이션 | Alembic `0001` 확장 · `0002` 분석 결과 · `0003` 전사 임베딩. **`checkpoint*`는 Alembic이 안 건드린다** — LangGraph가 자기 마이그레이션으로 만들고, 지금은 기동 시 `saver.setup()`이 돈다 |
| 실행 | Dockerfile + docker-compose. 마이그레이션은 앱과 분리된 일회성 스텝이다 (인스턴스가 여럿이면 동시에 돌아 서로를 밟는다) |
| CI | GitHub Actions — ruff · mypy strict · import-linter · pytest (eval 제외). 통합 테스트는 pgvector 서비스 컨테이너를 쓴다 |
| 운영 배포 | heymoa-infra 소유다. 이 레포에는 로컬 구동만 있다 |
| 설정 | `DATABASE_URL` · `LLM_PROVIDER`/`LLM_MODEL`(기본 `openai`/`gpt-5`) · `OPENAI_API_KEY` · `HEYMOA_SERVER_BASE_URL` · `INTERNAL_TOKEN` · `ANALYSIS_WORKERS`(기본 2) · `APPROVAL_TIMEOUT_SECONDS`(기본 300) · `LANGFUSE_*` |

**잡 유실을 감수한다.** 큐가 인메모리라 프로세스가 죽으면 접수된 요청이 사라진다. 재시도와 워치독이 heymoa-server 소유고, 멱등성 캐시가 중복 분석을 막기 때문이다.

## 구현 상세

전부 `60ee59a` 기준 영구 링크다. 여기 옮겨 적지 않는다.

| 무엇 | 어디 |
|---|---|
| 시스템 구조·레이어·모듈 배치 | [`docs/design/architecture.md`](https://github.com/team-minswon/heymoa-ai/blob/60ee59a2717c959075bc33a65e054f92b5a275fc/docs/design/architecture.md) |
| 분석 흐름 (class · sequence) | [`docs/design/analysis-sequence.md`](https://github.com/team-minswon/heymoa-ai/blob/60ee59a2717c959075bc33a65e054f92b5a275fc/docs/design/analysis-sequence.md) |
| 테이블과 마이그레이션 | [`docs/design/erd.md`](https://github.com/team-minswon/heymoa-ai/blob/60ee59a2717c959075bc33a65e054f92b5a275fc/docs/design/erd.md) |
| 레이어 계약 (import-linter) | [`pyproject.toml`](https://github.com/team-minswon/heymoa-ai/blob/60ee59a2717c959075bc33a65e054f92b5a275fc/pyproject.toml#L108-L136) |
| 분석 그래프 | [`infrastructure/analysis/graph.py`](https://github.com/team-minswon/heymoa-ai/blob/60ee59a2717c959075bc33a65e054f92b5a275fc/src/heymoa_ai/infrastructure/analysis/graph.py) |
| 채팅 그래프와 승인 interrupt | [`infrastructure/chat/graph.py`](https://github.com/team-minswon/heymoa-ai/blob/60ee59a2717c959075bc33a65e054f92b5a275fc/src/heymoa_ai/infrastructure/chat/graph.py) |
| agent profile 3종 | [`infrastructure/chat/profiles.py`](https://github.com/team-minswon/heymoa-ai/blob/60ee59a2717c959075bc33a65e054f92b5a275fc/src/heymoa_ai/infrastructure/chat/profiles.py) |
| 도구 레지스트리 6종 | [`infrastructure/chat/tools/registry.py`](https://github.com/team-minswon/heymoa-ai/blob/60ee59a2717c959075bc33a65e054f92b5a275fc/src/heymoa_ai/infrastructure/chat/tools/registry.py) |
| SSE 이벤트 스키마 | [`presentation/schemas/chat_events.py`](https://github.com/team-minswon/heymoa-ai/blob/60ee59a2717c959075bc33a65e054f92b5a275fc/src/heymoa_ai/presentation/schemas/chat_events.py) |
| 에러 코드 | [`application/errors.py`](https://github.com/team-minswon/heymoa-ai/blob/60ee59a2717c959075bc33a65e054f92b5a275fc/src/heymoa_ai/application/errors.py) |
| 설정 전체 | [`infrastructure/config.py`](https://github.com/team-minswon/heymoa-ai/blob/60ee59a2717c959075bc33a65e054f92b5a275fc/src/heymoa_ai/infrastructure/config.py) |
| 결정 이력 (ADR) | [`docs/decisions/`](https://github.com/team-minswon/heymoa-ai/tree/60ee59a2717c959075bc33a65e054f92b5a275fc/docs/decisions) |
| 이슈별 spec·plan | [`docs/issues/`](https://github.com/team-minswon/heymoa-ai/tree/60ee59a2717c959075bc33a65e054f92b5a275fc/docs/issues) |
| 나중에 도입할 것과 트리거 | [`docs/roadmap.md`](https://github.com/team-minswon/heymoa-ai/blob/60ee59a2717c959075bc33a65e054f92b5a275fc/docs/roadmap.md) |

## 확인하지 못한 것과 제안

사실이 아니라 **제안**이다. 이 문서를 쓰면서 걸린 것만 적는다.

- **구현 레포의 설계 문서 두 곳이 코드보다 낡았다.** `docs/design/architecture.md`는 agent 채팅을 "미구현"으로, `docs/design/erd.md`는 pgvector를 "쓰는 테이블이 아직 없음"으로 적고 있는데, 둘 다 `60ee59a`에서는 구현돼 있다. 위 표에서 그 두 문서를 링크로만 가리키고 상태 서술은 이 README에 적은 이유다. 구현 레포 이슈로 정정을 제안한다.
- **server → ai 구간 인증이 없다.** 네트워크 격리에만 의존하고, 반대 방향(ai → server)은 `X-Internal-Token`을 쓴다. 비대칭이며 계약에도 미결로 적혀 있다 ([contracts/README.md](../contracts/README.md)).
- **운영 배포 형상을 확인하지 못했다.** 이 레포에는 로컬 compose만 있다. 인스턴스 수, `saver.setup()`을 배포 스텝으로 뺐는지, graceful shutdown 검증 여부는 heymoa-infra 쪽을 봐야 한다.
- **`ANALYSIS_WORKERS`와 provider rate limit의 관계는 미측정이다.** 동시 LLM 요청이 이 값의 세 배까지 간다는 것만 코드로 확인했다.
