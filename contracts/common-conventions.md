# 공통 인터페이스 규약

> 갱신일 **2026-11-14** · 기준: [specs/](specs/)의 계약 4개
> 파일 목록·동기화 방향·검증: [README.md](README.md)

세 서비스가 **모두** 지키는 규칙만 담는다. 한 경계에만 해당하는 것은 [server-web.md](server-web.md)·[server-ai.md](server-ai.md)에 있다.
**값과 필드는 여기 복사하지 않는다** — 형식이 궁금하면 계약 파일을 연다.

---

## 확인한 사실

### 1. 버전

버전은 **세 층**이고 서로 독립이다. 하나를 올린다고 나머지가 따라 오르지 않는다.

| 층 | 무엇 | 지금 값 | 바뀌면 |
|---|---|---|---|
| 경로 버전 | URL의 `/v1` | `v1` (public·internal 공통) | 호환 불가 변경. MVP1에서 올린 적 없다 |
| 문서 버전 | 각 계약 파일 `info.version` | 각 파일을 연다(값을 여기 옮기지 않는다) | 계약 파일을 고칠 때마다 |
| 스펙 버전 | OpenAPI/AsyncAPI 자체 | OpenAPI `3.0.1`(server 생성물) · `3.1.0`(ai 수기) · AsyncAPI `3.0.0`(둘 다) | 툴체인 교체 시 |

**server REST의 `3.0.1`은 선택이 아니라 생성기 산출값이다.** `restdocs-api-spec`이 그 버전으로 뱉는다. 수기 파일(`openapi3-ai.yml`)만 `3.1.0`을 쓴다 — 두 파일의 스펙 버전이 다른 것은 의도이며, 하나로 맞추려면 생성기를 바꿔야 한다.

### 2. 경로

```
/v1/**            public — 브라우저가 부른다. 쿠키 인증
/internal/v1/**   내부 — 서비스끼리만. 브라우저에 절대 노출하지 않는다
/internal/v2/**   내부 — 에이전트 조회용 v2 (같은 규칙)
/ws/transcriptions  STOMP 핸드셰이크 (버전 세그먼트 없음)
```

- **`/internal`은 양방향 대칭이다.** server가 ai에 거는 요청도, ai가 server에 거는 요청도 `/internal/**`이다. 방향은 경로가 아니라 **누가 호출자인가**로 갈린다.
- **public 스펙에 `/internal` 경로가 함께 들어 있다** — `openapi3-server.yml`은 server가 **받는** 모든 경로의 생성물이라 ai가 부르는 경로도 포함한다(개수는 [README.md](README.md) §1). web은 이 경로를 지운 사본으로 클라이언트를 만든다 → [README.md](README.md) §3.
- STOMP 목적지에는 `/v1`이 없다. 요청 prefix `/app`, 브로커 `/queue`, user prefix `/user`이며 버전은 AsyncAPI 문서 버전으로만 관리한다.

### 3. 식별자 — TSID와 **네 가지 예외**

**외부에 노출되는 도메인 식별자는 전부 13자리 TSID 문자열이다.** 패턴 `^[0-9A-HJKMNP-TV-Z]{13}$` (Crockford Base32 — `I`·`L`·`O`·`U` 없음). 숫자로 직렬화하지 않고 auto-increment 내부 id를 계약에 노출하지 않는다.

적용 대상: `workspaceId` `projectId` `noteId` `sessionId` `chatId` `analysisId` `approvalId` `invitationId` `notificationId`.

**예외가 넷 있고, 넷 다 이유가 다르다.**

