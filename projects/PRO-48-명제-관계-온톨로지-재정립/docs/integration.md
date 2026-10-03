# 외부 연동

갱신: 2026-09-14. 상태: 비교·설계 제안. 실험 결과와 lane별 계약 검증 뒤 채택한다.

## 역할과 경계

| 시스템 | 주고받는 것 | 인증 | 정본 |
|---|---|---|---|
| OpenRouter 임베딩 (`POST /api/v1/embeddings`) | 전사 단위·명제·승인 항목 본문과 질의 → dense 벡터. 요청 인자는 `model`·`input`·`encoding_format`·`dimensions`·`input_type`·`user`·`provider` | 게이트웨이 키 (heymoa-ai 환경 변수) | 모델·차원·질의 지시문은 heymoa-ai 정책 (`gateway.embedding`) |
| OpenRouter 채팅 모델 | 답을 쓰는 에이전트·읽기 하위 에이전트·분석 호출 | 같은 키 | `policies/profiles.yml`, 분석 정책 |
| Langfuse | 프롬프트 본문(운영 정본), 트레이스 | Langfuse 키 | 프롬프트는 Langfuse. 정의에서 생성하는 종류 절의 정본은 미확인 |
| heymoa-server 내부 API | 노트 컨텍스트(`candidateLedger` 포함), 워크스페이스 노트 목록, 승인 지식 목록·상세·관계 | `X-Internal-Token` | docs `contracts/specs/openapi3-server.yml` |
| Valkey | 턴 스트림 프레임, 취소 키 | 내부 네트워크 | PRO-44 계약 |
| 운영 RDS PostgreSQL | `pg_trgm`·`pgvector` 색인, 표면 축 후보 `pg_bigm` | DB 자격 증명 | 확장 목록은 RDS 엔진 버전별 문서 |
| PyPI `graspologic-native` | 계층 Leiden 계산 네이티브 휠 | 없음 | 휠 메타데이터. 2026-09-14 확인 버전 1.3.1, Python 3.9–3.13, x86_64·aarch64 Linux 휠, MIT |
| PyPI `kiwipiepy` (후보) | 한국어 형태소 토큰화 | 없음 | LGPLv3. Python 휠이 정적 링크라 재링크 의무가 걸린다 |

