# 외부 연동

갱신: 2026-10-03. 상태: 비교·설계 제안. 실험 결과와 lane별 계약 검증 뒤 채택한다.

> **현재 상태** — 기준 heymoa-ai `origin/dev` @ `7e88aa35` (2026-10-03). 채팅은 `origin/feat/app-605/agent-lane` @ `9d6570bf`.
>
> - **그대로 들어감.** OpenRouter 게이트웨이 하나로 채팅·분석·임베딩을 부른다. Langfuse는 프롬프트 정본이자 트레이스 저장소다.
> - **새로 들어감.** Jev(TypeSafe의 판정 모델)를 같은 게이트웨이의 `/api/alpha/decisions`로 부른다. 실시간 관계 판정에 쓴다 (APP-600·APP-775). 분석 요청은 SQS 큐로 받는다 (APP-751·APP-786).
> - **아직 구현 안 됨.** 임베딩 모델 교체·`dimensions`·질의 지시문(설계의 임베딩 sequence), 커뮤니티 계산(`graspologic-native`), `pg_bigm`.
> - **실험에만 있음.** `kiwipiepy`는 `benchmarks` 의존 그룹에만 있고 제품 이미지에서 빠진다.
>
> 관련: APP-600, APP-605, APP-773, APP-775, APP-814(gpt-6-luna), APP-751·APP-786(큐).

## 역할과 경계

결론: 모델 호출은 전부 OpenRouter 게이트웨이를 지난다. 회의 전사가 지나도 되는 provider는 허용 목록으로 묶는다.

```mermaid
flowchart LR
    AI["heymoa-ai"] -->|"/api/v1 채팅 · 임베딩<br/>provider 허용 목록"| OR["OpenRouter 게이트웨이"]
    AI -->|"/api/alpha/decisions"| OR
    OR --> OAI["openai · azure"]
    OR --> JEV["Jev<br/>typesafe/jev-1.13"]
    AI -->|"프롬프트 조회 · 트레이스"| LF["Langfuse"]
    AI -->|"X-Internal-Token"| SRV["heymoa-server 내부 API"]
    AI -->|"턴 프레임 · 턴 잠금"| VK["Valkey"]
    SQS["SQS 분석 큐"] --> AI
    AI --> PG["PostgreSQL<br/>pg_trgm · pgvector"]
    AI -->|"채팅 도구"| EXT["Linear · GitHub"]
```

