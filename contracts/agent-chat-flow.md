# Agent 채팅 흐름 (heymoa-web → heymoa-server → heymoa-ai)

계약: [openapi3-server.yml](specs/openapi3-server.yml) · [asyncapi-web-server.yml](specs/asyncapi-web-server.yml) · [asyncapi-server-ai.yml](specs/asyncapi-server-ai.yml) · [openapi3-ai.yml](specs/openapi3-ai.yml)
기획: pm/2-product/feature-specs/04-chatbots.md

핵심 구조: **server는 유일한 public edge이자 SSE passthrough 중계자**다.
heymoa-ai가 만든 SSE 이벤트를 변환 없이 web으로 흘려보내고
중계하면서 히스토리용 메시지만 자기 DB에 저장(tee)한다.

**챗봇은 한 종류다. 공유 챗봇은 PRO-40에서 걷어냈다.** 각자 자기 대화를 쓰므로 남의 스트림을 볼 사람이 없고, 관전자·입력 잠금·`meetingStatus` 게이트·`chatKind`가 함께 사라졌다. `chatKind`는 지금 계약 셋과 server 코드 어디에도 없다.

대화는 노트가 아니라 **워크스페이스 아래**에 산다.

| 항목 | 무엇 |
|---|---|
| 대화 만들기·목록 | `POST` · `GET /v1/workspaces/{workspaceId}/agent-chats` |
| 진입점 | `POST /v1/agent-chats/{chatId}/messages` |
| 이어받기 | `GET /v1/agent-chats/{chatId}/events` — 끊긴 뒤 커서로 잇는다 |
| 턴 중지 | `POST /v1/agent-chats/{chatId}/turns/{turnId}/cancel` |
| 도구 승인 | `POST /v1/agent-chats/{chatId}/approvals/{approvalId}/resolve` |
| 소유 | 유저 (본인만) |
| 컨텍스트 | `scope=workspace`(agentic 검색) 또는 `note` |
| toolCredentials | 워크스페이스 연동 토큰 |

AI는 `scope`로 agent profile을 고른다.

```mermaid
flowchart LR
    R["scope"] --> S{scope}
    S -->|note| N["노트 조사<br/>전사+요약 통째"]
    S -->|workspace| W["워크스페이스 조사<br/>노트 목록 인덱스 + 검색 도구"]
```

## 1. 정상 흐름 (도구 호출 포함)

```mermaid
sequenceDiagram
    autonumber
    actor U as 유저
    participant W as heymoa-web<br/>(Next.js)
    participant S as heymoa-server<br/>(Kotlin Spring)
    participant SDB as heymoa DB<br/>(server 소유)
    participant A as heymoa-ai<br/>(FastAPI + LangGraph)
    participant ADB as heymoa_ai DB<br/>(checkpoint, pgvector)
    participant EXT as Linear / GitHub API

    U->>W: 메시지 입력
    W->>S: POST /v1/agent-chats/{chatId}/messages<br/>{message}
    S->>S: 인증(cookie)·채팅 세션 권한 확인
    S->>SDB: 유저 메시지 저장 (tee 1/2)
    S->>SDB: 워크스페이스 연동 refresh token 조회
    S->>S: 단기 access token 발급<br/>(만료 시 refresh)
    S->>A: POST /internal/v1/agent-chats/{chatId}/messages<br/>{message, scope, workspaceId/noteId,<br/>requestedBy, toolCredentials}
    Note over S,A: toolCredentials는 로그 마스킹.<br/>AI는 요청 스코프 메모리에서만 사용

    A->>ADB: checkpoint 로드 (멀티턴 상태)
    Note over A: toolCredentials는 LangGraph runtime context로 주입<br/>(state는 물론 configurable도 금지 —<br/>checkpoint metadata로 복사돼 영속화된다)

    A-->>S: event: message_start
    S-->>W: (passthrough) message_start
    W-->>U: 응답 시작 표시

    loop LLM 토큰 스트리밍
        A-->>S: event: token {delta}
        S-->>W: (passthrough) token
        W-->>U: 텍스트 실시간 렌더
    end

    A-->>S: event: tool_call_start<br/>{toolCallId, tool: "linear.create_issue"}
    S-->>W: (passthrough) tool_call_start
    W-->>U: "Linear 이슈 생성 중" 표시
    A->>EXT: 도구 실행 (access token 사용)
    EXT-->>A: 결과
    A-->>S: event: tool_call_result<br/>{toolCallId, status: success, url}
    S-->>W: (passthrough) tool_call_result
    W-->>U: 결과 + 링크 표시

    loop 후속 토큰 스트리밍
        A-->>S: event: token {delta}
        S-->>W: (passthrough) token
    end

    A->>ADB: checkpoint 저장 (대화 상태 갱신)
    A-->>S: event: message_end {messageId, content}
    S->>SDB: assistant 응답 전문 저장 (tee 2/2)
    S-->>W: (passthrough) message_end
    W-->>U: 응답 완료
```

