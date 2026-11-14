# web ↔ server 인터페이스

> 갱신일 **2026-11-14** · 기준: [openapi3-server.yml](specs/openapi3-server.yml) · [asyncapi-web-server.yml](specs/asyncapi-web-server.yml) · [asyncapi-web-server-stomp.yml](specs/asyncapi-web-server-stomp.yml)
> 공통 규칙(인증·오류·식별자·시간)은 [common-conventions.md](common-conventions.md)에 있다. 여기서 반복하지 않는다.
> 스키마·필드·enum 값은 위 계약 파일이 정본이다. **이 문서는 방향과 경계만 적는다.**

---

## 확인한 사실

### 1. 프로토콜 셋 — 방향과 선택 기준

```mermaid
flowchart LR
    subgraph W["heymoa-web (브라우저)"]
        direction TB
        G["orval 생성 훅<br/>lib/api/generated/**"]
        H["수기 transport<br/>sse.ts · socket.ts"]
    end
    S["heymoa-server<br/>유일한 public edge"]

    G -->|"① REST /v1/** — 요청·응답 1:1"| S
    H -->|"② STOMP /ws/transcriptions — 양방향 지속"| S
    S -->|"② 전사 event (user queue)"| H
    S -->|"③ SSE — GET 응답이 text/event-stream"| H
```

| # | 프로토콜 | 방향 | 무엇에 쓰나 | 왜 이것이어야 하나 |
|---|---|---|---|---|
| ① | REST `/v1/**` | web → server (응답 1건) | 상태 조회·변경 전부 | 기본값. 계약에서 클라이언트를 **생성**할 수 있는 유일한 구간이다 |
| ② | STOMP over WebSocket | **양방향 지속** | 실시간 전사 + 노트 토픽 | 오디오를 지속해서 올리고, 서버는 노트 멤버에게 실시간 변경 신호를 fanout한다 |
| ③ | SSE (GET) | server → web (단방향 스트림) | 채팅 턴 스트림 `GET …/turns/{turnId}/events` · 사용자 이벤트 스트림 `GET /v1/events` | 채팅 답은 토큰 단위로 길게 흐르고, 사용자 이벤트는 「무엇이 바뀌었는지」만 알려 web이 해당 REST를 다시 읽게 한다. 명령(메시지 보내기 등)은 REST `202`다 |

**셋은 서로 대체하지 않는다.** 새 기능이 어디에 붙을지는 "요청 하나에 응답 하나인가 / 클라이언트가 계속 보내는가 / 서버가 계속 보내는가"로 갈린다.

### 2. ① REST

- **규모:** 계약 정본과 web 사본의 경로·operation·schema 수는 [README.md](README.md) §1 표가 진다. web이 쓰는 표면은 `/internal/**`과 그 경로만 쓰는 schema를 뺀 것이다.
- **인증:** REST·SSE 는 같은 HttpOnly 쿠키(`access_token`)를 탄다. STOMP 는 연결 직전 `POST /v1/realtime/tickets` 로 받은 연결 티켓(수명 30초)을 `?ticket=` 에 붙이고, 티켓이 없으면 같은 쿠키로 인증한다(이행 경로). web은 401을 받으면 `/v1/auth/refresh` 후 **1회만** 재시도하고, SSR 경로는 렌더 전에 미들웨어가 갱신한다.
- **봉투:** 성공·실패 모두 `AppResponse`. 값은 계약 파일이 정본이다.

#### 회의 상태·시간 snapshot

`GET /v1/projects/{projectId}/notes`의 목록 항목과 `GET /v1/notes/{noteId}` 상세는 같은 서버 계산 필드 세트를 준다.

| 필드 | 의미 |
|---|---|
| `meetingStatus` | 서버 권위 네 상태 `NOT_STARTED → IN_PROGRESS ⇄ PAUSED → ENDED` |
| `meetingStartedAt` | 최초 ACTIVE 전사 세션 시작 시각. 한 번도 ACTIVE가 아니면 `null` |
| `recordedDurationMs` | 회의 축의 끝(ms). 시작한 세션마다 원점 + 길이 중 가장 늦은 자리이고 열린 세션은 원점까지만 센다(정의는 계약 description) |
| `activeSessionStartedAt` | 현재 ACTIVE 세션 시작 시각. READY 또는 활성 세션이 없으면 `null` |

web은 상태를 로컬 녹음 객체나 경과 시간으로 추론하지 않는다. 녹음 시계는 `recordedDurationMs`
위에 `activeSessionStartedAt`부터 잰다. READY 연결 대기에는 `meetingStatus=IN_PROGRESS`여도
`activeSessionStartedAt=null`일 수 있고, 그때는 시계를 멈춘다. PAUSED·ENDED도 값을 그대로 표시한다.

### 3. ② STOMP — 전사 + 노트 토픽

| 항목 | 값 |
|---|---|
| 핸드셰이크 | `/ws/transcriptions` (버전 세그먼트 없음) |
| prefix | 요청 `/app` · 브로커 `/queue` · user `/user` |
| 이벤트 목적지 | `/user/queue/transcription-sessions/{replyId}/events` |
| 명령 3종 | connect · audio(PCM 바이너리) · stop |
| 이벤트 9종 | connected · reattach · superseded · partial · final · **ack** · **capture_state** · completed · error |

