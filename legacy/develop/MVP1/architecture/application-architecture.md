# 애플리케이션 아키텍처 — 모듈과 의존 방향

> 갱신일 **2026-07-26** · 기준: `ai@60ee59a` · `server@bf192cc` · `web@87e0834`
> 세 서비스의 **내부 구조와 의존 방향 규칙**만 소유한다. 서비스 사이의 호출은 [system-architecture.md](system-architecture.md), 데이터는 [data-architecture.md](data-architecture.md)가 갖는다.

## 확인한 사실

### 세 서비스가 같은 방향을 쓴다

```mermaid
flowchart TB
    subgraph web["heymoa-web · 층은 '무엇을 아는가'로 나뉜다"]
        direction TB
        W1["route (Server Component)<br/>prefetch · Hydration"]
        W2["feature UI<br/>제품 의미를 안다"]
        W3["transport · protocol<br/>연결만 안다"]
        W4["primitive components/ui<br/>제품 의미를 모른다"]
        W1 --> W2 --> W3
        W2 --> W4
    end

    subgraph srv["heymoa-server · 모듈 12개, 각 모듈 안에 4계층"]
        direction TB
        S1["presentation"]
        S2["application (Service)"]
        S3["domain"]
        S4["infra (Repository · QueryDao)"]
        S1 --> S2 --> S3
        S2 --> S4
    end

    subgraph ai["heymoa-ai · 레이어 4개"]
        direction TB
        A1["presentation<br/>FastAPI · wire 스키마 · DI"]
        A2["infrastructure<br/>LangGraph · OpenAI · Postgres"]
        A3["application<br/>use case · DTO · 큐 port"]
        A4["domain<br/>엔티티 · Protocol"]
        A1 --> A2 --> A3 --> A4
        A1 --> A3
    end

    note["공통 규칙: 안쪽은 바깥쪽을 모른다<br/>프레임워크는 항상 바깥에 있다"]
```