| 시스템 | 주고받는 것 | 인증 | 정본 | 현재 상태 |
|---|---|---|---|---|
| OpenRouter 임베딩 (`POST /api/v1/embeddings`) | 전사 단위·명제·승인 항목 본문과 질의 → dense 벡터 | 게이트웨이 키 (`LLM_API_KEY`, 주소 `GATEWAY_BASE_URL`) | `heymoa.yml` `gateway.embedding` | 모델 `openai/text-embedding-3-small`, timeout 20초. 요청은 `model`·`input`과 provider 허용 목록(`extra_body.provider`)만 싣는다. `dimensions`·`input_type`은 보내지 않는다 (`src/heymoa/infrastructure/llm/embeddings.py`). 차원 1536은 마이그레이션에 박혀 있다 |
| OpenRouter 채팅 모델 | 오케스트레이터·탐색 agent·분석·실시간 분류 호출 | 같은 키 | `policies/profiles.yml`, `live.yml`, 분석 정책 | 모델 `openai/gpt-6-luna` (APP-814). 허용 provider `[openai, azure]` (`heymoa.yml` `gateway.allowed_providers`). 비어 있으면 기동이 막힌다 |
| Jev (OpenRouter decisions) | 전사 하나와 물음 묶음 → 물음마다 점수 | 같은 게이트웨이 키 | `live.yml` `judge`, `relations.yml` `judge` | 관계 판정은 `judge: jev`(문턱 0.3). 새 명제 거름은 `precision_judge.judge_source: model`이라 지금은 정밀 판정 호출이 대신한다 (APP-773). 회의 본문 전송은 2026-09-29 사용자 결정 (`heymoa.yml` `live.judge_enabled`) |
| Langfuse | 프롬프트 본문(운영 정본), 트레이스 | Langfuse 키 | 프롬프트는 Langfuse. 조회가 2초·재시도 1회를 넘으면 `prompts.yml` 값으로 돈다 (`heymoa.yml` `prompt_fetch`) | 정의에서 생성하는 종류 절의 정본은 미확인 |
| heymoa-server 내부 API | 노트 컨텍스트, 워크스페이스 노트 목록, 승인 지식 목록·상세·관계, 분석 callback | `X-Internal-Token` | docs `contracts/specs/openapi3-server.yml` | 읽기 재시도 최대 3회 (`heymoa.yml` `server_reads`). 지식 탐색은 서버 상한 20 frontier를 조각으로 읽는다 (APP-817) |
| SQS | 회의·프로젝트 분석 요청 | AWS 역할 | heymoa-ai 큐 소비자 | 새로 들어감 (APP-751·APP-786). 옛 HTTP 접수 경로는 지웠다 |
| Valkey | 턴 스트림 프레임, 취소 키, 채팅 턴 잠금 | 내부 네트워크 + 비밀번호 | PRO-44 계약 | 턴 잠금 hold 300초 (`heymoa.yml` `turn_lock`) |
| 운영 RDS PostgreSQL | `pg_trgm`·`pgvector` 색인, 실시간 관계 원장 `relation_events` | DB 자격 증명 | 확장 목록은 RDS 엔진 버전별 문서 | `pg_bigm`은 운영에 없다. 검색 pilot에서만 비교했다 |
| Linear·GitHub | 채팅 provider 도구 | 턴의 `toolCredentials` | `profiles.yml` `providers` | 있음. HTTP 상한 15초 (`heymoa.yml` `tools`) |
| PyPI `graspologic-native` | 계층 Leiden 계산 네이티브 휠 | 없음 | 휠 메타데이터. 2026-09-14 확인 버전 1.3.1, Python 3.9–3.13, x86_64·aarch64 Linux 휠, MIT | **아직 구현 안 됨.** heymoa-ai 의존성에 없다 |
| PyPI `kiwipiepy` (후보) | 한국어 형태소 토큰화 | 없음 | LGPLv3. Python 휠이 정적 링크라 재링크 의무가 걸린다 | `kiwipiepy==0.23.2`가 `benchmarks` 그룹에만 있다. `infra/Dockerfile`이 `--no-group benchmarks`로 뺀다 |

