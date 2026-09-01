# 녹음 소켓이 스스로 다시 붙고, 노트 토픽 여덟 종을 다 안다

- 이슈: [APP-535](https://linear.app/minswon/issue/APP-535) · **heymoa-web**
- 프로젝트: [PRO-43 서버 이중화](../../prd.md)
- 선행: [APP-531](../APP-531/spec.md) — 서버가 재전송을 받아들여야 한다
- **가장 오래 걸린다. 먼저 건다**

## 무엇이 문제인가

**두 갈래 중 한쪽만 재연결한다.**

| 갈래 | 지금 |
|---|---|
| 뷰어 `note-topic-client.ts:42` | ✅ `reconnectDelay: 500` · 지수 백오프 · 상한 30초 |
| **녹음 `socket.ts:56`** | 🔴 **`reconnectDelay: 0`** — 끊기면 그것으로 끝이다 |

그래서 **배포할 때마다 진행 중인 녹음이 죽는다.** 이중화와 무관하게 지금도 그렇다.

`ResendBuffer`(10 MiB · `capture-config.ts:26`)는 이미 `realtime-session.ts:248` 에 배선돼
있고 서버 ACK 도 받는다. **없는 것은 「다시 붙고 못 보낸 것부터 이어 보낸다」 한 조각뿐이다.**

⚠️ 이 이슈가 **`deregistration_delay` 를 줄이는 것을 막는다** ([APP-527](../APP-527/spec.md)).
재연결이 없는데 유예만 줄이면 더 자주 끊길 뿐이다.

## 이렇게 만든다

1. `socket.ts` 의 `reconnectDelay` 를 뷰어 쪽과 같은 모양(지수 백오프 · 상한)으로 켠다
2. 재연결 뒤 `ackThrough` 이후 버퍼를 **순서대로** 다시 보낸다

## 그리고 스키마가 여섯 종만 안다

> 🔴 **2026-09-01 정정 — 이미 여덟 종이다.** `heymoa-web` 의 `note-topic-protocol.ts` 가
> `context-candidates/contract.ts` 의 `contextCandidateChangedSchema`·`contextBatchAppliedSchema`
> 를 가져와 union 에 넣고 있고, `reduceContextEvent` 가 그 본문을 실제로 소비한다.
> **APP-454(`7c6b75f`)가 고쳤다** — 이 묶음을 쓸 때는 6종이었고 그 뒤에 바뀌었다.
> 그래서 **web 쪽에 할 일이 없다.**


`note-topic-protocol.ts` 의 `z.discriminatedUnion` 이 **여섯 종**만 안다 —
`transcript.partial` · `transcript.final` · `meeting.started` · `meeting.ended` ·
`recording.started` · `recording.stopped`.

server 는 여기에 `NoteContextCandidateChanged` · `NoteContextClassificationBatchApplied` 를
더해 **여덟**을 낸다.

`strictObject` 라 모르는 `type` 은 파싱에 실패하고, 그 실패를 `note-topic-client.ts:57` 의
`catch {}` 가 삼킨다. 의도는 맞다 — *"서버 계약 밖 프레임 하나가 이후의 정상 이벤트까지
끊지 않게 한다"*. **그래서 지금은 오류도 안 난다.**

🔴 **순서가 반대면 그 사이에 두 종이 조용히 버려진다.** 릴레이가 먼저 나가면 안 된다.

두 종을 union 에 추가한다. **화면에 쓰는 것은 범위 밖**이다 — 계약만 맞춘다.

## 무엇을 포기했나

**오디오 연결 자체를 옮기지 않는다.** Soniox 소켓은 그 프로세스의 것이다. 목표는
「서버 #2가 이어받는다」가 아니라 **「끊기면 브라우저가 스스로 다시 붙는다」**다.

## 어떻게 실패하나

| | |
|---|---|
| 재전송이 순서를 안 지킨다 | `captureSamples` 가 어긋나 전사 시간축이 틀어진다 |
| 백오프 상한이 없다 | 서버가 오래 죽어 있으면 브라우저가 계속 두드린다 |
| 10 MiB 를 넘긴다 | 앞에서부터 버린다 — 소리를 잃는 것은 열화지만 **녹음이 멈추는 것은 장애다** |

## 다 됐다고 판단하는 기준

- **테스트 먼저**: 재연결 후 `ackThrough` 다음 청크부터 순서대로 다시 나간다
- 녹음 중 서버를 재시작해 **전사가 이어지는지** 눈으로 본다
- 여덟 종 각각 파싱이 성공하는 계약 테스트 · `contract-consistency.test.ts` 통과


---

## 🔴 남긴 결함 — 재개가 첫 거절에 포기한다

이 이슈가 넣은 `reopen` 은 `startSession` 이 한 번 던지면 그 자리에서 `fail()` 한다.
`MAX_REOPEN_ATTEMPTS = 5` 는 **재개에 성공한 뒤 또 끊긴 횟수**를 세는 것이라 이 경로를 안 덮는다.

**서버가 disconnect 를 못 본 경우**(서버 사망·네트워크 분리 — 이중화가 대비하는 그 경우)에
옛 세션이 `ACTIVE` 로 남아 `startSession` 이 `ActiveTranscriptionSessionException` 을 던지고,
그러면 재개가 죽는다. **고치려던 바로 그 경우다.**

`stale-after` 를 줄이는 것과 **짝**이라 [실행 순서](../../docs/실행-순서.md)의
「`stale-after` 를 줄인다」 절에 둘을 같이 적었다. `pro-43` 에서 처리한다.
