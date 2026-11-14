# 통신 계약 (contracts)

갱신: 2026-11-14

heymoa-web · heymoa-server · heymoa-ai가 분리 작업하기 위한 **스키마의 단일 출처**다.
`specs/`의 yml이 계약이고, 나머지 `.md`는 그 계약을 **어떻게 쓰고 어떻게 갱신하는가**를 적는다.
계약은 단계 폴더가 아니라 계약 파일 옆에 산다 — 단계가 끝나면 문서도 같이 얼어붙기 때문이다.

## 무엇을 찾나

| 찾는 것 | 어디 |
|---|---|
| 스키마·필드·enum 값 | **`specs/` 의 yml** (§1) |
| 인증·오류·식별자·멱등성·시간·SSE 종료 규약 | [common-conventions.md](common-conventions.md) |
| 경계별 사용법 | [server-web.md](server-web.md) · [server-ai.md](server-ai.md) · [server-agent.md](server-agent.md)(외부 에이전트 MCP) |
| 채팅 루프 시퀀스 | [agent-chat-flow.md](agent-chat-flow.md) |
| 승인 카드 예시 | `examples/approval-cards.json` (§1) |
| **계약을 고치기 전에** | §2 동기화 방향 · §3 무엇이 바뀌면 무엇을 하나 |

```
contracts/
├── README.md              ← 여기. 파일 지도 · 동기화 · 검증
├── common-conventions.md  세 서비스 공통 규약
├── server-web.md          web ↔ server 경계
├── server-ai.md           server ↔ ai 경계
├── server-agent.md        외부 에이전트 ↔ server MCP 경계 (원본은 server 코드의 도구 정의)
├── agent-chat-flow.md     채팅 루프 시퀀스 (계약 아님, 흐름 서술)
├── examples/
│   └── approval-cards.json  채팅 승인 카드 예시 — server·ai 시험이 읽는다
└── specs/                 ← 기계 판독 계약
    ├── openapi3-server.yml
    ├── openapi3-ai.yml
    ├── asyncapi-web-server.yml
    ├── asyncapi-web-server-stomp.yml
    └── asyncapi-server-ai.yml
```

`asyncapi-server-ai.yml`은 같은 폴더의 `asyncapi-web-server.yml`을 **파일명으로 `$ref`한다.**
둘을 떼어 놓으면 해석이 깨진다.

---

## 1. 파일 — owner · source · status

규모는 각 파일을 파싱해 센 값이다. 상태는 지금 상태만 적고, 언제 무엇이 바뀌었는지는 git log 에 맡긴다.