## 1.5 쓰기 도구 승인 흐름 (기획 v2)

조회(read) 도구는 위 1번 흐름대로 자동 실행된다. 쓰기(write) 도구만 승인을 거친다.
승인 주체는 **해당 대화의 소유자**다 — 도구는 워크스페이스 연동 계정 명의로
실행되지만 실행 트리거에 동의하는 건 대화를 연 본인이다. 대화가 1인 소유라
관전자 개념은 없다 (PRO-40).

```mermaid
sequenceDiagram
    autonumber
    actor U as 대화 소유자
    participant W as heymoa-web
    participant S as heymoa-server
    participant A as heymoa-ai
    participant EXT as Linear API

    A-->>S: event: tool_approval_request<br/>{approvalId, tool, summary}
    S-->>W: (passthrough) tool_approval_request
    W-->>U: 승인/거절 카드 표시
    Note over A: LangGraph interrupt — 스트림은 열린 채 대기<br/>(타임아웃 만료 시 REJECTED 처리)

    U->>W: 승인
    W->>S: POST /v1/agent-chats/{chatId}/approvals/{approvalId}/resolve<br/>{decision: APPROVED}
    S->>S: 대화 소유자 검증
    S->>A: POST /internal/v1/agent-chats/{chatId}/approvals/{approvalId}/resolve
    A-->>S: event: tool_approval_resolved {decision: APPROVED}
    S-->>W: (passthrough) tool_approval_resolved
    A->>EXT: 도구 실행 (워크스페이스 연동 토큰)
    EXT-->>A: 결과
    A-->>S: event: tool_call_result {status: success, url}
    S-->>W: (passthrough) tool_call_result
    Note over W: "승인 → APP-123 생성" 히스토리 기록
```

거절(REJECTED)이면 도구를 실행하지 않고 `tool_approval_resolved` 후 agent가
거절을 반영해 응답을 이어간다 — 스트림은 정상 종료(message_end)된다.

## 2. 실패 분기

두 가지 실패는 성격이 다르다 — **도구 실패는 스트림이 계속되고, 치명 오류만 스트림이 끝난다.**

```mermaid
sequenceDiagram
    autonumber
    participant W as heymoa-web
    participant S as heymoa-server
    participant A as heymoa-ai
    participant EXT as Linear / GitHub API

    rect rgb(255, 245, 230)
        Note over W,EXT: (a) 도구 토큰 만료 — 스트림 계속
        A->>EXT: 도구 호출
        EXT-->>A: 401 Unauthorized
        A-->>S: event: tool_call_result<br/>{status: error, summary: "연동 만료"}
        S-->>W: (passthrough) tool_call_result
        Note over A: agent는 실패를 반영해 응답을 이어감.<br/>다음 메시지 요청 때 server가 새 토큰을<br/>보내면 자연 복구
        A-->>S: event: token / message_end (정상 종료)
        S-->>W: (passthrough)
    end

    rect rgb(255, 235, 235)
        Note over W,A: (b) 치명 오류 (LLM 장애 등) — 스트림 종료
        A-->>S: event: error {code, message}
        S-->>W: (passthrough) error
        Note over S: message_end가 없으므로 부분 스트리밍된<br/>assistant 응답은 저장하지 않는다 (tee 안 함)
        Note over W: 에러 표시 + 재시도 UX
    end
```