| 예외 | 형식 | 누가 만드나 | 왜 TSID가 아닌가 |
|---|---|---|---|
| `replyId` (STOMP) | **UUID** | **브라우저** — connect SEND의 `reply-id` 헤더 | 서버가 발급하기 전에 구독 목적지가 필요하다. SUBSCRIBE가 connect보다 먼저 등록돼야 해서 client가 정한다 |
| `messageId` (SSE) | **uuid4 hex** | **heymoa-ai** — `message_start`에서 발급 | 도메인 엔티티가 아니라 **스트림 내부 id**다. server가 저장하는 메시지 row의 id와 별개이고, 계약도 `type: string`으로만 두었다(`chatId`와 달리 TSID 스키마를 `$ref`하지 않는다) |
| `toolCallId` (SSE) | 불투명 문자열 (`call_01` 등) | **heymoa-ai** — LLM 도구 호출 id | 마찬가지로 **스트림 내부**의 짝 맞추기 키다. server는 이 값으로 `tool_call_result`를 시작 이벤트에 귀속시키기만 한다 |
| `provider` (경로) | enum `LINEAR` `GITHUB` | 계약이 고정 | 식별자가 아니라 값 집합이다 |

**`messageId`와 `toolCallId`는 같은 이유로 예외다** — 둘 다 ai가 만들고 스트림이 끝나면 쓸모가 없다. 반대로 `approvalId`는 ai가 만들지만 server가 row로 영속화하고 web이 승인 API 경로에 실어 보내므로 **도메인 식별자이고 TSID여야 한다**(바로 아래).

**`approvalId`는 예외가 아니다 — ai가 발급하지만 13자 TSID여야 한다.** server는 이 모양을 검사하지 않고 그대로 저장해 승인 API 경로와 히스토리 응답에 싣는다. 지키는 쪽은 발급 주체인 ai이고, 계약이 명시로 못박아 두었다([asyncapi-web-server.yml](specs/asyncapi-web-server.yml) `ToolApprovalRequest.approvalId` · [asyncapi-server-ai.yml](specs/asyncapi-server-ai.yml) 규칙).

`toolCallId`가 시작 이벤트와 결과 이벤트에서 어긋나면 도구 이름이 `unknown`으로 남는다 — 실패하지 않고 기록만 상한다.

### 4. 인증 — 경계마다 다르고, 일부는 비어 있다

```mermaid
flowchart LR
    B["브라우저"] -->|"access_token / refresh_token<br/>HttpOnly 쿠키"| S["heymoa-server"]
    S -->|"검색 경로만 X-Internal-Token<br/>그 밖은 헤더 없음"| A["heymoa-ai"]
    A -->|"X-Internal-Token<br/>공유 시크릿"| F["/internal/** 필터"]
    F --> S
```

| 구간 | 방식 | 성격 |
|---|---|---|
| web → server REST·SSE | `access_token` / `refresh_token` **HttpOnly 쿠키** | `Authorization` 헤더를 쓰지 않는다 |
| web → server STOMP | 연결 티켓 `?ticket=`(`POST /v1/realtime/tickets` 가 발급, 수명 30초). 티켓이 없으면 `access_token` 쿠키(이행 경로) | 티켓이 있으면 쿠키를 읽지 않는다 — [asyncapi-web-server.yml](specs/asyncapi-web-server.yml) `servers.production` |
| ai → server `/internal/**` | `X-Internal-Token` 공유 시크릿 | 필터가 **경로 단위·기본 차단**이라 새 internal 경로가 자동 보호된다 (APP-122) |
| server → ai | 검색 경로만 `X-Internal-Token`, 그 밖(채팅·승인 재개·제목)은 **없음** | 그 밖은 네트워크 격리에 의존한다 → [server-ai.md](server-ai.md) §4 |

**공유 시크릿은 양쪽에 같은 값이어야 한다.** server와 ai 모두 환경변수 `INTERNAL_API_TOKEN`을 읽으며, 한쪽만 회전시키면 ai→server 호출이 전부 401이 되고 **분석 결과가 조용히 저장되지 않는다**.

### 5. 오류

**봉투가 경계마다 다르다.** 하나로 통일되어 있지 않으니 옮겨 쓸 때 변환이 필요하다.

