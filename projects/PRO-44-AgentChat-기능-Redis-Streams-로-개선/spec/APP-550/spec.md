# APP-550 — ai 가 프레임을 Valkey Stream 에 쓴다 (heymoa-ai)

저장소 `heymoa-ai` · 브랜치 `feat/app-550/turn-stream-producer` (base `pro-44`) · [prd](../../prd.md) · [아키텍처](../../docs/아키텍처.md) · [계약](../../docs/계약.md)

**이것만 보고 구현한다.** 파일·클래스 이름은 코드가 정본이라 여기 적은 것은 자리를 가리키는 뜻이다. 배치가 다르면
코드의 말로 옮기되 행동은 이 문서다.

---

## 0. 한 줄

`POST /internal/v1/agent-chats/{chatId}/messages` 와 `…/approvals/{approvalId}/resolve` 가 SSE 대신 `202` 로 끊고,
백그라운드 태스크가 그래프를 돌리며 프레임을 `heymoa:turn:{turnId}` 스트림에 `XADD` 한다. 프레임마다 취소 키를
본다. SIGTERM 이면 도는 태스크를 마치고 내려간다.

## 1. 지금 구조 — 무엇이 바뀌나

```
presentation/api/v1/agent_chats.py      StreamingResponse(frames(events, keepalive))     → 202 + 태스크
presentation/sse.py                     SSE 프레이밍 · keepalive · _Source              → 프레이밍만 남기거나 삭제
application/services/chat_message.py    ChatMessageService: lock.hold → session.stream  → 그대로. 소비자가 바뀐다
infrastructure/agent/chatbot/runner.py  _turn_refs · _awaiting_since (프로세스 캐시)      → 그래프 state 로
infrastructure/agent/chatbot/session.py GraphSession.stream                              → 그대로
infrastructure/container/               조립                                             → Valkey 클라이언트 · 태스크 레지스트리 추가
presentation/app.py                     lifespan                                         → 종료 시 드레인
```

**`ChatMessageService.__call__` 이 내는 `TurnEvent` 의 의미는 하나도 안 바뀐다.** 바뀌는 것은 그 이벤트를 누가
받아 어디에 쓰나다. 지금은 `frames()` 가 SSE 로 쓰고, 뒤에는 producer 가 스트림에 쓴다.

## 2. 새 port 와 어댑터

### `application/interfaces/turn_stream.py` — `TurnStream` (port)

```python
class TurnStream(ABC):
    async def append(self, turn_id: str, event: str, data: str) -> None: ...
    """XADD + EXPIRE 를 한 왕복으로. 실패는 예외 그대로 (삼키지 않는다)."""

    async def is_cancelled(self, turn_id: str) -> bool: ...
    """heymoa:turn:{turn_id}:cancel 이 있나."""
```

### `infrastructure/stream/valkey.py` — `ValkeyTurnStream`

- 클라이언트는 `redis.asyncio.Redis` (`redis>=5`, 의존성 추가). 연결은 container 가 만들고 닫는다.
- `append`: `pipeline(transaction=False)` 에 `xadd(key, {"event": event, "data": data}, maxlen=20_000, approximate=True)` 와
  `expire(key, 600)` 을 넣고 `execute()`. 값은 아래 설정에서 온다.
- `is_cancelled`: `exists(f"heymoa:turn:{turn_id}:cancel") == 1`.
- 키 접두어 `heymoa:turn:` 는 server 와 같아야 한다. 상수 하나로 두고 계약 테스트가 문자열을 못박는다.

### 설정 — `infrastructure/config/settings.py` 에 `StreamSettings`

| 환경변수 | 기본 | 뜻 |
|---|---|---|
| `VALKEY_URL` | `redis://localhost:6379/0` | 운영은 `rediss://…` (ElastiCache TLS). 비밀번호는 URL 에 안 넣는다 |
| `VALKEY_PASSWORD` | 없음 | 운영은 시크릿 `heymoa/valkey/auth` 에서. `aws_secrets.py` 가 읽는 넷과 같은 자리 |
| `TURN_STREAM_TTL_SECONDS` | `600` | 스트림·취소 키 TTL |
| `TURN_STREAM_MAXLEN` | `20000` | `MAXLEN ~` |

환경변수를 읽는 자리는 `infrastructure/config/` 뿐이다(rule `di`). 어댑터는 값으로 받는다.

## 3. 요청 핸들러 — `202` 로 끊는다

```python
@router.post("/agent-chats/{chatId}/messages", status_code=202)
async def send_message(chat_id, payload, chat: ChatDep, turns: TurnRunsDep) -> Response:
    turns.start(chat(payload.to_turn(chat_id), payload.credentials()), turn_id=payload.turn_id)
    return Response(status_code=202)

@router.post("/agent-chats/{chatId}/approvals/{approvalId}/resolve", status_code=202)
async def resolve_approval(...):
    events = await chat.resolve(turn, credentials, ApprovalResolution(approval_id, decision))   # 404 는 여기서, 202 전에
    turns.start(events, turn_id=payload.turn_id)
    return Response(status_code=202)
```