| 파일 | 경계 | owner | source (원본이 어디) | status | 규모 |
|---|---|---|---|---|---|
| [specs/openapi3-server.yml](specs/openapi3-server.yml) | web → server public REST + ai → server internal REST | heymoa-server | **빌드 생성물** — `restdocs-api-spec`이 `XxxControllerDocsTest`에서 생성 | 🟢 server dev, APP-1620 병합분의 생성물(squash 전 브랜치 `feature/app-1620-contract-followup` 에서 만듦). 아무도 부르지 않던 공개 경로 셋(관계·전사 증분·화자 일괄)이 빠지고, 응답의 담당 객체가 공유 스키마 `Assignee` 로, 세션 시작 응답이 `TranscriptionSessionResponse` 로 합쳐짐 | 174경로 (public 111 / internal 63 — v1 48·v2 15) · 207 operation · 218 schema · OpenAPI 3.0.1 |
| [specs/asyncapi-web-server.yml](specs/asyncapi-web-server.yml) | web ↔ server SSE (채팅 + 사용자 이벤트 `GET /v1/events`) | docs | **이 파일이 원본** — server 는 채팅 프레임을 변환 없이 흘려 자기 DTO 가 없다 | 🟢 구현 반영됨. `accessCookie`·`Tsid` 는 STOMP 파일과 같은 정의를 따로 둔다 | 2채널 · 2 operation · 채팅 메시지 11 · 사용자 이벤트 메시지 8 · 1서버 · AsyncAPI 3.0.0 · `info.version 6.0.0` |
| [specs/asyncapi-web-server-stomp.yml](specs/asyncapi-web-server-stomp.yml) | web ↔ server 전사·노트 토픽 (STOMP 1.2 over WebSocket) | heymoa-server | **미러** — `heymoa-server/asyncapi.yml` 의 바이트 사본. 손으로 고치지 않는다 | 🟢 server dev 의 `asyncapi.yml` 과 `diff` 가 비어 있다(§3 명령). `info.version` 은 내용이 바뀌어도 안 오른 적이 있어(APP-1546) 근거로 쓰지 않는다 | 6채널 · 6 operation · 전사 이벤트 9 · noteTopic 메시지 11 · 1서버 · AsyncAPI 3.0.0 |
| [specs/asyncapi-server-ai.yml](specs/asyncapi-server-ai.yml) | ai → server 채팅 프레임 (**Valkey Stream** `heymoa:turn:{turnId}`) | heymoa-ai | **수기 원본** — 이벤트 스키마는 web-server 파일을 `$ref` | 🟢 구현 반영됨 | 2채널(턴 프레임 · 취소) · 4 operation (프레임 send/receive, 취소 send/receive) · 이벤트 9종 전부 `$ref` · AsyncAPI 3.0.0 · `info.version 3.0.0` |
| [specs/openapi3-ai.yml](specs/openapi3-ai.yml) | server → ai 내부 REST + 분석 결과 callback | heymoa-ai | **수기 기록 — 원본은 ai 코드** (2.1절) | 🟢 ai `dev` `6c2b697a2` 의 `create_app(..., lab_routes=True).openapi()` 와 경로·응답 코드가 같다. 필드에는 차이가 남아 있다(미결 6). 코드에만 있는 `GET /health` 는 운영 헬스체크라 계약에 넣지 않는다 | 9경로 · 10 operation · OpenAPI 3.1.0 · `info.version 3.7.0` |
| [server-agent.md](server-agent.md) | 외부 에이전트 → server `/mcp` (MCP 도구) · OAuth 2.1 인가 서버(늘 켜짐) | heymoa-server | **server 코드의 도구 정의가 원본** — 에이전트는 `tools/list` 를 읽고, 이 문서는 요약이다([ADR-0024](../adr/0024-mcp-stateless-servlet.md)). OAuth 는 [ADR-0025](../adr/0025-agent-oauth-spring-authorization-server.md) | 🟢 server `dev` 도구 정의와 대조함 | 도구 17 · 쓰기 2(할 일만, 연결이 허용할 때) |
| [agent-chat-flow.md](agent-chat-flow.md) | web → server → ai 채팅 루프 | 공동 | **수기 서술** — 계약이 아니라 흐름·경계 규칙 요약 | 🟢 구현 반영됨 | 시퀀스 3종 + 경계 규칙 표 |
| `examples/approval-cards.json` | 채팅 `tool_approval_request.card` 예시 | heymoa-ai (카드 빌더) | **수기 예시** — `asyncapi-web-server.yml` 이 본문에서 가리킨다 | 🟢 ai 시험(`tests/unit/infrastructure/tools/test_approval_card_examples.py`)이 docs 에서 읽어 빌더 출력과 비교한다. server 사본 `core/src/testFixtures/resources/contracts/approval-cards.json` 은 바이트 동일. web 사본 `lib/chat/approval-cards.example.json` 도 바이트 동일 | 카드 20장 |
| `heymoa-web/openapi3.yml` (구현 레포) | web이 코드 생성에 쓰는 사본 | heymoa-web | **미러** — `openapi3-server.yml`에서 `scripts/sync-openapi.mjs` 가 만든다(§3) | 🟢 web 사본이 APP-1620 미러에서 `sync-openapi.mjs` 로 만든 것과 같다 | 111경로 · 137 operation · 146 schema |
| `heymoa-web/asyncapi.yml` · `heymoa-web/asyncapi-stomp.yml` (구현 레포) | web이 검증·목에 쓰는 사본 | heymoa-web | **미러** — 각각 `specs/asyncapi-web-server.yml`·`specs/asyncapi-web-server-stomp.yml` 의 바이트 복사(스크립트 없음, web 에서 `pnpm asyncapi:validate`) | 🟢 web 사본 둘이 원본과 바이트 같다 | 원본과 같다 |

