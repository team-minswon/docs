# MVP1 아키텍처 — 랜딩

> **갱신일:** 2026-07-26
> 이 문서는 **어디를 읽어야 하는지**를 알려주는 지도다. 사실의 정본은 아래 표가 가리키는 문서들이 각자 하나씩 소유한다.
> 여기에 상세를 다시 쓰지 않는다 — 같은 사실이 두 곳에 있으면 반드시 갈라진다.

## 기준 커밋

이 폴더 전체의 영구 링크가 고정된 커밋이다. 코드가 달라졌으면 **해당 문서의 기준 커밋부터** 갱신한다.

| 대상 | 커밋 | 브랜치 |
|---|---|---|
| heymoa-web | [`87e0834`](https://github.com/team-minswon/heymoa-web/tree/87e08347a31496c14fcd4f389b6841414b1c4ec6) | `dev` |
| heymoa-server | [`bf192cc`](https://github.com/team-minswon/heymoa-server/tree/bf192ccebaa1f31f1a7f4f6f76c7fc98b323900f) | `dev` |
| heymoa-ai | [`60ee59a`](https://github.com/team-minswon/heymoa-ai/tree/60ee59a2717c959075bc33a65e054f92b5a275fc) | `dev` |
| heymoa-infra | [`0c6f7b0`](https://github.com/team-minswon/heymoa-infra/tree/0c6f7b05aa88721a30ef0f0180e62b7f4b3e16e4) | `main` |

## 서비스 책임

| | heymoa-web | heymoa-server | heymoa-ai |
|---|---|---|---|
| 성격 | 유일한 **사용자 접점** | 유일한 **public edge** | **내부 전용** |
| 스택 | Next.js 16 · React 19 | Kotlin · Spring Boot 3.5 | FastAPI · LangGraph |
| 소유 | 화면, 브라우저 능력(마이크→PCM16), 실시간 표현 계층 | 도메인 영속 상태 전부, 인증, 잡 수명주기, 세션 레지스트리 | LLM 추론, 분석 파이프라인, agent 루프, 도구 실행 |
| 영속 저장소 | 없음 | `heymoa` (원본) | `heymoa_ai` (파생) |
| 인증·CORS | 없음 | **소유** | 없음 |
| 상세 | [web/](web/README.md) | [server/](server/README.md) | [ai/](ai/README.md) |

## 전체 구성

```mermaid
flowchart LR
    U(["사용자"]) --> WEB["heymoa-web<br/>Next.js"]
    WEB -->|"① REST /v1/**<br/>② STOMP 전사<br/>③ SSE 채팅"| SRV["heymoa-server<br/>public edge"]
    SRV -->|"④ 내부 REST · 인증 없음"| AI["heymoa-ai<br/>내부 전용"]
    AI -->|"⑤ callback · 컨텍스트 pull<br/>X-Internal-Token"| SRV
    SRV --> DB1[("heymoa<br/>원본")]
    AI --> DB2[("heymoa_ai<br/>파생")]
    DB1 x--x|"cross-db 쿼리 금지"| DB2
    SRV -.-> EXT1["ElevenLabs · Google<br/>Linear · GitHub"]
    AI -.-> EXT2["OpenAI · Langfuse"]
```

경계 다섯의 프로토콜·인증은 [architecture/system-architecture.md](architecture/system-architecture.md), 각 경계를 **어떻게 쓰는가**는 [interfaces/](interfaces/INDEX.md)가 소유한다.

## 무엇을 어디서 읽나

### 구조 — [architecture/](architecture/INDEX.md)

| 문서 | 정본으로 갖는 것 | 이럴 때 |
|---|---|---|
| [system-architecture.md](architecture/system-architecture.md) | C4 경계 — 컨테이너 4개, 외부 시스템, 경계별 프로토콜·인증 | 무엇이 있고 무엇과 붙어 있나 |
| [aws-architecture.md](architecture/aws-architecture.md) | Terraform으로 확인된 AWS 리소스, 코드로 확인 안 되는 배포 경로 | 어디에 떠 있나 / 배포 건드리기 전에 |
| [application-architecture.md](architecture/application-architecture.md) | 세 서비스 모듈 구성과 의존 방향 규칙, 그 규칙을 강제하는 장치 | 코드를 어디에 넣나 |
| [information-architecture.md](architecture/information-architecture.md) | workspace > project > note 계층, URL, 챗봇 2종의 탐색 위치, 권한 | 무엇이 무엇 안에 있나 |
| [data-architecture.md](architecture/data-architecture.md) | 데이터 소유권, DB 분리, 서비스 간 데이터 흐름(push·pull) | 누가 원본을 갖나 |

### 계약을 어떻게 쓰나 — [interfaces/](interfaces/INDEX.md)

| 문서 | 정본으로 갖는 것 | 이럴 때 |
|---|---|---|
| [common-conventions.md](interfaces/common-conventions.md) | 버전·경로·식별자·인증·오류·멱등성·비밀정보·SSE 종료 — 세 서비스 공통 | 새 엔드포인트·이벤트 설계할 때 **먼저** |
| [server-web.md](interfaces/server-web.md) | REST·STOMP·SSE 세 프로토콜의 방향과 선택 기준, web 생성물 경계 | 어느 프로토콜에 무엇을 얹을지 |
| [server-ai.md](interfaces/server-ai.md) | 분석 202+callback, 채팅 SSE passthrough, 컨텍스트 pull, 인증 비대칭 | 내부 요청이 어떻게 도는지 |
| [api-registry.md](interfaces/api-registry.md) | 계약 파일 5개의 owner·source·mirror·검증·소비자 | 계약을 **고치기 전에 항상** |

### 스키마 정본 — [contracts/](contracts/INDEX.md)

OpenAPI·AsyncAPI 4개 파일과 채팅 흐름 서술. **값과 필드의 정본이며, 원본·미러 방향은 [contracts/README.md](contracts/README.md)를 먼저 본다** — 미러를 손으로 고치면 다음 생성에서 덮인다.

### 그 밖

| 찾는 것 | 어디로 |
|---|---|
| 서비스 하나의 책임·모듈·입출력 요약 | [ai/](ai/INDEX.md) · [server/](server/INDEX.md) · [web/](web/INDEX.md) |
| 이슈 단위 판단 기록 (Linear Issue별 spec/plan) | [decision/](decision/INDEX.md) |
| 계약 설계의 근거 | [superpowers/specs/2026-07-21-heymoa-service-contracts-design.md](../../superpowers/specs/2026-07-21-heymoa-service-contracts-design.md) |
| 제품 기획 v2 (오프라인 회의 중심) | [superpowers/specs/2026-07-22-offline-meeting-product-design.md](../../superpowers/specs/2026-07-22-offline-meeting-product-design.md) |
| 요구사항·도메인 규칙·권한 | [pm/2-product/](../../pm/2-product/INDEX.md) |
| MVP1에서 무엇이 만들어졌나 | [pm/6-sprints/mvp-1-baseline.md](../../pm/6-sprints/mvp-1-baseline.md) |

## 핵심 공통 원칙

이 여섯 줄이 나머지 문서 전체를 관통한다. **각 줄의 근거와 예외는 링크한 문서가 소유한다** — 여기서는 무엇이 있는지만 알린다.

1. **브라우저는 heymoa-ai에 절대 직접 닿지 않는다.** heymoa-server가 유일한 public edge이므로 ai는 auth도 CORS도 갖지 않는다. → [system-architecture.md](architecture/system-architecture.md)
2. **진실의 원본은 server, 나머지는 파생이다.** `heymoa_ai`가 통째로 사라져도 `heymoa` 데이터로 재구성 가능해야 하고, 그래서 **cross-database 쿼리를 금지**한다. → [data-architecture.md](architecture/data-architecture.md)
3. **server는 채팅 SSE를 변환하지 않는다(passthrough).** 그래서 web 구간과 ai 구간의 이벤트 포맷이 같고, 이벤트 정의의 단일 출처는 `asyncapi-web-server.yml` 하나다. → [server-ai.md](interfaces/server-ai.md) · [api-registry.md](interfaces/api-registry.md)
4. **비동기는 브로커 없이 DB row + HTTP callback으로 한다.** 분석은 202 접수 후 callback이고, 멱등성 키는 `analysisId`, 재시도·워치독은 server가 소유한다. → [server-ai.md](interfaces/server-ai.md)
5. **인증은 경계마다 다르고 한 곳은 비어 있다.** web→server는 HttpOnly 쿠키, ai→server는 `X-Internal-Token`, **server→ai는 없다**(네트워크 격리에 의존). → [common-conventions.md](interfaces/common-conventions.md)
6. **장기 크리덴셜은 server에만 있다.** ai로는 요청마다 단기 토큰만 넘기고, 그 토큰은 요청 스코프 메모리에만 둔다 — DB·checkpoint·로그 금지. → [common-conventions.md](interfaces/common-conventions.md)

## 미결

**이 문서는 미결을 소유하지 않는다.** 각 문서의 "미결"·"미확인" 절이 근거와 함께 갖고 있고, 저장소 전체 원장은 [pm/2-product/open-issues.md](../../pm/2-product/open-issues.md)다.

| 어디를 봐야 하나 | 무엇이 걸려 있나 |
|---|---|
| [common-conventions.md](interfaces/common-conventions.md) | `server → ai` 인증 공백 · `chatKind` 미전송 · keepalive 표기 불일치 · 오류 봉투 2종 |
| [api-registry.md](interfaces/api-registry.md) | `agent-chat-flow.md` 내부 표기 엇갈림 · 채팅 SSE 자동 검증 부재 · `/internal` 제거 수작업 |
| [server-ai.md](interfaces/server-ai.md) | 인증 비대칭의 의도 여부 · `ANALYSIS_WORKERS` 대 rate limit 미측정 · 운영 base-url 미확인 |
| [system-architecture.md](architecture/system-architecture.md) | 네트워크 격리 수단 · ai 운영 주소 · **분석 완료 push 채널이 설계와 다름** |
| [data-architecture.md](architecture/data-architecture.md) | 두 database의 실제 인스턴스 · 임베딩 재적재 경로 · 파생 데이터 보존 기간 |
| [aws-architecture.md](architecture/aws-architecture.md) | 저장소에 없는 배포 경로 (web 빌드·배포 주체, ai 운영 형상) |

---

> 이 폴더의 파일 목록은 [INDEX.md](INDEX.md). 문서를 추가·이동하면 **같은 커밋에서** INDEX를 고친다 — 규칙은 [AGENTS.md](../../AGENTS.md).