경계상 중요한 셋:

- **`{replyId}`는 브라우저가 만든 UUID다.** 서버 발급 id가 아니므로 **SUBSCRIBE가 connect보다 먼저** 등록돼야 한다. 순서가 뒤집히면 이벤트가 갈 곳이 없다.
- **STOMP session별 queue를 쓴다.** 같은 사용자의 다른 탭 연결과 이벤트가 섞이지 않게 하기 위함이다.
- **`completed`와 `error`는 terminal이다.** 둘 중 정확히 하나만, 최대 한 번 온다. 받으면 client는 연결을 deactivate한다.
- **`commit`이 사라졌다 (PRO-31).** 브라우저가 확정 시점을 정하지 않는다 — 업체가 `<end>`를
  스스로 내고 서버가 그것으로 발화를 가른다. 종료는 `stop` 하나다.
- **`ack`는 「내구 저장했다」는 뜻이다.** 보낸 것이 아니라 **S3에 올라간** 마지막 `chunkSeq`를
  돌려준다. 브라우저는 그 번호까지를 재전송 버퍼에서 지운다 — ACK 전에 지우면 유일한 사본이
  사라진다.
- **`partial`의 본문은 두 토막이다.** `confirmedText`(업체가 확정, 안 바뀐다) + `pendingText`
  (다음 snapshot이 통째로 갈아치운다). 이어 붙이면 곧 예전의 `text` 하나다. 경계를 실어야
  화면이 한 줄 안에서 굳은 글자와 흔들리는 글자를 다른 농도로 그릴 수 있다 — 합쳐 보내던
  동안에는 이미 굳은 앞부분까지 옅게 나갔다. 자를 위치를 정수로 싣지 않는 이유는 인덱스가
  한 칸만 어긋나도 한글 음절을 가르기 때문이다. 노트 토픽의 `transcript.partial`도 같다.

오디오 인코딩 파라미터(샘플레이트·배치 길이·백로그 상한)는 계약이 고정한 값이 아니라 **web 클라이언트가 소유**한다 → `heymoa-web` repo 의 `docs/`.

노트 멤버 fanout은 `/topic/notes/{noteId}` 한 채널을 쓴다. 합본의 채널·operation 수는
[README.md](README.md) §1 표에 있다.
`meeting.started`·`meeting.ended`·`recording.started`·`recording.stopped` payload는 위 표의 네 필드
(`meetingStatus`·`meetingStartedAt`·`recordedDurationMs`·`activeSessionStartedAt`)를 함께 싣는다.
web은 네 필드가 다 있으면 노트 상세·목록 캐시에 바로 반영하고, 빠진 프레임(옛 server)이면 REST를
다시 읽는다(`lib/notes/note-lifecycle-cache.ts`). `meeting.started`·`meeting.ended`는 이벤트에 없는
시작자·`updatedAt`·종료 시각 때문에 반영 뒤에도 REST를 다시 읽는다. 종료된 회의를 되살리거나 더 오래된 녹음 길이로
되감는 늦은 프레임은 무시한다. 재연결 catch-up도 노트 상세를 다시 읽는다. 별도 pause/resume REST나
`meeting.paused` 이벤트는 없다.

### 4. ③ SSE — agent 채팅

**공유 챗봇은 없어졌다 (PRO-40).** 각자 자기 대화를 쓰므로 남의 스트림을 볼 사람이 없고, 관전자·입력 잠금·`meetingStatus` 게이트가 함께 사라졌다. 대화는 노트가 아니라 **워크스페이스 아래**에 산다.

| | 무엇 |
|---|---|
| 대화 만들기·목록 | `POST` · `GET /v1/workspaces/{workspaceId}/agent-chats` |
| 메시지 보내기 | `POST /v1/agent-chats/{chatId}/messages` → `202 {turnId}` |
| 턴 스트림 | `GET /v1/agent-chats/{chatId}/turns/{turnId}/events` — 처음 열 때도, 끊긴 뒤 커서로 이을 때도 이것이다 |
| 턴 중지 | `POST /v1/agent-chats/{chatId}/turns/{turnId}/cancel` |
| 도구 승인 | `POST /v1/agent-chats/{chatId}/approvals/{approvalId}/resolve` |