**비동기 계약은 원본이 다른 두 파일로 나뉜다**(APP-1620). STOMP 파일은 server 원본의 바이트 사본이라
고치면 덮이고, SSE 파일은 docs 가 원본이라 여기서 고친다. 전에는 한 파일(합본) 안에서 구간마다 원본이
달라 미러 일치를 `diff` 로 확인할 수 없었고, 그래서 STOMP 미러가 낡은 것이 며칠 동안 드러나지 않았다.

**`openapi3-server.yml`이 두 경계를 함께 담는 것은 생성 구조상 불가피하다.** server가 *받는*
모든 경로의 생성물이라 ai가 부르는 `/internal/**` 경로도 포함된다. web은 이 경로와 그 경로만
쓰는 schema를 뺀 사본으로 클라이언트를 생성한다(§3).

**web은 어떤 계약도 원본으로 소유하지 않는다** — 전부 소비자다. web에서 계약을 고치고 싶으면
항상 상류(server 코드 또는 `asyncapi-web-server.yml`)로 올라간다.

---

## 2. 동기화 방향

```mermaid
flowchart TB
    SRC1["heymoa-server 코드<br/>ControllerDocsTest"] -->|"./gradlew clean openapi3<br/>+ OpenApi3Normalizer"| GEN1["build/api-spec/openapi3.yml"]
    GEN1 -->|"복사 (수동)"| C1["contracts/specs/openapi3-server.yml"]
    C1 -->|"node scripts/sync-openapi.mjs<br/>/internal·internalToken·미도달 schema 제거"| W1["heymoa-web/openapi3.yml"]
    W1 -->|"pnpm orval"| W2["web 생성 클라이언트 · MSW"]

    SRC2["heymoa-server/asyncapi.yml<br/>WebSocketDocsTest가 검증"] -->|"바이트 복사 (수동)"| C5["contracts/specs/asyncapi-web-server-stomp.yml"]
    C2["contracts/specs/asyncapi-web-server.yml<br/>SSE — 여기가 원본"] -->|"$ref"| C3["contracts/specs/asyncapi-server-ai.yml"]

    AI["heymoa-ai 코드<br/>create_app().openapi()"] -->|"대조해 수기 반영"| C4["contracts/specs/openapi3-ai.yml"]

    style C1 fill:#f5f5f5
    style W1 fill:#f5f5f5
    style C3 fill:#fff8e1
    style C4 fill:#fff8e1
```

한 줄로: **server 코드 → 생성 → contracts → web 사본 → web 생성 클라이언트.**
이 사슬 중간을 손으로 고치면 다음 생성에서 사라진다.

자동화된 구간은 gradle 안의 `openapi3 → normalizeOpenApi3` 와 web 의 `sync-openapi.mjs` 다.
사람이 하는 것은 docs 미러 복사, web 에서 스크립트 실행, `pnpm orval` 셋이다.

⚠️ **생성은 `./gradlew clean openapi3`이다.** `clean`을 빼면 `build/generated-snippets/`의 옛
스니펫이 섞여 **삭제된 경로가 계약에 되살아난다**(실제로 `meeting-pause`·`meeting-resume`가
되살아난 산출물이 나온 적이 있다). 복사 전에 경로 수를 §1 표와 대조한다.

---