- **검증은 `202` 전에 끝난다** (rule `api`). 스키마 400, `resolve` 의 404 는 지금 자리 그대로.
- 종료 중(`draining`)이면 `503` 을 준다. server 는 그것을 `UPSTREAM_ERROR` 로 굳힌다.
- `turnId` 가 비어 있으면 400. 스트림 키를 못 만든다. (eval 경로는 이 엔드포인트를 안 탄다.)

## 4. 태스크 — `application/services/turn_runs.py` — `TurnRuns`

```python
class TurnRuns:
    def __init__(self, stream: TurnStream, wire: Callable[[TurnEvent], tuple[str, str]]) -> None: ...
    def start(self, events: AsyncIterator[TurnEvent], *, turn_id: str) -> None:
        """태스크를 만들어 레지스트리에 넣는다. 끝나면 스스로 뺀다 (성공·실패·취소 전부)."""
    async def drain(self) -> None:
        """등록된 태스크가 전부 끝날 때까지 기다린다. 새로 안 받는다."""
    @property
    def draining(self) -> bool: ...
```

태스크 본문:

```python
async with aclosing(events) as source:
    async for event in source:
        if await stream.is_cancelled(turn_id):
            logger.info("중지를 봤습니다: turn_id=%s", turn_id)
            break                                     # aclosing 이 source.aclose() → 세션·락 정리
        name, data = wire(event)                      # presentation/schemas/events.to_wire → (event.event, model_dump_json(exclude_none=True))
        await stream.append(turn_id, name, data)
```

- **취소를 본 뒤에는 아무것도 안 쓴다.** server 가 이미 `turn_cancelled` 를 썼고 DB 를 굳혔다.
- `append` 가 던지면 태스크는 거기서 끝난다. `logger.exception` 하나. server 에 알릴 길이 없고 워치독이 5분 뒤 실패로
  굳힌다. `error` 프레임을 쓰려는 시도도 하지 않는다 — 쓸 수 없어서 온 자리다.
- `TurnFailed` 는 예외가 아니라 이벤트다(지금과 같음). `error` 프레임으로 나간다.
- `CancelledError` 는 삼키지 않는다 (rule `concurrency`). 드레인은 취소가 아니라 **기다림**이다.
- 레지스트리는 `set[asyncio.Task]`. `add_done_callback` 으로 뺀다. 무제한 dict 가 아니다.
- `wire` 는 presentation 의 `to_wire` 를 container 가 주입한다. application 이 presentation 을 import 하면 `lint-imports` 가
  막는다. 그래서 함수로 받는다. (스트림 엔트리의 `data` 가 web 이 받는 wire 스키마와 같아야 하므로 변환기는 하나다.)

`ChatMessageService` 안의 `lock.hold(chat_id)` 는 그대로다. 취소 뒤 새 턴이 곧바로 오면 새 태스크가 락에서 잠깐
기다렸다 돈다. 맞는 동작이다.

## 5. 종료 드레인

`presentation/app.py` 의 `lifespan` 종료 단계에서, container 를 닫기 **전에** `turn_runs.drain()` 을 기다린다.

- uvicorn 이 SIGTERM 에 리스닝 소켓을 먼저 닫는다. 새 요청은 그 뒤 안 들어온다. 그래도 그 사이 틈을 위해
  `draining` 이면 두 엔드포인트가 `503`.
- 상한을 코드에 두지 않는다. Fargate `stopTimeout`(최대 120초)이 실제 상한이고 그것은 배포 설정이다.
  `uvicorn --timeout-graceful-shutdown` 도 안 건다.
- 드레인 중 로그 한 줄: 남은 태스크 수. 끝나면 한 줄.

## 6. 프로세스 캐시 둘을 그래프 state 로

`runner.py` 의 `_turn_refs` 와 `_awaiting_since` 는 두 대에서 안 맞는다.

| 캐시 | 무엇 | 어디로 |
|---|---|---|
| `_turn_refs` | 이 턴에서 실제로 본 회의록 `{noteId: title}`. 승인을 건너야 `message_end.refs` 에 선다 | 그래프 state 의 새 키 `read_notes: dict[str, str]`. 리듀서는 dict merge. 노드가 `AgentContext.read_notes` 에 넣던 것을 state 로 돌려보낸다 |
| `_awaiting_since` | 승인 대기 시작 시각. 재개 조각의 `approval_wait` 지표 | state 의 `awaiting_since: float | None`. 카드를 낼 때 적고 재개 때 읽어 지운다 |

- state 에 넣는 것은 단순 데이터다(rule `langgraph`). 엔티티·연결 금지. 둘 다 스칼라·dict 라 된다.
- interrupt 가 걸린 스레드에 `aupdate_state` 로 쓰는 것이 interrupt 를 흐트러뜨리는지 **context7 로 확인한 뒤** 방식을
  정한다. 흐트러뜨리면 노드 반환값으로 state 에 싣는다(그래프가 그 노드를 지나는 자리에서).