web 도구 provider·자격 증명·외부 query 정책과 Guardrail의 실행 경계는 [AGENT(APP-605)](https://linear.app/minswon/issue/APP-605)에서 결정한다. 아래 내부 읽기 연동 표만으로 외부 검색 허용을 추론하지 않는다.

## 호출과 복구

### 임베딩 질의 지시문

입력 표현은 모델별 공식 규격을 따른다. 아래 흐름은 Qwen 후보의 예이며 모든 모델의 공통 formatter가 아니다. BGE-M3는 query 지시문이 필요 없고, multilingual-e5-large의 검색은 query에 `query: `, document에 `passage: `를 붙인다. 구현 adapter·revision과 실제 전달 문자열을 실험 trace로 검증한다.

```mermaid
sequenceDiagram
    participant App as heymoa-ai
    participant OR as OpenRouter embeddings
    App->>App: 질의에 경로별 지시문을 붙인다<br/>문서에는 붙이지 않는다
    App->>OR: {model, input: [지시문+질의], dimensions}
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

OpenRouter는 `input_type`(`search_query`·`search_document`)을 공통 스키마로 받지만, provider마다 이 값을 모델의 질의 지시문으로 옮기는지는 보장되지 않는다. Qwen 후보는 질의 지시문을 입력 문장에 직접 붙이는 방식을 비교한다. Qwen3 Embedding 계열은 `Instruct: {과제 설명}\nQuery:{질의}` 형식을 질의에만 쓰고 문서에는 붙이지 않는다. `dimensions`로 차원을 줄이는 경우 응답 벡터 길이로 적용 여부를 확인하고, 적용되지 않는 route면 벡터를 임의로 자르지 않는다.

### 커뮤니티 계산 라이브러리

```mermaid
sequenceDiagram
    participant App as heymoa-ai 커뮤니티 계산
    participant GN as graspologic_native
    App->>App: 한 승인 버전의 항목 · 관계를 간선 목록으로 만든다
    App->>GN: hierarchical_leiden(edges, max_cluster_size, seed, use_modularity)
    alt 성공
        GN-->>App: HierarchicalCluster 목록 (node, cluster, level, parent_cluster, is_final_cluster)
        App->>App: 크기 상한을 넘긴 최종 묶음 비율 기록
    else 예외
        GN-->>App: 오류
        App->>App: 실패 상태 · 이전 결과 유지
    end
```

`seed`를 주지 않으면 실행마다 결과가 달라질 수 있다. 간선 가중치는 관계 종류와 무관하게 같게 둔다. 관계 종류별 가중은 새 어휘가 정해진 뒤 판단한다(PRD 열린 결정).

## 실패 정책

| 실패 | 감지 | 재시도 | 최종 처리 |
|---|---|---|---|
| 임베딩 호출 timeout·5xx | `heymoa.embedding.call` 결과 라벨, `SearchUnavailableError` | 검색 경로는 재시도하지 않는다. 색인 채우기는 다음 주기에 다시 한다 | 해당 레인만 빠지고 다른 레인으로 답한다. 색인 행은 임베딩 결측으로 남는다 |
| 임베딩 벡터 길이 불일치 | 응답 길이 검사 | 하지 않는다 | 레인 실패. 모델·route 설정 오류로 경보 |
| `input_type`·`dimensions`가 route에서 무시됨 | 실험 전 계약 확인 (golden pair로 raw 지시문과 필드 조합 비교) | — | 그 route를 실험 대상에서 뺀다 |
| 채팅 모델 오류 (하위 에이전트) | 모델 노드 예외 | 게이트웨이 클라이언트 재시도 정책 | 위임 실패. 턴은 `error` → `turn_failed` |
| Langfuse 조회 실패 | 프롬프트 로딩 예외 | 클라이언트 캐시 정책 | 기존 동작을 따른다. 정의 생성 뒤의 처리는 미확인 |
| 승인 지식 조회 `CONFLICT` | `KnowledgeReadError(CONFLICT)` | 충돌 판정은 `max_recollections`까지, 문답은 하위 에이전트 판단 | 조회 실패 카드. 섞인 버전으로 답하지 않는다 |
| 승인 지식 조회 권한 거절 | `KnowledgeReadError` 권한 코드 | 하지 않는다 | 근거에서 빼고 존재를 드러내지 않는다 |
| `pg_bigm` 미지원 엔진 | 마이그레이션의 `CREATE EXTENSION` 실패 | 하지 않는다 | `E1`에서 해당 후보 제외 |
| `graspologic-native` 휠 설치 실패 | 이미지 빌드, 기동 import 검사 | 하지 않는다 | 커뮤니티 기능을 꺼진 채로 배포 |

## 운영 준비

- **게이트웨이 비용.** 실험의 `record`·`live` 모드는 `--paid`와 정의의 `max_usd`가 있어야 뜬다. 새 임베딩 모델은 `benchmarks/budget/pricing-snapshot-<확인일>.yaml`에 단가가 있어야 띄우기 전 검사를 통과한다.
- **데이터 정책.** 무료 route 중에는 요청·결과를 기록하거나 학습에 쓰는 곳이 있다. 실제 회의 본문을 보내는 모델은 유료 route로 고정하고 provider의 data collection 설정을 확인한다.
- **RDS 확장.** 운영 엔진 버전에서 `pg_bigm` 지원 여부를 확인한다. AWS는 RDS for PostgreSQL이 `pg_bigm`을 지원한다고 문서화했지만 엔진 버전별 지원 버전은 확인하지 않았다.
- **네이티브 휠.** 배포 이미지는 `ghcr.io/astral-sh/uv:python3.12-bookworm-slim`이다. `graspologic-native` 1.3.1은 Python 3.12·numpy 2 환경에서 import와 실행을 로컬로 확인했다. 배포 이미지의 CPU 아키텍처에서 휠이 받아지는지는 이미지 빌드로 확인한다.
- **라이선스.** `kiwipiepy`는 법무·라이선스 검토를 통과해야 운영 채택 후보가 된다. 실험 기계에서만 쓰는 것과 배포 이미지에 넣는 것을 구분해 검토한다.