| 경계 | 봉투 | 정본 |
|---|---|---|
| web ↔ server | `AppResponse` — `{success, data, error{code, message, details}}`. 실패도 이 형태이며 `success: false` | [openapi3-server.yml](specs/openapi3-server.yml) |
| server ↔ ai (REST) | `{code, message}` 단순 형태 | [openapi3-ai.yml](specs/openapi3-ai.yml) `ErrorResponse` |
| SSE 스트림 안 | 상태 코드가 아니라 **이벤트**로 알린다 (아래) | [asyncapi-web-server.yml](specs/asyncapi-web-server.yml) |

세 가지 규칙:

1. **사용자에게 보일 한국어 문구는 서버가 소유한다.** `error.message`가 그 문구이고, 클라이언트가 코드별 문구를 다시 만들면 서버가 바뀔 때 갈라진다. 코드로 분기할 때만 `error.code`를 본다. 언어는 요청의 `Accept-Language`로 고른다. `ko`·`en` 중 가중치가 높은 것을 쓰고, 그 밖의 언어거나 헤더가 없으면 한국어다. `details[].message`와 보안 필터가 내는 401·403도 같다.
2. **SSE 안에서는 상태 코드를 쓸 수 없다.** 헤더가 이미 나갔기 때문이다. 그래서 실패가 두 성격으로 갈린다 — 도구 실패는 `tool_call_result{status: error}`로 나가고 **스트림이 계속되며**, 치명 오류만 `error` 이벤트로 **스트림을 끝낸다**. 이 구분이 유일한 신호다.
3. **server → ai 채팅 시작·승인 재개의 응답 코드는 server가 이렇게 읽는다**(`AgentChatAiClient`). `2xx`는 접수. 재개의 `404`는 「멈춰 선 자리가 이 승인이 아니다」라 거절로 보고 claim을 되돌린다. 본문 `code`가 맞는 `429 CAPACITY`·`503 DRAINING`은 턴 시작 전 거절이라 같은 `turnId`로 다시 보낸다. 그 밖의 `4xx`는 `UPSTREAM_REJECTED`(같은 요청은 또 거절되니 화면이 「다시 시도」를 그리지 않는다), 나머지와 연결 실패는 `UPSTREAM_ERROR`다. 재개 불가 상황은 404로 표현한다.

### 6. 멱등성과 동시성

| 대상 | 키 · 장치 | 누가 지키나 |
|---|---|---|
| 분석 요청 | `requestId` — 큐 메시지(중복 수신이 정상)로 넘기고 ai가 본문을 되받는다 → [server-ai.md](server-ai.md) §7 | 양쪽 |
| 분석 요청 만료 | 1분마다 `analysis.request-timeout`(12분)을 넘긴 요청에 만료 시각만 적는다. 다시 보내지 않는다 | server 단독 |
| 도구 승인 | `PENDING → RESOLVING` **원자적 claim**. 이 전이에 성공한 요청만 ai를 호출한다 (더블 클릭·중계 중 만료 배제). 확정은 스트림의 `tool_approval_resolved`가 한다 | server |
| 승인 재개 | 이미 확정된 `approvalId` 재호출은 새 실행을 만들지 않는다. 대기 중이 아니면 404 | ai |

**"접수했다"와 "확정됐다"를 섞지 않는다.** 채팅 메시지·승인 API의 `202 {turnId}`는 *중계했다*는 뜻이다. 채팅의 확정은 server 가 ai 프레임(Valkey Stream)을 읽어 하는 턴 정산이고, 승인 확정은 스트림의 `tool_approval_resolved`다. 분석 결과의 확정은 별개로 ai 의 callback이다.

### 7. 비밀정보

