# Agent 채팅 흐름 (heymoa-web → heymoa-server → heymoa-ai)

갱신: 2026-11-01

계약: [openapi3-server.yml](specs/openapi3-server.yml) · [asyncapi-web-server.yml](specs/asyncapi-web-server.yml) · [asyncapi-server-ai.yml](specs/asyncapi-server-ai.yml) · [openapi3-ai.yml](specs/openapi3-ai.yml)
설계: [PRO-44 아키텍처](../projects/PRO-44-AgentChat-기능-Redis-Streams-로-개선/docs/아키텍처.md)

핵심 구조: **server는 유일한 public edge**이고, **프레임은 ai 가 Valkey Stream 에 쓰고 server 가 읽어 브라우저 SSE 로
흘린다** (PRO-44). 명령(요청·승인·거절·중지)은 HTTP 다.
server 는 턴이 끝날 때 스트림을 읽어 히스토리를 자기 DB에 저장한다.

**챗봇은 한 종류다. 공유 챗봇은 PRO-40에서 걷어냈다.** 각자 자기 대화를 쓰므로 남의 스트림을 볼 사람이 없다.
대화는 노트가 아니라 **워크스페이스 아래**에 산다.

| 항목 | 무엇 |
|---|---|
| 대화 만들기·목록 | `POST` · `GET /v1/workspaces/{workspaceId}/agent-chats` |
| 턴 시작 | `POST /v1/agent-chats/{chatId}/messages` → `202 {turnId}` |
| 프레임 | `GET /v1/agent-chats/{chatId}/turns/{turnId}/events?after=` — 첫 연결과 이어받기가 같은 길 |
| 턴 중지 | `POST /v1/agent-chats/{chatId}/turns/{turnId}/cancel` → `204`. 부분 답이 남는다 |
| 도구 승인 | `POST /v1/agent-chats/{chatId}/approvals/{approvalId}/resolve` → `202 {turnId}` |
| 히스토리 | `GET /v1/agent-chats/{chatId}/messages` — `activeTurn` · `cursor`(재생 시작점) |
| 소유 | 유저 (본인만) |
| 범위 | 턴마다 `noteIds`·`projectIds`. 힌트이지 담장이 아니다 |
| toolCredentials | 워크스페이스 연동 토큰. server 가 ai 요청에만 싣는다 |

## 1. 정상 흐름 (도구 호출 포함)

```mermaid
sequenceDiagram
    autonumber
    actor U as 유저
    participant W as heymoa-web
    participant S as heymoa-server
    participant SDB as heymoa DB<br/>(server 소유)
    participant V as Valkey<br/>heymoa:turn:{turnId}
    participant A as heymoa-ai
    participant ADB as heymoa_ai DB<br/>(checkpoint, pgvector)
    participant EXT as Linear / GitHub API

    U->>W: 메시지 입력
    W->>S: POST /v1/agent-chats/{chatId}/messages {message, noteIds, projectIds}
    S->>S: 인증(cookie)·소유권·범위·도는 턴(409) 확인
    S->>SDB: 턴 행 IN_PROGRESS + 유저 메시지 (한 트랜잭션)
    S->>SDB: 워크스페이스 연동 refresh token 조회 → 단기 access token
    S->>A: POST /internal/v1/agent-chats/{chatId}/messages<br/>{turnId, message, workspaceId, noteIds, projectIds, requestedBy(표시 이름), requestedByUserId, toolCredentials, language}
    A-->>S: 202
    S-->>W: 202 {turnId}
    W->>S: GET /v1/agent-chats/{chatId}/turns/{turnId}/events

    A->>ADB: checkpoint 로드
    Note over A: toolCredentials 는 runtime context 로만
    A->>V: XADD message_start + EXPIRE
    loop LLM 토큰
        A->>V: XADD token {delta}
        S->>V: XREAD after (200ms 폴링)
        S-->>W: id:{entryId} event:token
        W-->>U: 실시간 렌더
    end
    A->>V: XADD tool_call_start {toolCallId, tool, args}
    A->>EXT: 도구 실행
    EXT-->>A: 결과
    A->>V: XADD tool_call_result {toolCallId, status, url}
    A->>ADB: checkpoint 저장
    A->>V: XADD message_end {messageId, content, refs}
    S->>V: XRANGE → message_end
    S->>SDB: 정산: THINKING·TOOL·ASSISTANT 행 + 턴 COMPLETED (조건부 UPDATE)
    S-->>W: message_end, 닫음
    W->>S: GET /messages → 답이 있다
```

브라우저가 없어도 같다. 1초 워치독이 `IN_PROGRESS` 턴의 스트림 꼬리를 보고 `message_end` 면 정산한다.

## 1.5 쓰기 도구 승인 흐름

