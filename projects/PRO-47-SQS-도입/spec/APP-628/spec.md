# 에이전트 채팅 턴 결과를 큐로 받는다 — 취소됨

> ⛔ **2026-09-15 에 취소했다.** 에이전트 채팅에 큐를 넣지 않기로 정했다. 근거와 남은 일은
> [큐 규격 § 에이전트 채팅은 큐가 아니다](../../docs/큐-규격.md#에이전트-채팅은-큐가-아니다).
>
> **아래 본문은 그때의 설계안 그대로 남긴다.** 세 항목은 검토에서 다시 확인했다 — 진단 하나는
> 맞았고([APP-634](https://linear.app/minswon/issue/APP-634) 로 큐 없이 고친다), 복잡도 축소는
> [APP-633](https://linear.app/minswon/issue/APP-633) 이 큐 없이 가져갔고, 내구성 근거는 과장이었다.

> 지금은 **대화를 저장하는 방아쇠가 브라우저 연결이고, 저장할 재료가 10분짜리 캐시다.** 그 둘을 떼어 낸다.

- 이슈: [APP-628](https://linear.app/minswon/issue/APP-628)
- 프로젝트: [PRO-47 SQS 도입](../../prd.md)
- 영향받는 서비스: heymoa-server · **heymoa-ai**
- 계약 변경: **있다** — ai → server 결과 전달이 큐로 는다 (스트림 계약은 그대로)
- 스키마 변경: 없음
- 선행: [APP-596](../APP-596/spec.md) 배선

## 1. 지금 어떤가

```mermaid
flowchart LR
    AI["heymoa-ai"] -->|"XADD 프레임"| V["Valkey 스트림<br/>TTL 600s"]
    V -->|"200ms 폴링"| P["SSE 펌프"]
    P -->|"종료 프레임을 보면"| ST["정산 — 스트림 전체 되읽기"]
    WD["1초 워치독"] -->|"브라우저가 없으면"| ST
    ST --> DB[("행")]
    P --> B["브라우저"]
```

정산은 **스트림 전체를 되읽어 행을 재구성한다.** 그래서 `segmentOf` 로 구간을 잘라야 하고, 그 구간 계산이 지금 정산 코드가 복잡한 이유다.

## 2. 무엇이 아픈가

| | |
|---|---|
| 방아쇠가 사용자 네트워크다 | 가장 흔한 경로가 브라우저 SSE 연결이다. 워치독은 **대신하는 손**이지 기본이 아니다 |
| 원본이 캐시다 | 만료·축출·재시작으로 날아가면 재구성할 것이 없다 |
| 도구 귀속을 잃는다 | 승인 대기에 **상한이 없는데** TTL 은 600초다. 10분 넘게 기다린 승인은 재개 뒤 `fallbackTool` 이 `null` 이 된다 — 조용히 |
| DLQ 가 없다 | 정산 실패의 그물이 워치독 1초 루프 하나다. 「ai 는 성공했는데 server 가 반영 못 함」을 구분할 자리도 없다 |
| 실행 등록이 메모리다 | ai 가 죽으면 **재전달할 근거가 없다**(4절) |

## 3. 1단계 — `heymoa-ai-result` (Standard)

ai 가 **종료와 승인 경계 둘 다**에서 그 구간의 확정 결과를 큐에 싣고, server 가 상시 소비해 행을 만든다. Valkey 는 **순수 라이브 채널**로 남는다.

```
지금 :  스트림 전체 되읽기 → segmentOf 로 구간 자르기 → 행
뒤   :  큐 메시지 하나 = 그 구간                    → 행
```

### 한 메시지 = 한 정산 = 한 트랜잭션

`message.completed` 와 `approval.required` 를 **따로 두지 않는다.** Standard 는 순서를 안 지켜서, 카드 행은 섰는데 그 앞 도구 행이 아직 없는 창이 생긴다. 지금은 한 트랜잭션이라 없던 창이다.

heymoa 의 정산은 원래 **구간 단위**다. 메시지도 구간 단위로 둔다.

```json
{
  "type": "turn.segment",
  "turnId": "...",
  "reason": "APPROVAL_REQUIRED",
  "thinking": ["…"],
  "toolCards": [{ "tool": "…", "content": "…", "status": "…" }],
  "approval": { "approvalId": "…", "tool": "…", "args": "…" },
  "content": null
}
```

`reason` 이 곧 `settle()` 의 `status` 다 — `APPROVAL_REQUIRED` · `COMPLETED` · `FAILED`. `content` 는 완료일 때만 채운다.

### 얻는 것

`segmentOf` · `fallbackTool` · TTL 결합이 **셋 다 사라진다.** ai 가 자기 구간만 보내므로 server 가 스트림을 되읽을 이유가 없다.

방아쇠도 바뀐다 — 브라우저 SSE 연결 → 큐 소비자. **아무도 안 보고 있어도 저장된다.**

## 4. 2단계 — `heymoa-ai-task` (Standard)

시작·재개를 큐로. 지금 ai 의 실행 등록은 **프로세스 안 `asyncio` 태스크 집합이 전부다.**

```python
task = asyncio.create_task(self._run(events, turn_id), name=f"turn:{turn_id}")
self._tasks.add(task)
```

`202` 는 이미 나갔고, ai 가 죽으면 재전달할 근거가 없다. server 는 5분 침묵 뒤 `FAILED(TURN_TIMEOUT)` 로 굳힌다.

**1단계가 먼저인 이유**: 1단계는 server 쪽 소비자만 새로 만들면 되고 ai 는 쓰기가 한 줄 는다. 2단계는 ai 의 **진입 경로**를 바꾸는 일이라 두 레포의 배포 순서가 얽힌다.

## 5. 이미 있어서 안 만드는 것

| | |
|---|---|
| **중복 배달 방어** | `turnRepository.settle()` 의 조건부 UPDATE 가 한 번만 통과시키고 진 쪽은 행을 하나도 안 쓴다. 중지와 완료의 경합도 같은 방어가 판정한다 |
| **server 쪽 outbox** | [APP-587](../APP-587/spec.md) 이 이미 세웠다 |
| **다른 인스턴스의 SSE 에 완료 알리기** | 정산이 커밋 뒤 종료 프레임을 스트림에 쓴다(`appendAfterCommit`) |
| **승인 대기에 워커를 안 붙드는 것** | ai 가 이미 LangGraph `AsyncPostgresSaver` + `interrupt()` + `Command(resume=)` 를 쓴다 |

ACK 는 **DB 커밋 뒤**에 한다.

## 6. 안 하는 것 — 검토하고 버린 것들

| | 왜 |
|---|---|
| **FIFO 큐** | [큐 규격](../../docs/큐-규격.md)이 안 사기로 정했고 근거가 남아 있다. 그리고 `threadId` 그룹이면 같은 대화의 다음 명령이 앞 실행 뒤에 선다. 순서는 `approvalId` 검증이 이미 지킨다 |
| **`generation` · `seq` 식별자** | 체크포인트에서 같은 메시지를 **다시 만들 때**만 필요하다. 지금은 재실행 경로가 없어서(죽으면 실패) 쓸 데가 없다 |
| **취소를 REST + DB 폴링으로** | 지금 Valkey 취소 키를 워커가 **매 이벤트마다** `EXISTS` 로 본다. DB 폴링으로 바꾸면 더 느리고 무겁다 |
| **ai 쪽 outbox · inbox · 소유권 lease · 세대 번호** | Fargate 2태스크에 과하다. 필요해지면 그때 넣는다 |
| **12시간 visibility 대비** | 턴은 5분 침묵이면 죽는다. 무관한 걱정이다 |

## 7. 5초 즉시성을 무엇으로 메우나 — 코드에 대 보고 정했다

큐로 보내면 「ai 가 받았나」를 호출에서 못 안다. **타임아웃을 거는 자리를 옮긴다.**

### 타임아웃이 셋으로 갈린다

| | 묻는 것 | 얼마 | 무엇을 하나 |
|---|---|---|---|
| **접수** | 누가 이걸 **집었나** | 초 단위 | 화면 스피너를 푼다 |
| **완료** | 진전이 **있나** | 5분 | 멎은 턴을 굳힌다 (지금 있는 것) |
| lease | 집은 뒤 **죽었나** | — | **안 만든다** (아래) |

### 접수 신호가 이미 있다 — 새로 만들 것이 없다

처음엔 「소비자가 DB 에 집었다를 남긴다」를 생각했다. **2단계에서는 안 된다** — 그때 소비자는 ai 이고, **ai 는 자기 DB(`heymoa_ai`)를 쓴다.** `agent_chat_turns` 는 server 것이라 ai 가 못 건드린다.

그래서 이미 있는 채널을 쓴다. **ai 가 일을 집으면 그래프가 돌기 전에 프레임을 하나 낸다.**

| 경로 | 첫 프레임 | 근거 |
|---|---|---|
| 신규 턴 | `message_start` | `session.py:74` — `if resume is None: yield TurnStarted(...)` 가 `stream()` 의 첫 줄 |
| 승인 재개 | `tool_approval_resolved` | `chat_message.py:56` — 그래프 `stream()` 에 들어가기 **전에** yield |

둘 다 `KNOWN_EVENTS` 에 이미 있다. **asyncapi 도 web 도 안 건드린다.**

### 판정은 비교 한 줄

```kotlin
// 재개는 옛 카드가 꼬리로 남아 있다. 「이 실행에서 온 프레임」만 접수로 친다.
val accepted = tail != null && !tail.at.isBefore(turn.updatedAt)
if (!accepted && turn.updatedAt.isBefore(now - ACCEPT_WINDOW)) {
    settle(chatId, turnId, Forced.Failed(TurnFailureCode.UPSTREAM_ERROR))
}
```

`turn.updatedAt` 은 **이 실행이 시작된 시각**이다 — 신규는 턴 행을 만들 때, 재개는 `resumeFromApproval(id, now)` 가 갱신한다.

`FailStaleAgentChatTurnsService` 안에 임계 하나가 느는 것이 전부다. **새 컬럼도, 마이그레이션도, 스케줄러도 없다.**

### 덤 — 지금 있는 낭비가 같이 없어진다

같은 비교가 기존 버그성 낭비를 막는다. 지금은 승인 후 재개하면 워치독이 **옛 카드 프레임을 꼬리로 읽어** `terminalStatusOf` 가 `WAITING_APPROVAL` 을 내고, 정산이 매 초 돌았다가 롤백된다.

굳지는 않는다 — `insertIfAbsent` 가 같은 `approvalId` 에 `false` 를 내서(`ToolApprovalRepositoryImpl:36`) `registered = false` → `setRollbackOnly()`. **롤백이 우연히 막아 주고 있었다.** 로그와 트랜잭션만 초당 하나씩 버려졌다.

위 비교를 `terminalStatusOf` 분기 앞에도 두면 그 자리가 없어진다.

### lease 는 안 만든다 — 채팅에서는 재실행을 안 하기 때문이다

큐의 「죽어도 다른 인스턴스가 집어간다」를 채팅에 쓰려면 죽은 턴을 다시 돌려야 한다. **그걸 안 하기로 한다.**

| | |
|---|---|
| 사용자가 이미 토큰 절반을 봤다 | 체크포인트에서 이어 돌리면 LLM 이 같은 문장을 다르게 쓴다 |
| 돈 | 재실행은 그대로 비용이다 |
| 이미 있는 그물 | 정상 종료는 ai 의 `drain()` 이 받는다 (`app.py:36`, 상한은 `stopTimeout: 120`) |

그래서 죽은 턴은 **실패로 굳히고 사람이 다시 누른다.** 지금 동작 그대로다.

**메시지는 받자마자 ACK 한다.** 붙잡으면 visibility 120초가 턴보다 먼저 만료돼 두 번째 인스턴스가 같은 턴을 시작한다. 큐는 「빨리 깨우는 길」이고, 확실하게 만드는 것은 표와 워치독이다.

### 그래서 2단계의 값이 얇아졌다

재실행을 안 하면 `heymoa-ai-task` 가 사는 것은 **배압 관측**과 **배선 통일** 둘인데, 배선 통일은 [PRO-49](https://linear.app/minswon/project/pro-49-회의-분석-요청과-결과를-큐로-9ba81dc6fac7) 로 나갔다. **2단계를 이 이슈에서 뺄지 다시 본다.**

## 8. 남은 열린 결정 하나

**한 건 256KB 를 넘나 — 미측정**

본문 + 생각 + 도구 출력이 한 메시지에 들어간다. 넘으면 S3 오프로드가 붙는다. **재고 나서 정한다.**

## 9. Valkey 에 남는 것

| | 왜 큐로 못 옮기나 |
|---|---|
| **라이브 프레임** | 사용자가 화면에서 실시간으로 본다. 큐는 소비자 하나가 집으면 끝이라 여러 탭·여러 인스턴스로 못 흘린다 |
| **취소 키** | ai 가 매 스텝 읽는 즉시성이 필요하고 방향도 반대다 |

승인 카드도 Valkey 에 계속 쓴다 — 브라우저가 즉시 봐야 한다. 다만 **저장의 근거가 아니게 된다.**

## 10. 성공 기준

- [ ] 브라우저를 아예 안 열고 턴을 돌려도 행이 남는다
- [ ] 승인 대기에서도 그 구간의 행이 큐 경로로 남는다
- [ ] Valkey 스트림을 지운 뒤에도 이미 저장된 행이 그대로다
- [ ] `segmentOf` · `fallbackTool` 이 코드에서 사라진다
- [ ] 같은 구간 메시지를 두 번 배달해도 행이 한 벌이다
- [ ] **ai 가 통째로 죽어 있으면 화면이 몇 초 안에 풀린다** — 5초 HTTP 타임아웃을 잃고도
- [ ] **승인 재개 직후 워치독이 옛 카드로 정산을 돌리지 않는다** — 로그에 「승인 등록에 실패해 카드를 안 세웁니다」가 안 찍힌다
- [ ] `./gradlew spotlessCheck build` 초록