- **`toolCredentials`는 요청 스코프 메모리에만 존재한다.** DB·파일·checkpoint·로그 저장 금지이며 server·ai 양쪽이 로그를 마스킹한다.
- ai는 이를 **LangGraph runtime context로만** 주입한다. graph state는 물론 **`configurable`도 금지** — 후자는 스칼라여도 checkpoint metadata로 복사돼 영속화된다.
- **장기 크리덴셜(OAuth refresh token)은 server에만 있다.** 암호화해 보관하고 요청마다 단기 access token만 발급해 넘긴다. 토큰 재발급 내부 API는 만들지 않았다 — 도구가 401을 받으면 그 호출만 실패로 처리하고, 다음 메시지 때 새 토큰이 가면 자연 복구된다.
- 계약 파일에는 **비밀값도 실제 도메인도 적지 않는다.** 예시 서버는 placeholder이고 운영값은 각 서비스의 환경변수다.

### 8. 시간과 SSE 종료

**짧은 쪽이 긴 쪽보다 먼저 끊으면 안 된다.**

| 상수 | 값 | 구간 | 깨지면 |
|---|---|---|---|
| server keepalive comment | **≤ 20초** (구현 10초) | server → web | 프록시 유휴 타임아웃이 승인 대기보다 먼저 브라우저 연결을 끊는다 |
| 턴 침묵 창 | **5분** — 스트림 꼬리와 턴 행이 둘 다 조용하면 `TURN_TIMEOUT` | server 워치독(1초 주기) | → [agent-chat-flow.md](agent-chat-flow.md) §3 |
| 턴 생존 창 | **60초** — heartbeat 를 지원하는 ai 이고 `agent-chat.turn-watchdog.heartbeat-enabled` 가 켜졌을 때만(기본 꺼짐) | server 워치독 | 같음 |
| 승인 대기 | **만료 없음** — 사람이 답하거나 「중지」할 때까지 | — | — |
| SSE 절대 상한 | **30분** | server → web emitter | 좀비 방지용 |
| 채팅 시작·승인 재개 connect·read timeout | **5초** | server → ai | ai는 도구 실행을 기다리지 말고 즉시 응답해야 한다 |

server와 ai 사이에는 열린 연결이 없다. ai는 Valkey Stream에 프레임을 쓰고 server가 200ms 간격으로 읽는다.

**종료 규약은 두 구간이 다르다.**

- **ai → Valkey Stream**: 반드시 `message_end`·`error`·`tool_approval_request` 중 하나로 끝난다(취소는 예외). 규칙의 정본은 [asyncapi-server-ai.yml](specs/asyncapi-server-ai.yml).
- **server → web**: 끊김은 정상 시나리오다. web은 `GET …/turns/{turnId}/events`를 커서로 다시 열어 잇고, 스트림이 사라졌으면(`410`) 히스토리를 다시 읽는다. 처리하지 않으면 화면이 영원히 로딩이다.
- 히스토리 저장(정산)은 턴이 끝날 때 한 번이고, 중지·실패면 부분 답을 저장한다 → [agent-chat-flow.md](agent-chat-flow.md) §3.

---

## 미결

여기부터는 확인한 사실이 아니라 **아직 정해지지 않은 것**이다.
전체 목록은 [README.md](README.md)가 소유하고, 여기서는 이 문서의 규약과 얽힌 것만 적는다.

1. **오류 봉투가 두 종류인 것이 의도인지 미확인**(§5) — web↔server는 `AppResponse`, server↔ai는
   `{code, message}`다. 내부 경계를 단순하게 둔 선택으로 보이나 근거가 문서화돼 있지 않다.
2. **검색 밖 `server → ai` 인증**(§4) → [server-ai.md](server-ai.md) 미결 1.

---

| 이어서 볼 것 | 어디 |
|---|---|
| web ↔ server 경계 상세 | [server-web.md](server-web.md) |
| server ↔ ai 경계 상세 | [server-ai.md](server-ai.md) |
| 계약 파일을 고치기 전에 · 지금 어긋난 것 | [README.md](README.md) |
| 스키마·필드·enum 값 | [specs/](specs/) |