## 2.1. 계약이 먼저인 경계와 구현이 먼저인 경계

**네 경계 중 셋은 구현이 먼저다.** `openapi3-server.yml`은 빌드 생성물이고
`asyncapi-web-server-stomp.yml`은 미러다. `openapi3-ai.yml`도 선언은 「계약이 먼저」였지만
`contracts/`의 변경은 늘 구현 → 계약 방향이었다. ai 경계의 모양이 구현 도중 크게 바뀌기
때문이다. 선언과 실제가 다르면 둘 다 신뢰를 잃으므로 **선언을 실제에 맞춘다.**

| 경계 | 방향 | 언제 계약을 고치나 |
|---|---|---|
| `openapi3-server.yml` | 구현 → 계약 | server PR 병합 **전**, 같은 흐름에서 생성물을 복사(병합 뒤에 하면 배포 창 동안 web 이 낡은 계약을 쓴다) |
| `asyncapi-web-server-stomp.yml` | 구현 → 계약 | server PR 병합 **전**, 같은 흐름에서 미러 갱신 |
| `asyncapi-web-server.yml` (SSE) | 계약 → 구현 | 이 파일이 원본 |
| **`openapi3-ai.yml`** | **구현 → 계약** | **아래 「얼리는 시점」** |

### 얼리는 시점 — 두 번째 소비자

계약을 먼저 쓰지 않는 대신 **언제 얼리는지**를 정한다. 그러지 않으면 web처럼 순수 소비자인 쪽이
영원히 움직이는 표적을 본다.

- ai ↔ server **내부 경계**는 구현 중 자유롭게 바꾼다. 이슈마다 계약을 미리 합의하지 않는다.
- 그 경계가 **web이 소비하는 public REST로 나가는 순간 얼린다.** 확정 시점은 두 번째 소비자가
  생기는 시점이다.
- 얼린 뒤의 변경은 계약을 먼저 고치고 소비자에게 알린다.

이슈 순서에도 같은 규칙이 걸린다. **AI 구현이 필요한 모양을 확정한 뒤 server 이슈의 spec을 쓴다.**
이슈마다 spec을 먼저 쓰는 규율은 그대로다. 바뀌는 것은 이슈 사이의 순서뿐이다.

---

## 3. 무엇이 바뀌면 무엇을 하나

| 바뀐 것 | 고칠 곳 | 그다음 | 잊으면 |
|---|---|---|---|
| server의 REST 시그니처·DTO | **server 코드** (계약 아님) | `./gradlew clean openapi3` → `specs/openapi3-server.yml` 복사 → web 사본 갱신 → `pnpm orval` | web 생성 훅이 낡은 채로 남는다 |
| **새 컨트롤러 매핑 추가** | server 코드 + **`XxxControllerDocsTest`** | 위와 같음 | **DocsTest를 안 붙이면 계약에서 조용히 빠진다** |
| `/internal` 경로 추가 | server 코드 | 위와 같음. web 사본에서는 스크립트가 뺀다 | — |
| 전사·노트 토픽 STOMP 메시지·목적지 | **`heymoa-server/asyncapi.yml`** (원본) | `*WebSocketDocsTest` 통과 → `specs/asyncapi-web-server-stomp.yml` 에 바이트 복사 | 미러가 갈라진다 |
| agent 채팅 SSE 이벤트 | **`specs/asyncapi-web-server.yml`** (원본) | 끝. `asyncapi-server-ai.yml`이 `$ref`하므로 자동 반영 | 두 구간 포맷이 갈라져 server 가 흘리는 `data` 가 깨진다 |
| ai 내부 REST 요청·응답 | **heymoa-ai 코드** | `create_app(..., lab_routes=True).openapi()` 와 대조해 `specs/openapi3-ai.yml` 에 옮긴다 | 계약과 구현이 갈라진다 |
| **server가 ai에 주는 응답 필드** | server 코드 → `specs/openapi3-server.yml` | **ai의 `infrastructure/server/schemas/`도 같은 PR에서** | 필드가 조용히 유실된다 — pydantic이 extra를 허용한다 |
| 승인 카드 모양 | ai 카드 빌더 | `examples/approval-cards.json` 과 server 사본을 같이 고친다 | ai 시험이 깨진다 |
| 사용자 이벤트 스트림(`GET /v1/events`) 이벤트 이름·필드 | server 코드(`UserEventHint`·`EventStreamRegistry`)와 **`specs/asyncapi-web-server.yml`** 의 `userEventStream` 을 같은 흐름에서 | web `lib/events/protocol.ts` | 계약이 실제와 갈라진다 — server 에 DocsTest 가 없어 자동으로 안 잡힌다 |
| 채팅 흐름의 경계 규칙 | **`agent-chat-flow.md`** | 필요하면 경계 문서도 | 규칙이 구두 전승으로 남는다 |
| 외부 에이전트 MCP 도구의 이름·입력·출력 | **server 코드** (도구 정의가 원본) | `server-agent.md` §2·§3 | 에이전트는 코드에서 바로 읽으므로 문서만 낡는다 |