조회(read) 도구는 위 1번 흐름대로 자동 실행된다. 쓰기(write) 도구만 승인을 거친다. 승인 주체는 **대화 소유자**다.

```mermaid
sequenceDiagram
    autonumber
    actor U as 대화 소유자
    participant W as heymoa-web
    participant S as heymoa-server
    participant V as Valkey
    participant A as heymoa-ai
    participant EXT as Linear API

    A->>V: XADD tool_approval_request {approvalId, toolCallId, tool, summary}
    Note over A: LangGraph interrupt. 태스크 끝. 체크포인트는 heymoa_ai DB
    S->>V: XRANGE → tool_approval_request
    S->>S: 정산: 승인 행 PENDING + 카드까지의 행 + 턴 WAITING_APPROVAL
    S-->>W: tool_approval_request, 닫음
    W-->>U: 승인/거절 카드 (만료 없음)

    U->>W: 승인
    W->>S: POST …/approvals/{approvalId}/resolve {decision}
    S->>S: 게이트 넷 + claim(decision 저장) + 턴 IN_PROGRESS
    S->>A: POST /internal/…/approvals/{approvalId}/resolve
    A-->>S: 202 (멈춘 자리가 아니면 404 → claim 되돌림)
    S-->>W: 202 {turnId}
    W->>S: GET …/turns/{turnId}/events?after={카드의 id}
    A->>V: XADD tool_approval_resolved {decision}
    alt 외부 도구
        A->>EXT: 도구 실행
    else heymoa 쓰기 (APP-927)
        A->>S: /internal/v1/… ?approvalId&requestedBy
        S->>S: 쓰기 가드(승인·소유자·멤버·살아 있는 턴·도구 짝·요청 해시) → 실행 기록 → 기존 서비스
        S-->>A: {data, target, overwritten?} 또는 ErrorResponse
    end
    A->>V: XADD tool_call_result … token … message_end (같은 키)
    S->>S: 정산: 카드 뒤 구간의 행만 + 턴 COMPLETED
```

거절(REJECTED)이면 도구를 실행하지 않고 `tool_approval_resolved` 후 agent가 거절을 반영해 응답을 이어간다 — 스트림은 정상 종료(`message_end`)된다.

## 2. 실패·중지 분기

```mermaid
sequenceDiagram
    autonumber
    participant W as heymoa-web
    participant S as heymoa-server
    participant V as Valkey
    participant A as heymoa-ai
    participant EXT as Linear / GitHub API

    rect rgb(255, 245, 230)
        Note over W,EXT: (a) 도구 토큰 만료 — 스트림 계속
        A->>EXT: 도구 호출
        EXT-->>A: 401
        A->>V: XADD tool_call_result {status: error, summary: "연동 만료"}
        Note over A: agent 는 실패를 반영해 답을 이어간다
        A->>V: XADD token … message_end
    end

    rect rgb(255, 235, 235)
        Note over W,A: (b) 치명 오류 (LLM 장애 등)
        A->>V: XADD error {code, message}
        S->>V: XRANGE → error
        S->>S: 정산: FAILED(UPSTREAM_ERROR) + 부분 답 저장 + XADD turn_failed
        S-->>W: error, turn_failed, 닫음
    end

    rect rgb(235, 245, 255)
        Note over W,A: (c) 중지
        W->>S: POST …/turns/{turnId}/cancel
        S->>S: 정산: CANCELLED + 부분 답 저장
        S->>V: SET heymoa:turn:{turnId}:cancel 1 EX 600 · XADD turn_cancelled
        S-->>W: 204
        Note over A: 다음 프레임 전에 키를 보고 조용히 멈춘다
    end

    rect rgb(240, 240, 240)
        Note over W,A: (d) ai 가 죽었다 / 프레임이 끊겼다
        Note over S: 1초 워치독: 마지막 프레임이 5분 넘게 오래됐다
        S->>S: 정산: FAILED(TURN_TIMEOUT) + 부분 답 + XADD turn_failed
    end
```

## 3. 경계 규칙 요약