## 3. 경계 규칙 요약

| 규칙 | 내용 |
|---|---|
| 유일한 public edge | 브라우저는 heymoa-ai에 절대 직접 연결하지 않는다 |
| passthrough | server는 SSE 이벤트를 변환하지 않는다 — 양 구간 포맷 동일 |
| tee | server는 유저 메시지(요청 시), `message_end.content`(정상 종료 시), 그리고 **승인·도구 실행 기록**(`tool_approval_resolved`·`tool_call_result` 수신 시 role=TOOL 메시지)을 저장 — 아카이브 타임라인에서 도구 기록이 보이도록 (APP-107) |
| 대화 상태 | full state는 AI의 checkpointer 소유. server는 세션 레지스트리 + 표시용 사본만 |
| toolCredentials | **워크스페이스 연동**의 단기 토큰 (기획 v2). AI의 요청 스코프 메모리에만 존재 — DB·checkpoint·로그 금지. LangGraph **runtime context**로만 주입한다 (`configurable`은 checkpoint metadata로 복사된다) |
| 실패 경계 | 도구 401 → `tool_call_result(error)` + 스트림 계속 / 치명 오류 → `error` + 스트림 종료 |
| 승인 경계 | 쓰기 도구만 승인. 승인 주체는 **대화 소유자**. 타임아웃 만료 → REJECTED (**대기 상한 300초**). 승인은 스트림 밖 별도 HTTP 요청이므로 server는 재개 직전에 **현재 멤버십을 다시 검증**한다 — 요청 시점 권한만 믿으면 그 사이 탈퇴한 유저가 도구 실행을 승인할 수 있다 |
| heartbeat | 이벤트 없는 구간(승인 대기, 도구 실행 지연, LLM 장고 등)에 **두 구간 모두** comment를 흘린다 — ai→server 15초 이하, server→web 20초 이하. **두 구간은 독립이다**: server는 upstream 입력 행과 무관하게 자기 타이머(현재 10초 주기)로 발행하므로, upstream이 20초 넘게 조용해도 web 연결은 유지된다. upstream keepalive는 server가 소비하므로 그대로 흘러가지 않는다. 안 하면 프록시 유휴 타임아웃이 승인 대기보다 먼저 브라우저 연결을 끊는다. 구현 주의: 타이머 스레드와 중계 스레드가 같은 emitter에 쓰므로 전송은 emitter별 lock으로 직렬화한다 |
| 스트림 수명 | 정상 수명 제어는 **upstream 유휴 read timeout(60초)** 이 한다 — keepalive(30초 이하)가 있는 한 승인 대기 중에도 스트림이 산다. web SSE emitter 타임아웃은 좀비 방지용 **절대 상한**일 뿐이며 승인 대기 상한(300초)보다 충분히 커야 한다. 입력 잠금은 스트림이 살아 있는 동안 갱신되므로 이 축과 독립이다 |
| 회의 상태 동기화 | 기존 노트 토픽의 `recording.started`·`recording.stopped`는 **invalidate-only 신호**다. `web@fad1d73`은 payload를 상태 전이로 쓰지 않고 **노트 상세 query와 캐시된 프로젝트 노트 목록 query를 invalidate**한다. 활성 query는 즉시, 비활성 목록은 다음 사용 시 REST snapshot에 수렴한다(`recording.stopped`는 전사 query도 invalidate). 별도 pause/resume REST나 `meeting.paused` 이벤트는 없다 |
| 컨텍스트 전달 | 전사·요약은 요청 payload에 싣지 않는다 — AI가 server 내부 조회 API(`/internal/v1/notes/{noteId}/context`, `/internal/v1/workspaces/{workspaceId}/notes`)로 당겨간다. **두 경로 모두 `X-Internal-Token` 필요** |
| 컨텍스트 갱신 | AI가 **매 턴 다시 당겨간다.** 진행 중 회의면 그 시점 스냅숏이 반영되고 전사는 대화 히스토리에 안 쌓인다 — checkpoint에는 메시지만 남는다 |
| agent 종류 | `scope`(`workspace`\|`note`)로 구분한다. `chatKind`는 공유 챗봇과 함께 사라졌다 |