**순서: docs 미러 병합 → server 병합.** server 의 `pr-flow` 와 같은 말이다. 미러는 squash 전 feature 브랜치의 생성물로 만들므로
상태 줄에는 dev SHA 대신 「server dev, APP-N 병합분」처럼 적는다.

**미러가 원본과 같은지 확인하기.** 둘 다 바이트 사본이라 `diff` 가 비어 있으면 같다. server 워크트리에서:

```bash
DOCS="$(dirname "$(git rev-parse --path-format=absolute --git-common-dir)")/../docs"
git -C "$DOCS" show origin/main:contracts/specs/openapi3-server.yml | diff - build/api-spec/openapi3.yml
git -C "$DOCS" show origin/main:contracts/specs/asyncapi-web-server-stomp.yml | diff - asyncapi.yml
```

**web 사본 만들기.** web 저장소에서 `node scripts/sync-openapi.mjs <docs 미러 openapi3-server.yml>` → `pnpm orval`.
입력은 워킹 트리가 아니라 `git show origin/main:contracts/specs/openapi3-server.yml` 로 읽은 것이다(워킹 트리는 남의 브랜치일 수 있다).
**사본에 남길지는 경로 접두사 `/internal` 하나로 정한다** — web 이 부르지 않는 운영자 전용 public 경로(`/v1/admin/**`·`/v1/billing/operator/**`)도 그대로 둔다.
스크립트가 `/internal` 경로, `internalToken` 보안 스키마, public 경로와 `components`의 비-스키마 절에서
`$ref`로 닿지 않는 schema(어느 경로에서도 안 닿는 고아 포함)를 지운다. 개수를 손으로 세지 않는다.

`OpenApi3Normalizer`는 `/internal`을 **지우지 않는다.** 오히려 `internalToken` 인증과 401 응답을
붙여 보존한다(`INTERNAL_PATH_PREFIX` 분기).

**계약을 바꿨으면 관련 repo PR과 Linear에 그 commit SHA를 남긴다.**

---

## 4. 검증