- `_graphs`(컴파일된 그래프)는 그대로. 프로세스마다 다시 만들면 되는 파생물이다.

## 7. 지우는 것

- `presentation/sse.py` 의 `frames` · `_Source` · `KEEPALIVE_FRAME`. `to_frame` 도 필요 없다(스트림 엔트리에 `event:`
  `data:` 줄 형식이 없다).
- `StreamingPolicy.keepalive_interval_seconds` 와 정책 yml 의 `keepalive` 항목, `StreamingDep`. server 가 소비할 SSE 가 없다.
- `X-Accel-Buffering` 헤더.

## 8. 계약

- `docs/contracts/specs/openapi3-ai.yml` 두 경로가 `202` 다. docs 가 먼저 고쳐 둔다. `origin/main` 을 fetch 해서 읽는다.
- `docs/contracts/specs/asyncapi-server-ai.yml` 이 Valkey Stream 채널을 적는다. `data` 스키마는 web-server 쪽을 `$ref`.
- pair 검사(`uv run pytest -m "pair and not eval"`)는 server 이미지가 새 계약이어야 돈다. **server 의 APP-541 이 `pro-44` 에 들어간 뒤 돌린다.**

## 9. 테스트 — 먼저 쓴다

Valkey 는 `testcontainers` 의 `valkey/valkey:9.1` (dev 의존성에 이미 있다). `compose.test.yml` 에 안 붙인다.
컨테이너 fixture 하나를 `tests/conftest.py` 에 두고 세션 스코프.

| 층 | 무엇 | 기대 |
|---|---|---|
| unit | `TurnRuns`: 이벤트 셋 → `append` 셋 | 순서·이름·data 그대로. fake `TurnStream` |
| unit | `TurnRuns`: 둘째 이벤트 전에 `is_cancelled` 가 참 | 첫 이벤트만 쓰고 source 가 `aclose` 됐다 |
| unit | `TurnRuns`: `append` 가 던진다 | 태스크가 끝나고 레지스트리에서 빠졌다. 예외는 로그. 다른 태스크 무관 |
| unit | `TurnRuns.drain`: 도는 태스크 둘 | 둘이 끝나야 돌아온다. 취소하지 않는다 |
| unit | 핸들러: `draining` | 두 경로 `503` |
| integration | `ValkeyTurnStream.append` 둘 | `XRANGE` 가 순서대로 둘, 필드 `event`·`data`, `TTL` 이 0 보다 크고 600 이하 |
| integration | `append` 뒤 시간이 지나도 두 번째 `append` 가 TTL 을 다시 건다 | 두 번째 뒤 TTL ≥ 첫 번째 뒤 TTL |
| integration | `is_cancelled`: 키 없음 / `SET` 뒤 | 거짓 / 참 |
| integration | 핸들러 end-to-end: `POST …/messages` (runner 는 더블) | 응답 202 가 **첫 프레임보다 먼저**. 그 뒤 스트림에 `message_start … message_end` |
| integration | resolve: pending 이 아닌 승인 | 404, 스트림에 아무것도 없다 |
| integration | resolve: pending 승인 | 202, 첫 프레임 `tool_approval_resolved`, 같은 키 |
| integration | 취소: 토큰 사이에 `SET …:cancel` | 그 뒤 프레임이 없다. 락이 풀려 다음 턴이 돈다 |
| integration | 두 runner 인스턴스(프로세스 캐시 없음): 1차에서 범위 밖 회의록을 본 뒤 승인, **다른** runner 로 재개 | `message_end.refs` 에 그 회의록이 있다 |
| integration | lifespan 종료 중 도는 태스크 | `message_end` 까지 스트림에 있다. 종료 중 새 요청은 503 |

검사 넷(`ruff` · `ruff format --check` · `mypy` · `lint-imports`)과 `pytest -m "not eval and not integration and not e2e"` 가 PR 게이트다.

## 10. 순서

1. 계약 fetch, `TurnStream` port + `ValkeyTurnStream` + 설정 + 컨테이너 fixture. 통합 테스트 셋 빨간 것 확인
2. `TurnRuns` 단위 테스트 → 구현
3. 핸들러 `202` + `TurnRunsDep` + `503`. 핸들러 테스트
4. 드레인
5. 캐시 둘 → state. runner 둘 테스트
6. `sse.py` · keepalive 정책 삭제. 죽은 참조 정리
7. 검사 넷 + PR (`[APP-550] …`, base `pro-44`, `Closes APP-550`)

## 11. 안 하는 것

- ai → server HTTP. 완료도 실패도 알리지 않는다
- 즉시 취소(pub/sub · `task.cancel()`). 프레임 경계에서만 본다
- 다른 ai 인스턴스가 죽은 턴을 이어 돌리기
- 드레인 상한. 배포 설정의 몫