- **이벤트는 11종이다** — `message_start` `token` `thinking_delta` `tool_call_start` `tool_approval_request` `tool_approval_resolved` `tool_call_result` `message_end` `error` `turn_failed` `turn_cancelled`. 앞의 아홉은 heymoa-ai가 만들고 server는 `data`를 변환 없이 흘린다. `turn_failed`·`turn_cancelled`는 server가 낸다 → [agent-chat-flow.md](agent-chat-flow.md).
- **끊긴 스트림은 `GET .../events`로 잇는다.** 재연결이 새 턴을 만들지 않는다 — 커서 뒤부터 같은 프레임이 이어진다.
- **승인 API의 `202`는 확정이 아니다.** 확정의 단일 출처는 스트림의 `tool_approval_resolved`다.
- 종료 규약과 keepalive는 [common-conventions.md §8](common-conventions.md#8-시간과-sse-종료)에 있다. **web은 끊김을 반드시 처리해야 한다** — 이 구간에서는 정상 시나리오다.

### 5. web 생성물 경계 — 무엇이 생성되고 무엇이 수기인가

```mermaid
flowchart TB
    C["contracts/specs/openapi3-server.yml"] -->|"scripts/sync-openapi.mjs<br/>/internal · internalToken · 미도달 schema 제거"| M["heymoa-web/openapi3.yml"]
    M -->|"pnpm orval"| GEN["lib/api/generated/**<br/>훅 · 모델 · MSW · faker"]
    A["contracts/specs/asyncapi-web-server.yml<br/>asyncapi-web-server-stomp.yml"] -.->|"코드 생성 없음<br/>수기 구현이 계약을 따른다"| HAND["lib/api/sse.ts<br/>lib/transcription/**"]
    GEN --> USE["화면"]
    HAND --> USE
```

**규칙 셋:**

1. **`lib/api/generated/**`는 손으로 고치지 않는다.** 바꿔야 하면 계약이나 생성 설정을 고치고 다시 생성한다.
2. **AsyncAPI는 코드를 생성하지 않는다.** 검증에만 쓰고, 프로토콜 파싱은 수기 zod 스키마가 구현한다. 계약과 구현이 갈라질 수 있는 유일한 지점이라 파싱 실패를 에러로 다룬다.
3. **미러를 손으로 고치지 않는다.** web의 `openapi3.yml`은 계약 정본에서 `/internal/**`을 지운 사본이다. 만드는 방법은 [README.md](README.md) §3(`scripts/sync-openapi.mjs`).

**생성 훅이 있어도 쓸 수 없는 operation이 셋 있다.** 계약 자체의 성질 때문이며, 계약이 바뀌지 않는 한 사라지지 않는다.

| operation | 생성은 되는가 | 왜 못 쓰나 | 대신 |
|---|---|---|---|
| `GET /v1/agent-chats/{chatId}/turns/{turnId}/events` | 됨 | 응답이 `text/event-stream`인데 생성 클라이언트가 본문을 한 덩어리로 읽는다 | 수기 SSE 리더 |
| `GET /v1/events` | 됨 | 위와 같음 | 수기 SSE 리더 |
| `GET /v1/workspaces/{workspaceId}/integrations/{provider}/authorize` | 됨 | **302 리다이렉트** — 본문이 HTML이라 JSON 파싱이 깨진다. 실제 서버도 외부 제공자로 브라우저를 보낸다 | 브라우저 최상위 이동 |

**네이티브 `EventSource`를 안 쓰는 이유는 401 refresh다** — 상태 코드를 볼 수 없어 「401 → refresh → 재시도」를 끼울 자리가 없다(`lib/api/sse.ts`). 그래서 수기 리더는 fetch로 읽고, 이어받을 자리는 `Last-Event-ID` 헤더가 아니라 URL의 `?after=`다.

### 6. 계약이 web 화면에 강제하는 것

계약의 응답 형태가 **화면 구조를 정하는** 지점들이다. 값이 아니라 관계라서 여기 적는다.

| 계약 사실 | 화면에 강제되는 것 |
|---|---|
| 최신 분석 조회가 `404`를 낸다 | 404 = "아직 분석 전"이지 오류가 아니다. 빈 상태로 그린다 |
| 대화 목록이 빈 배열을 낸다 | 빈 배열 = 아직 대화 없음이지 오류가 아니다 |
| 미연동 provider도 목록에 온다 | "연결하기" 버튼의 근거가 목록 자체다 |
| 알림은 초대가 취소돼도 남고 상태만 바뀐다 | PENDING이 아닌 알림은 버튼 대신 상태 라벨을 보여야 한다 |

---

## 미결

1. **AsyncAPI 구간에는 계약↔구현 자동 검증이 없다.** REST는 생성으로 강제되지만 STOMP·SSE는
   수기 스키마라 계약이 바뀌어도 빌드가 깨지지 않는다. 계약 예시를 파싱하는 테스트가 web에
   일부 있으나 전 이벤트를 덮지는 않는다.
2. **사용자 이벤트 스트림의 이벤트 모양이 기계 판독 계약에 없다** → [README.md](README.md) 미결 5.

---

| 이어서 볼 것 | 어디 |
|---|---|
| 인증·오류·식별자·시간 공통 규칙 | [common-conventions.md](common-conventions.md) |
| 이 SSE 이벤트를 실제로 만드는 쪽 | [server-ai.md](server-ai.md) |
| 스키마·필드·enum 값 | [openapi3-server.yml](specs/openapi3-server.yml) · [asyncapi-web-server.yml](specs/asyncapi-web-server.yml) · [asyncapi-web-server-stomp.yml](specs/asyncapi-web-server-stomp.yml) |
| 계약 파일 갱신 방법 | [README.md](README.md) |
| web 내부 구조 | `heymoa-web` repo 의 `docs/` |