| 서비스 | 단위 | 규칙 | 강제하는 장치 |
|---|---|---|---|
| heymoa-ai | 레이어 4 | `domain ← application ← infrastructure ← presentation`. **`domain`·`application`은 fastapi·langgraph·sqlalchemy·httpx·psycopg를 import할 수 없다** | [import-linter 계약 2개](https://github.com/team-minswon/heymoa-ai/blob/60ee59a2717c959075bc33a65e054f92b5a275fc/pyproject.toml#L108-L136), CI가 `lint-imports`로 검사 |
| heymoa-server | 도메인 모듈 12 | 모듈마다 `presentation`·`application`·`domain`·`infra`. `Service → Handler → Repository` 단방향이고 **Service 간 직접 호출 금지**, 공유 로직은 `Handler`로 내린다. 화면 조회는 Querydsl `QueryDao`로 분리 | [AGENTS.md](https://github.com/team-minswon/heymoa-server/blob/bf192ccebaa1f31f1a7f4f6f76c7fc98b323900f/AGENTS.md), 리뷰 |
| heymoa-web | 층 6 | route는 prefetch만, feature는 제품 의미를 알고, transport는 연결만 안다. **생성물(`lib/api/generated/**`)은 손으로 고치지 않는다** | [AGENTS.md](https://github.com/team-minswon/heymoa-web/blob/87e08347a31496c14fcd4f389b6841414b1c4ec6/AGENTS.md), `pnpm orval` 재생성 |

### 서비스별 모듈 지도

| heymoa-server 모듈 | 이 문서에서 중요한 이유 |
|---|---|
| `analysis` | 회의 종료 → 잡 생성 → ai 디스패치 → callback 영속화 → 워치독. 비동기 경계 전부를 혼자 진다 |
| `agentchat` | 채팅·메시지 영속화, ai SSE passthrough, 도구 승인 상태 기계 |
| `agentcontext` | **ai 전용** 내부 조회 API. 다른 모듈이 이 경로를 늘리지 않는다 |
| `integration` | Linear·GitHub OAuth 토큰 암호화 보관. 단기 토큰만 ai로 나간다 |
| `transcription` | STOMP 중계와 ElevenLabs 연결, 세그먼트 영속화 |
| 나머지 7 | `auth` · `user` · `workspace` · `project` · `note` · `notification` · `common` |

전체 목록과 컨트롤러 링크는 [../server/README.md](../server/README.md)가 갖는다.

| heymoa-ai 구성 요소 | 자리 |
|---|---|
| 분석 그래프 (요약 3 + 임베딩 1 병렬) | [infrastructure/analysis/graph.py](https://github.com/team-minswon/heymoa-ai/blob/60ee59a2717c959075bc33a65e054f92b5a275fc/src/heymoa_ai/infrastructure/analysis/graph.py) |
| 채팅 그래프 (`agent ↔ tools` 루프, 승인 interrupt) | [infrastructure/chat/graph.py](https://github.com/team-minswon/heymoa-ai/blob/60ee59a2717c959075bc33a65e054f92b5a275fc/src/heymoa_ai/infrastructure/chat/graph.py) |
| agent profile 3종 (`meeting`·`note`·`workspace`) | [infrastructure/chat/profiles.py](https://github.com/team-minswon/heymoa-ai/blob/60ee59a2717c959075bc33a65e054f92b5a275fc/src/heymoa_ai/infrastructure/chat/profiles.py) |
| 도구 6종 (read 4 · write 2) | [infrastructure/chat/tools/registry.py](https://github.com/team-minswon/heymoa-ai/blob/60ee59a2717c959075bc33a65e054f92b5a275fc/src/heymoa_ai/infrastructure/chat/tools/registry.py) |
| 조립 지점 | [presentation/di.py](https://github.com/team-minswon/heymoa-ai/blob/60ee59a2717c959075bc33a65e054f92b5a275fc/src/heymoa_ai/presentation/di.py) |

### 확장점이 어디인지도 코드가 정해 두었다

| 늘리고 싶은 것 | 고칠 곳 하나 |
|---|---|
| ai 채팅 도구 | `TOOLS` 목록 한 줄 (`kind`가 승인 게이트를, `credential`이 바인딩 필터를 결정한다) |
| ai agent 종류 | `PROFILES` 딕셔너리 한 줄. 그래프를 늘리지 않는다 |
| ai 실행 수단·저장소 교체 | `presentation/di.py` |
| server 도메인 | 모듈 폴더 하나 (4계층을 그 안에 갖춘다) |
| web API 훅 | 고치지 않는다. 계약을 고치고 `pnpm orval`로 재생성한다 |

## 설계 전제

- **프레임워크를 바깥에 둔다.** ai에서 LangGraph와 FastAPI는 둘 다 infrastructure이고 port(Protocol) 뒤에 숨는다. 그래야 그래프 엔진을 갈아도 use case가 안 바뀐다 — 이 레포에서 가장 값이 나가는 제약이라 CI가 검사한다.
- **승인 게이트는 실행 노드에 둔다.** 모델 바인딩 단계에 걸면 모델이 도구 이름을 지어내 부르는 경로로 우회된다. 바인딩과 실행이 **같은 집합**을 보게 유지한다.
- **server는 Service 간 호출을 막아 의존 그래프가 모듈 사이로 번지는 것을 막는다.** 공유가 필요하면 아래(`Handler`)로 내린다.
- **web은 계약에서 생성한 것을 진실로 삼는다.** 수기 구현은 생성이 불가능한 3개 operation(SSE 2개, 302 리다이렉트 1개)뿐이다.

## 미확인

| 무엇 | 지금 아는 것 | 어디를 봐야 하나 |
|---|---|---|
| server·web의 구조 규칙 강제 수단 | ai만 기계(import-linter)가 막고, 나머지는 문서와 리뷰다 | 각 레포 CI 설정 — server는 `spotlessCheck` + `build`, web은 워크플로 자체가 없다 |
| 채팅 프롬프트 길이의 상한 | ai가 도구 결과(`ToolMessage`)를 자르지 않아 대화가 길어지면 프롬프트가 계속 커진다는 것까지 | 실제 운영 대화의 턴 수·토큰 (Langfuse 계측) |
| `ANALYSIS_WORKERS` 적정값 | 동시 LLM 요청이 이 값의 3배까지 간다는 것(코드) | provider rate limit 실측 |