web 도구 provider·자격 증명·외부 query 정책과 Guardrail(입출력 안전 장치)의 실행 경계는 [AGENT(APP-605)](https://linear.app/minswon/issue/APP-605)에서 결정한다. 2026-10-03 기준 web 검색 도구는 코드에 없다. 아래 내부 읽기 연동 표만으로 외부 검색 허용을 추론하지 않는다.

## 호출과 복구

### 임베딩 질의 지시문

**아직 구현 안 됨.** 아래는 임베딩 모델을 바꿀 때의 설계다. 지금은 질의와 문서를 같은 방식으로 임베딩한다.

입력 표현은 모델별 공식 규격을 따른다. 아래 흐름은 Qwen 후보의 예다. 모든 모델의 공통 formatter가 아니다.

- BGE-M3는 query 지시문이 필요 없다.
- multilingual-e5-large의 검색은 query에 `query: `, document에 `passage: `를 붙인다.
- 구현 adapter·revision과 실제 전달 문자열은 실험 trace로 검증한다.

```mermaid
sequenceDiagram
    participant App as heymoa-ai
    participant OR as OpenRouter embeddings
    App->>App: 질의에 경로별 지시문을 붙인다<br/>문서에는 붙이지 않는다
    App->>OR: model, input, dimensions
    alt 즉시 성공
        OR-->>App: 벡터
        App->>App: 벡터 길이가 색인 차원과 같은지 확인
    else 길이가 다름 · dimensions 무시
        App->>App: 레인 실패로 처리 · 다른 레인으로 답
    else 지연 · 오류
        OR-->>App: timeout · 5xx
        App->>App: SearchUnavailableError · 다른 레인으로 답
    end
```

- OpenRouter는 `input_type`(`search_query`·`search_document`)을 공통 스키마로 받는다. 하지만 provider마다 이 값을 모델의 질의 지시문으로 옮기는지는 보장되지 않는다.
- Qwen 후보는 질의 지시문을 입력 문장에 직접 붙이는 방식을 비교한다. Qwen3 Embedding 계열은 `Instruct: {과제 설명}\nQuery:{질의}` 형식을 질의에만 쓴다.
- `dimensions`로 차원을 줄이면 응답 벡터 길이로 적용 여부를 확인한다. 적용되지 않는 route면 벡터를 임의로 자르지 않는다.
- APP-600 검색 pilot은 OpenAI small(1,536)과 large(3,072)를 비교했다. 채택 결론은 없다 (heymoa-ai `docs/issues/APP-600-live-proposition-retrieval/retrieval-pilot-report.md`).

### Jev 판정 호출

새로 들어간 연동이다 (`src/heymoa/infrastructure/llm/decisions.py`).

```mermaid
sequenceDiagram
    participant App as heymoa-ai 관계 흐름
    participant OR as OpenRouter /api/alpha/decisions
    App->>OR: model, state(전사), questions(물음마다 참·거짓 기준)
    alt 성공
        OR-->>App: answers[물음] = 점수
        App->>App: 답이 빠진 물음만 빼고 문턱으로 채택
    else HTTP 오류 · 형식 오류
        OR-->>App: 오류
        App->>App: JudgeUnavailableError · 관계 없이 넘어감
    end
```

- 한 호출에 물음 최대 64개 (`live.yml` `judge.max_questions_per_call`).
- 관계 판정 상한은 도착 하나에 30초, 동시 4개 (`heymoa.yml` `live.relation_timeout_seconds`·`relation_max_concurrency`).
- 판정 스위치가 꺼지면 관계 판정은 LLM으로 물러선다 (`relations.yml` 주석).

### 커뮤니티 계산 라이브러리

**아직 구현 안 됨.** 아래는 설계다.

```mermaid
sequenceDiagram
    participant App as heymoa-ai 커뮤니티 계산
    participant GN as graspologic_native
    App->>App: 한 승인 버전의 항목 · 관계를 간선 목록으로 만든다
    App->>GN: hierarchical_leiden(edges, max_cluster_size, seed, use_modularity)
    alt 성공
        GN-->>App: HierarchicalCluster 목록
        App->>App: 크기 상한을 넘긴 최종 묶음 비율 기록
    else 예외
        GN-->>App: 오류
        App->>App: 실패 상태 · 이전 결과 유지
    end
```

- 반환 필드는 `node`·`cluster`·`level`·`parent_cluster`·`is_final_cluster`다.
- `seed`를 주지 않으면 실행마다 결과가 달라질 수 있다.
- 간선 가중치는 관계 종류와 무관하게 같게 둔다. 관계 종류별 가중은 새 어휘가 정해진 뒤 판단한다 (PRD 열린 결정).
- 회의 뒤 관계 다듬기(APP-601)는 Leiden이 아니라 부모 관계를 union-find로 묶는다. 이것은 프로젝트 커뮤니티가 아니다.

## 실패 정책

| 실패 | 감지 | 재시도 | 최종 처리 |
|---|---|---|---|
| 임베딩 호출 timeout·5xx | `heymoa.embedding.call` 결과 라벨, `SearchUnavailableError` | 검색 경로는 재시도하지 않는다. 색인 채우기는 다음 주기(5초)에 다시 한다 | 해당 레인만 빠지고 다른 레인으로 답한다. 색인 행은 임베딩 결측으로 남는다 |
| 임베딩 벡터 길이 불일치 | 응답 길이 검사 (설계. 현행 코드에서는 미확인) | 하지 않는다 | 레인 실패. 모델·route 설정 오류로 경보 |
| `input_type`·`dimensions`가 route에서 무시됨 | 실험 전 계약 확인 (golden pair로 raw 지시문과 필드 조합 비교) | — | 그 route를 실험 대상에서 뺀다. 현행은 두 필드를 보내지 않는다 |
| 허용 provider가 비었다 | 기동 검사 | — | 기동 실패 (`embeddings.py`의 `ValueError`, `heymoa.yml` 주석) |
| 채팅 모델 오류 (탐색 agent) | 모델 노드 예외 | 게이트웨이 클라이언트 재시도 정책 (`src/heymoa/infrastructure/llm/models.py` `max_retries`) | 위임 실패. 턴은 `error` → `turn_failed` |
| Jev 판정 실패 | `JudgeUnavailableError`, `heymoa.live_context.relation_judge_failure` | 변화마다 lane 재시도 상한 (APP-775 #227) | 관계 없이 넘어간다 |
| 정밀 판정 실패·시간 초과 | `heymoa.live_context.precision.failure`·`skipped` | 하지 않는다 | 추출 결과를 그대로 적용한다 (`live.yml` `precision_judge`, 15초) |
| Langfuse 조회 실패 | 프롬프트 로딩 예외 | 1회, 2초 상한 | `prompts.yml` 값으로 돈다. 정의 생성 뒤의 처리는 미확인 |
| 승인 지식 조회 `CONFLICT` | `KnowledgeReadError(CONFLICT)` | 충돌 판정은 `max_recollections`까지, 문답은 탐색 agent 판단 (승인 버전 충돌 뒤 한 걸음 조회 이어 가기, APP-829) | 조회 실패. 섞인 버전으로 답하지 않는다 |
| 승인 지식 조회 400 (frontier 20 초과) | `ProjectKnowledgeTraversalInvalidException` | 조각으로 나누고, 400이면 반으로 나눠 재시도 (APP-817) | 성공한 읽기 없이 상한에 닿으면 `INVALID_REQUEST` |
| 승인 지식 조회 권한 거절 | `KnowledgeReadError` 권한 코드 | 하지 않는다 | 근거에서 빼고 존재를 드러내지 않는다 |
| `pg_bigm` 미지원 엔진 | 마이그레이션의 `CREATE EXTENSION` 실패 | 하지 않는다 | `E1`에서 해당 후보 제외. 현재 운영 마이그레이션에 `pg_bigm` 없음 |
| `graspologic-native` 휠 설치 실패 | 이미지 빌드, 기동 import 검사 | 하지 않는다 | 커뮤니티 기능을 꺼진 채로 배포 (아직 구현 안 됨) |

## 운영 준비

- **게이트웨이 비용.** 실험의 `record`·`live` 모드는 `--paid`와 정의의 `max_usd`가 있어야 뜬다. 새 모델은 `benchmarks/budget/pricing-snapshot-<확인일>.yaml`에 단가가 있어야 띄우기 전 검사를 통과한다. 가장 최근 단가표는 `pricing-snapshot-2026-10-01.yaml`이다 (gpt-6-luna 추가, APP-814).
- **데이터 정책.** 무료 route 중에는 요청·결과를 기록하거나 학습에 쓰는 곳이 있다. 실제 회의 본문을 보내는 모델은 허용 provider 목록(`openai`·`azure`)으로 묶는다. provider의 data collection 설정 확인은 미확인.
- **Jev 전송.** Jev 판정은 회의 본문을 TypeSafe 모델로 보낸다. 2026-09-29 사용자 결정이다. 이 route의 보존·학습 정책은 미확인.
- **RDS 확장.** 운영 엔진 버전에서 `pg_bigm` 지원 여부를 확인한다. AWS는 RDS for PostgreSQL이 `pg_bigm`을 지원한다고 문서화했다. 엔진 버전별 지원 버전은 확인하지 않았다.
- **네이티브 휠.** 배포 이미지는 `ghcr.io/astral-sh/uv:python3.12-bookworm-slim`이다 (`infra/Dockerfile`). `graspologic-native` 1.3.1은 Python 3.12·numpy 2 환경에서 import와 실행을 로컬로 확인했다(2026-09-14). 배포 이미지의 CPU 아키텍처에서 휠이 받아지는지는 이미지 빌드로 확인한다.
- **라이선스.** `kiwipiepy`는 법무·라이선스 검토를 통과해야 운영 채택 후보가 된다. 지금은 실험 그룹에만 있어 배포 이미지에 들어가지 않는다.