| 대상 | 검증 방법 | 자동인가 |
|---|---|---|
| `specs/openapi3-server.yml` | 생성 자체가 검증 — 코드에서 나오므로 코드와 어긋날 수 없다. `ExposedEnumContractTest`가 외부 노출 enum 값 집합을 고정. `OpenApi3Normalizer`가 같은 operation의 DocsTest 문구가 갈리면 생성을 멈춘다(아래) | 로컬 `build` |
| `specs/asyncapi-web-server-stomp.yml` | `heymoa-server`의 `*WebSocketDocsTest`가 **실제 DTO 직렬화**로 원본을 검증 | 로컬 `build` |
| `specs/asyncapi-web-server.yml` 사용자 이벤트 구간 | **스펙 문법 검증만.** server DocsTest 는 `/v1/events` 의 REST 쪽(상태 코드·헤더)만 본다. 이벤트 이름은 web `events.test.ts` 가 REST 설명 문장과 대조한다 | ⚠️ 수동 |
| `specs/asyncapi-web-server.yml` 채팅 SSE 구간 | **스펙 문법 검증만.** server가 passthrough라 자기 DTO가 없어 DocsTest로 검증할 수 없다 | ⚠️ 수동 |
| `specs/asyncapi-server-ai.yml` | 문법 검증 + `$ref` 해석 | ⚠️ 수동 |
| `specs/openapi3-ai.yml` | 문법 검증. ai 코드 openapi 와의 대조는 사람이 한다 | ⚠️ 수동 |
| `examples/approval-cards.json` | ai `test_approval_card_examples.py` 가 빌더 출력과 비교 | ai 시험 |
| `server-agent.md` ↔ server 도구 | server 의 `ProjectKnowledgeToolsApiTest`·`McpToolsIT` 가 도구를 실제 포트로 불러 결과 모양을 본다. 문서와의 일치는 사람이 지킨다 | ⚠️ 문서는 수동 |
| `heymoa-web/openapi3.yml` | `pnpm orval` 통과 + `lib/api/openapi-contract.test.ts` | 로컬 vitest |
| `specs/*` ↔ heymoa-ai 구현 | `heymoa-ai/tests/`의 계약 대조 | `REQUIRE_CONTRACT_TESTS=1`일 때만. 아니면 skip |

```bash
npx --yes @asyncapi/cli validate specs/asyncapi-web-server.yml
npx --yes @asyncapi/cli validate specs/asyncapi-web-server-stomp.yml
```

**검증 강도가 파일마다 다르다.** 생성물 둘(REST·전사 STOMP)은 코드가 곧 검증이고, 채팅 SSE
3파일은 문법 검증뿐이다. 이 구간이 계약과 구현이 갈라질 수 있는 지점이다.

**같은 operation의 DocsTest 문구가 갈리면 생성이 멈춘다.** `restdocs-api-spec`은 같은 path·method를
문서화하는 resource들을 병합할 때 어느 문구가 살아남는지를 snippet 열거 순서로 정하고, 그 순서에는
보장이 없다. 그래서 `OpenApi3Normalizer`가 같은 operation의 resource끼리 tag·summary·description이
다르면 위반 operation과 identifier를 짚어 `IllegalStateException`으로 생성을 끊는다
(`requireConsistentOperationDocs`). 조용히 하나를 고르지 않는 것은 문구가 갈렸다는 것 자체가
server의 「같은 operation의 모든 테스트에서 tag·summary·description을 동일하게 유지한다」 규칙
위반이기 때문이다. 맞추는 법은 문구를 테스트 파일의 공유 `private val`로 두고 성공·오류 테스트가
같이 쓰는 것이다(heymoa-server `support/docs/AGENTS.md`).

**CI 가 계약 게이트 구실을 하는지는 저장소 변수에 달렸다.** `heymoa-server` 의 `ci.yml` 은 PR 과
`dev`·`main` push 에 돌지만 시험(`build`)은 저장소 변수 `CI_TESTS` 가 `true` 일 때만 돌고, 아니면
`bootJar` 만 돈다(미결 7). `heymoa-web` 의 워크플로는 수동 실행 데스크톱 빌드(`desktop-artifacts.yml`)뿐이고,
`heymoa-ai` 의 `image.yml`·`deploy.yml` 은 시험을 돌리지 않는다.

---

## 5. 소비자 — 누가 이 파일을 읽나

