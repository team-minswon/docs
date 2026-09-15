# 채팅 스트림 훅이 언마운트 뒤에도 서버에 다시 붙는다

> 개인 채팅의 SSE 훅이 언마운트될 때 연결만 끊고 루프를 안 버려서, 끊긴 EOF 를 재연결 신호로 읽고 최대 여섯 번(45초) 서버에 다시 붙는다. 테스트 스위트에서는 이 늦은 재연결이 뒤 테스트의 목에 섞여 「B에 들렀다 A로」가 간헐적으로 깨진다. 언마운트를 대화 갈아끼우기와 같은 「버리기」로 만든다.

- 이슈: [APP-558](https://linear.app/minswon/issue/APP-558) — [APP-557](https://linear.app/minswon/issue/APP-557) 병합 관문에서 발견
- 프로젝트: 없음 (`_미분류`). 훅은 [PRO-40](../../PRO-40-범위-지정-채팅-구현/prd.md)·[PRO-44](../../PRO-44-AgentChat-기능-Redis-Streams-로-개선/prd.md) 가 만들었다
- 영향받는 서비스: heymoa-web
- 계약 변경: 없음
- 근거 계약·ADR: [asyncapi-web-server.yml](../../../contracts/specs/asyncapi-web-server.yml) agent 채팅 SSE 구간(재연결은 `after` 로 이어받는다)
- 읽은 문서: docs `origin/main @ bc2bf74`

## 문제

`lib/chat/use-chat-stream.ts` 의 언마운트 정리는 `controllerRef.current?.abort()` 와 idle 타이머 정리뿐이다. `open()` 루프는 abort 로 끊긴 EOF 를 「턴은 살아 있으니 다시 붙는다」로 읽고 `RECONNECT_BACKOFF_MS` 시간표(1·2·4·8·15·15초)대로 `getEventStream` 을 다시 연다. 루프를 버리는 표식 `runIdRef` 는 `reset()` 만 올린다.

두 곳에서 드러난다.

| 어디 | 무엇 |
|---|---|
| 실제 앱 | `PersonalChatProvider` 는 워크스페이스 셸에 살아 워크스페이스를 떠날 때 내려간다. 그 뒤 최대 45초 동안 화면 없이 SSE 를 다시 열고 상태를 갱신한다 |
| 테스트 | `personal-chat.test.tsx` 는 스트림을 붙잡은 채 끝나는 테스트가 열 개다. 각 테스트가 언마운트된 +1·+3·+7초에 재연결이 뒤 테스트가 공유하는 `state.resumeUrls` 목에 쌓여 「B에 들렀다 A로」의 URL 수 2 가 5 로 보인다. 단독 실행은 파일이 1초대에 끝나 첫 재연결이 파일 종료 뒤라 안 보인다 |

이슈 본문의 「메시지 수 2」는 오기다. 단언은 열린 스트림 URL 수다.

## 설계

「버리기」를 한 함수로 모으고 언마운트가 그것을 쓴다.

```
discard():
  runIdRef += 1          ← 버려진 루프가 어느 await 에서 풀리든 isCurrent() 에서 빠진다
  controller.abort()     ← 열린 연결을 지금 끊는다
  wake()                 ← 백오프 잠을 지금 깨운다 (기다렸다 빠지지 않게)
  손잡이 둘 비움, running 내림, idle 정리
reset() = discard() + 상태 초기화
언마운트 = discard()
```

`stop()` 은 그대로다 — 사용자의 중지는 「취소됨」으로 접어야 하는 다른 사건이다. `reset()` 이 `stop()` 을 부르던 것은 `discard()` 로 바뀐다. 사용자 중지 플래그는 `open()` 이 시작할 때 다시 내리므로 결과가 같다.

훅의 소비자는 `PersonalChatProvider` 하나이고 다른 SSE 재연결 루프는 레포에 없다(`getEventStream` 사용처가 이 훅뿐). 그래서 훅 하나로 닫힌다.

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| 테스트마다 목을 비우거나 재시도 옵션 | 이슈가 「재시도로 덮지 않는다」고 못박았고, 원인이 제품 코드다 |
| 언마운트에서 `stop()` 호출 | 사용자 중지로 읽혀 상태를 「취소됨」으로 접는다. 화면이 없는데 상태를 만들 이유가 없다 |
| 재연결 시간표를 줄임 | 누수는 남고 증상만 짧아진다 |

## 범위 밖

- 재연결 시간표 값 자체(주석대로 실측 뒤 정한다).
- `personal-chat.test.tsx` 의 공유 목 구조.