| 규칙 | 내용 |
|---|---|
| 유일한 public edge | 브라우저는 heymoa-ai에 절대 직접 연결하지 않는다 |
| 프레임의 길 | ai → Valkey Stream `heymoa:turn:{turnId}` → server `XREAD`(200ms 폴링) → 브라우저 SSE. 정산은 `XRANGE`, 워치독은 `XREVRANGE` 로 읽는다. `data` 는 변환 없음. 양 구간 스키마 동일 |
| 명령의 길 | 요청·승인·거절·중지는 HTTP. server → ai 도 HTTP(`202`). ai → server HTTP 는 내부 경로(`/internal/v1/…`, `X-Internal-Token`)뿐이다 — 컨텍스트·읽기와, **사용자가 승인한 쓰기**에 한한다 |
| 에이전트 읽기 (APP-927) | 새 내부 읽기 경로는 `requestedBy`(userId)·`turnId`를 싣는다. server 는 그 턴이 살아 있고 대화 소유자 == `requestedBy`이며 지금도 멤버인지 본다. 응답에는 이메일 주소가 없다 |
| 에이전트 쓰기 (APP-927) | 쓰기는 `approvalId`·`requestedBy` 필수. 판정은 화면과 같은 서비스가 한다. 승인 하나 = 요청 하나(처음 실행한 요청의 해시에 묶임, 다르면 `AGENT_APPROVAL_INVALID`). 같은 요청 재시도는 실행 기록에서 첫 응답을 돌려준다. 승인 뒤 충돌은 바꾼 필드만 덮어쓰고 `overwritten`으로 알린다. 검토 확정·녹음·회의 종료·삭제·관리 기능은 열지 않는다 |
| 카드 범위 (APP-938) | 턴에 노트·프로젝트 카드를 붙였으면 server 가 대상이 카드 범위 안인지 본다. 프로젝트 카드는 그 프로젝트·노트·할 일, 노트 카드는 그 노트·그 프로젝트의 할 일·프로젝트 상세(읽기). 여러 장이면 합집합, 카드가 없으면 워크스페이스 전체. 범위 밖이면 403 `AGENT_SCOPE_DENIED`(쓰기는 승인을 쓰지 않음, 일괄 쓰기는 그 항목만). 목록·검색은 막지 않고 범위로 좁힌다 |
| 턴 노트 상태 (APP-927) | server 가 턴 시작 때 범위 노트의 `meetingStatus`·분석 흐름 상태를 찍어 턴 행에 두고, 시작·재개 요청에 `noteStates`·`requestedAt`으로 같은 값을 싣는다(재개 때 다시 판정하지 않음). ai 가 먼저 배포된 뒤 server 설정으로 켠다 |
| 저장(정산) | 턴이 끝날 때 한 번, 종료 프레임을 먼저 본 쪽(리더·취소·1초 워치독)이 스트림을 읽어 THINKING·TOOL·ASSISTANT 행과 턴 상태를 조건부 UPDATE 로. 중지·실패면 부분 답 |
| 대화 상태 | full state는 AI의 checkpointer 소유. server는 턴 행 + 표시용 사본만 |
| toolCredentials | 워크스페이스 연동의 단기 토큰. AI의 요청 스코프 메모리에만 — DB·checkpoint·로그·스트림 금지. LangGraph runtime context 로만 |
| 실패 경계 | 도구 401 → `tool_call_result(error)` + 스트림 계속 / 치명 오류 → `error` → server 가 `turn_failed` |
| 취소 경계 | server 가 DB 를 굳히고 Valkey 키를 세운다. ai 는 프레임 경계에서 본다(협조적). 도구 실행 중간에는 안 끊긴다 |
| 승인 경계 | 쓰기 도구만 승인. 승인 주체는 **대화 소유자**. **만료 없음**. 승인은 별도 HTTP 요청이라 server는 재개 직전에 **현재 멤버십을 다시 검증**한다. 같은 `turnId`·같은 스트림 키로 이어진다 |
| heartbeat | server→web SSE comment는 연결 유지용이다. 지원 AI의 실행 생존은 [선택 202 capability](specs/openapi3-ai.yml)의 별도 Valkey key/token으로 확인하며 내용 프레임·커서를 늘리지 않는다 |
| 스트림 수명 | 스트림 TTL·SSE 절대 상한은 기존 계약을 유지한다. 구 AI 또는 새 감시 비활성 상태는 기존 침묵 창을 유지하고, 활성화한 지원 실행만 생존과 내용 진전을 별도로 판정한다 |
| 스트림 소멸 | 턴이 끝났고 키가 없으면 `GET …/events` 가 `410`. web 은 히스토리를 다시 읽는다 |
| 회의 상태 동기화 | 노트 토픽의 회의·녹음 이벤트가 상태·시간 네 필드를 싣는다 → [server-web.md](server-web.md) §3 |
| 컨텍스트 전달 | 전사·요약은 요청 payload에 싣지 않는다 — AI가 server 내부 조회 API(`/internal/v1/notes/{noteId}/context`, `/internal/v1/workspaces/{workspaceId}/notes`)로 당겨간다. **두 경로 모두 `X-Internal-Token` 필요** |
| 컨텍스트 갱신 | AI가 **매 턴 다시 당겨간다.** 전사는 대화 히스토리에 안 쌓인다 — checkpoint에는 메시지만 남는다 |
| ai 종료 | SIGTERM 에 새 턴을 안 받고(503) 도는 턴을 마친 뒤 내려간다. Fargate `stopTimeout` 이 상한 |