| 파일 | heymoa-web | heymoa-server | heymoa-ai |
|---|---|---|---|
| `specs/openapi3-server.yml` | **코드 생성**(사본 경유) — 훅·모델·MSW | 생성 주체 | 내부 조회 응답 모델(`infrastructure/server/schemas/`)·v1·v2 내부 조회 |
| `specs/asyncapi-web-server.yml` | 수기 zod 프로토콜·MSW 시나리오(사본 `heymoa-web/asyncapi.yml` 경유) | 채팅 SSE passthrough · 사용자 이벤트 생산 | 이벤트 스키마의 실질 정본 (`$ref` 대상) |
| `specs/asyncapi-web-server-stomp.yml` | 수기 zod 프로토콜·MSW 시나리오(사본 `heymoa-web/asyncapi-stomp.yml` 경유) | 원본 소유(`asyncapi.yml`) | — |
| `specs/asyncapi-server-ai.yml` | — | 스트림 소비 규약 | **스트림 생산 규약** |
| `specs/openapi3-ai.yml` | — | 호출 시그니처·타임아웃 | 원본은 ai 코드 — 이 파일은 그 기록 |
| `examples/approval-cards.json` | 사본(`lib/chat/approval-cards.example.json`) | 시험 사본(`core/src/testFixtures/…`) | 카드 빌더 시험 |
| `agent-chat-flow.md` | 승인 UX·게이트 판정 | 정산·재검증 규칙 | profile 선택·interrupt 규칙 |

---

## 미결

자세한 내용은 링크한 문서가 진다. 여기서는 목록만 둔다.

1. **검색 밖 `server → ai` 경로의 인증을 언제 켤지** → [server-ai.md](server-ai.md) §4·미결 1.
2. **채팅 SSE 구간에 계약↔구현 자동 검증이 없다.** passthrough 구조상 server에 DTO가 없어
   생성·검증 모두 불가능하다. 세 서비스 중 어느 쪽이 이 구간의 회귀를 막을지 정해져 있지 않다.
3. **오류 봉투가 두 종류인 것이 의도인지** → [common-conventions.md](common-conventions.md) 미결 1.
4. **`ANALYSIS_WORKERS`와 provider rate limit의 관계** → [server-ai.md](server-ai.md) 미결 2.
5. **사용자 이벤트 스트림 구간에 계약↔구현 자동 검증이 없다.** 채널은 `asyncapi-web-server.yml` 의 `userEventStream`
   이 원본이고(APP-1618), server 에는 이 이벤트를 직렬화로 검증하는 시험이 없다. 미결 2 와 같은 처지다.
6. **`openapi3-ai.yml` 이 손으로 쓰인다.** ai 는 앱을 띄우지 않고 `create_app(..., lab_routes=True).openapi()`
   로 openapi 를 낼 수 있다. 생성·대조 스크립트를 ai 에 두면 방향이 server 와 같아진다. 그 전까지
   남는 필드 차이: 채팅 접수 응답 `heartbeatSupported` 는 ai 에서 필수인데 계약에서는 선택이고(구 AI 의 빈 202 를
   읽으려는 server 쪽 선택), ai 는 검색 `limit`·채팅 `requestedAt` 에 명시적 `null` 을 받지만 계약은 허용하지 않는다.
   또 3.1.0 문서인데 `heartbeatToken` 에 3.0 키워드 `nullable: true` 를 쓴다.
7. **server CI 는 시험을 돌리지 않는다**(§4). 2026-11-14 에 저장소 변수가 0개임을 확인했다(`CI_TESTS` 없음, 조직 변수는
   권한이 없어 못 봤다). 그래서 `ExposedEnumContractTest`·`*WebSocketDocsTest`·Normalizer 가드는 PR 에서 돌지 않고 로컬 `build` 만 지킨다.
8. **server 쪽에 남은 정리 대상.** 어느 경로도 참조하지 않는 고아 schema `DropReason` 이 생성물에 있다(`proposal-schemas.yml`
   픽스처가 심는다). `AgentTokenAuthenticationFilter` KDoc 이 OAuth 플래그 시절 문구이고
   `resourceMetadataUrl` 이 아직 nullable 이다.
