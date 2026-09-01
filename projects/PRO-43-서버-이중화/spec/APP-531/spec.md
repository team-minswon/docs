# 전사 세션의 수명을 바로잡는다 — 부당하게 죽지 않고, 재전송을 받아들인다

- 이슈: [APP-531](https://linear.app/minswon/issue/APP-531)
- 프로젝트: [PRO-43 서버 이중화](../../prd.md)
- 영향받는 저장소: **heymoa-server**
- 계약 변경: 없음
- 선행: **없다.** 아무것도 안 기다린다

## 무엇이 문제인가

**전사 세션의 수명을 건드리는 자리 셋.** 앞의 둘은 한 대에서도 버그이고, 셋째는
[APP-535](../APP-535/spec.md) 의 선행이다. 같은 파일 언저리라 한 이슈로 본다.

### ① 기동 복구가 남의 세션을 죽인다

```kotlin
// RecoverTranscriptionSessionsHandler.kt:29
val openSessions = sessionRepository.findAllOpen()
```

**인스턴스 조건이 없다.** 둘째를 띄우면 첫째에서 돌고 있는 회의를 전부 `INTERNAL_ERROR` 로
닫고 `pauseMeeting()` 을 부른다. 재시작은 회의 시작자만 할 수 있고(`Note.kt:101`
`NotMeetingStarterException`), 첫째의 Soniox 소켓은 계속 살아 과금이 이어진다.

🔴 **이것이 2대의 전제 조건이다.** 안 고치고 늘리면 **배포할 때마다 전 사용자의 녹음이 죽는다.**
drain 전략도 첫 단계에서 무너진다.

### ② 재연결 상한이 리셋되지 않는다

`reconnectAttempts` 가 코드에 나오는 곳이 전부다 — 선언(`:1073`) · 비교(`:819`) ·
증가(`:824`) · 로그(`:836` `:873`). **되돌리는 곳이 없다.**

의도는 「연달아 3번 실패하면 포기」인데 실제로는 **세션 시작부터 누적된 평생 3회**다.
같은 파일 `:566` 주석이 왜 아픈지를 스스로 적어 뒀다.

> 유휴 타임아웃·**스트림 상한**·일시 장애는 다시 열면 달라진다 (APP-479).
> 예전에는 업체 코드를 전부 치명으로 보내 5시간 회의가 상한에서 죽었다.

Soniox 스트림 상한은 긴 회의라면 **반드시 닿는다.** APP-479 가 그것을 재시도 대상으로 바꿔
「상한에 닿으면 새 스트림을 연다」가 정상 경로가 됐는데, 카운터를 안 되돌리니 **긴 회의가
첫 번째가 아니라 네 번째 상한에서 죽는다.** 증상이 뒤로 밀렸을 뿐 그대로 남아 있다.

## 이렇게 만든다

### ① 자기가 되살릴 수 있는 것만 본다

`findAllOpen()` → **`findActiveStale(now - staleAfter)`**.

살아 있는 세션은 15초마다 `lastChunkAt` 을 갱신하므로 **어느 JVM 것이든 stale 이 될 수 없다.**
인스턴스 신원을 묻지 않고도 갈린다 — 그것이 이 방법을 고른 이유다.

⚠️ **`READY` 를 빠뜨리지 않는다.** `OPEN_STATUSES = listOf(READY, ACTIVE)`
(`TranscriptionSessionRepositoryImpl.kt:47`) 인데 `findActiveStale` 은 이름 그대로 `ACTIVE` 만
덮는다. `READY` 는 조각이 한 번도 안 온 상태라 `lastChunkAt` 이 없을 수 있어 **다른 술어**가 필요하다.

### ② 성공하면 되돌린다

```kotlin
context.hasActivePartial = false
context.reconnecting = false
context.reconnectAttempts = 0        // ← 이 줄
emitCaptureStateLocked(context, TranscriptionStreamEvent.CaptureState.State.LIVE)
```


### ③ 재전송된 조각을 받아들인다

서버는 `Ack(throughChunkSeq)` 를 이미 보낸다 (`TranscriptionStreamHandler.kt:236`,
`TranscriptionServerMessage.kt:37`). 브라우저의 `ResendBuffer` 도 그것을 받아 잘라낸다.
**그런데 같은 `chunkSeq` 가 다시 왔을 때 버리는 코드가 없다.**

브라우저에 재전송을 켜면([APP-535](../APP-535/spec.md)) 경계에서 **같은 소리가 두 번 Soniox 로
간다.** 글자가 겹친다.

수신부에서 이미 처리한 `chunkSeq` 이하면 **조용히 버린다.** 오류가 아니다 —
재전송은 중복을 전제한다.


**열린 질문**: 재연결이 같은 전사 세션을 이어받나, 새 세션을 여나. 새 세션이면 `chunkSeq` 가
다시 1부터라 중복 자체가 없다. 착수 시 `connect` 경로를 먼저 읽고 정한다 — 답에 따라
**이 조각이 한 줄이거나 없어질 수도 있다.**

## 무엇을 포기했나

**인스턴스 신원을 세션 행에 적지 않는다.** `owner_instance_id` 를 두면 정확하지만, 그 값을
누가 언제 지우나가 새 문제가 된다 — 인스턴스가 그냥 죽으면 영영 안 지워진다.
**시간이 그것을 대신한다.**

## 범위 밖

- 브라우저 쪽 재연결·재전송 — [APP-535](../APP-535/spec.md)
- 기동 복구가 닫은 세션을 사용자가 이어받는 흐름
- DRAINING 수명주기 — 📌 [안 하는 것](../../docs/안-하는-것.md)에 대기 중

## 어떻게 실패하나

| | |
|---|---|
| `staleAfter` 가 너무 짧다 | 잠깐 끊긴 회의를 멋대로 끝낸다. **브라우저 재연결 시간보다 넉넉해야 한다** |
| `READY` 를 안 덮는다 | 시작만 하고 버려진 세션이 노트를 영영 잠근다 |
| 카운터를 락 밖에서 되돌린다 | 재연결 판정과 경합한다 — `reconnectOrFailLocked` 와 같은 락 안이어야 한다 |

## 다 됐다고 판단하는 기준

- **테스트를 먼저 쓴다.** ⑴ 다른 인스턴스가 방금 조각을 받은 세션을 기동 복구가 **안 닫는다**
  ⑵ 재연결 성공 → 실패를 **4회** 반복해도 세션이 살아 있다. 지금 코드로 돌리면 **빨간불**이다
- 두 JVM 을 같은 DB 에 붙여 둘째를 띄웠을 때 첫째의 녹음이 살아 있다
- 같은 `chunkSeq` 를 두 번 보내면 두 번째가 Soniox 로 안 나간다
