# 끝난 턴의 도구·승인 표시 규칙

> 끝난 에이전트 채팅 턴에서 결과 없는 도구 줄이 돌지 않고, 승인까지 받은 쓰기는 「확인 필요」로 서며, 실시간 화면과 새로고침 뒤 히스토리가 같은 규칙 하나로 그린다.

- 이슈: [APP-724](https://linear.app/minswon/issue/APP-724) — 관련 [APP-721](https://linear.app/minswon/issue/APP-721) · [APP-722](https://linear.app/minswon/issue/APP-722)
- 프로젝트: 미분류
- 영향받는 서비스: heymoa-web
- 계약 변경: 없음
- 근거 계약·ADR: `contracts/specs/asyncapi-web-server.yml` 의 채팅 턴 스트림(종료 프레임 `message_end`·`turn_failed`·`turn_cancelled`, `tool_call_result`, `tool_approval_resolved`) · `contracts/specs/openapi3-server.yml` 의 `GET …/messages`(`activeTurn`·`lastTurn`·행의 `turnId`·`toolEvent`)
- 기준: 신뢰성 기준 D-29 의 N3 — 끝나지 않거나 거짓인 표시가 없다. 나간 쓰기를 「안 함」으로 그리지 않는다
- 읽은 문서: docs `origin/main @ 1222367`

## 문제

dev web(`origin/dev @ 5ea3d5c`)의 코드를 읽어 확인한 사실이다. 실측 화면은 없다.

| 자리 | 지금 모습 | 코드 |
|---|---|---|
| 실시간, 결과 프레임을 못 받고 끝난 도구 줄 | `status` 가 `null` 로 남는다. 도구 줄의 점은 `status` 만 보고 `null` 이면 돌아가는 아이콘을 그린다 — 턴이 끝났는지(`live`)를 안 본다. 끝난 턴에 스피너가 영원히 돈다 | `lib/chat/stream-protocol.ts` 의 `turn_failed`·`turn_cancelled`·`endStream`, `components/chat/chain-of-thought.tsx` 의 `StepRow`·`Dot` |
| 실시간, 승인 뒤 결과를 못 받고 끝난 쓰기 | 위와 같다. 쓰기가 나갔는지 모르는 자리인데 「도는 중」으로 보인다 | 같음 |
| 실시간, 승인 `202` 를 받은 뒤 재연결이 실패해 끝난 카드 | 카드가 「승인을 처리하지 못한 채 대화가 끝났습니다」로 굳는다. server 는 `202` 전에 승인을 확정하고 재개를 넘겼으므로 쓰기가 나갔을 수 있다 — 거짓 표시다 | `lib/chat/use-tool-approval.ts` 의 `ENDED_REASON` 갈래, `components/chat/personal-chat.tsx` 의 `resolveApproval` |
| 히스토리, 승인은 기록됐는데 결과 행이 없는 끝난 턴 | 「승인함」 한 줄만 서고 그 쓰기가 어떻게 됐는지 말이 없다. 실시간 화면과 다른 규칙이다 | `components/chat/chat-thread.tsx` 의 `groupHistory`·`toStepBlock` |

승인 카드 쪽에서 이미 닫혀 있는 것도 확인했다.

- 실시간으로 턴이 실패·중지로 끝나면 `useToolApproval` 이 카드를 무효화해 버튼을 지운다.
- 새로고침 뒤 끝난 턴에는 카드가 서지 않는다. `lastTurn.pendingApproval` 은 `WAITING_APPROVAL` 에서만 오고, 카드는 `activeTurn` 이 있을 때만 세운다.
- 남는 것은 승인 대기로 스트림이 닫힌 탭에서 server 가 턴을 끝낸 경우다. 이 탭은 종료 신호를 받지 못한다(스트림도 없고 히스토리 조회도 꺼져 있다). 누르면 server 가 `APPROVAL_NOT_FOUND` 로 거절하고 카드가 버튼 없이 굳는다. 이 경우는 범위 밖으로 둔다(아래).

히스토리에는 결과 없는 조회 도구 행이 아예 없다. server 는 `tool_approval_resolved` 와 `tool_call_result` 에서만 TOOL 행을 쓴다(`heymoa-server` 의 `ToolApprovalEventHandler`). 그래서 실시간의 「중단됨」 조회 줄은 히스토리에 다시 설 수 없다.

## 설계

### 규칙 하나

`lib/chat/blocks.ts` 에 끝난 턴의 블록 목록을 닫는 순수 함수 하나를 둔다. 입력은 한 턴의 블록 목록이고, 출력도 블록 목록이다.

1. `status` 가 없는 도구 블록은, 같은 `toolCallId` 의 승인 블록이 `APPROVED` 면 「확인 필요」(`unknown`), 아니면 「중단됨」(`stopped`)이 된다.
2. `APPROVED` 승인 블록인데 같은 `toolCallId` 의 도구 블록이 없으면, 그 승인 바로 뒤에 「확인 필요」 도구 블록을 하나 세운다. 이름·요약은 승인 블록에서 가져온다.
3. 끝을 server 가 말하지 않은 경우(재연결 포기, `STREAM_INTERRUPTED`)는 턴이 아직 돌 수 있으므로 1의 「중단됨」 대신 전부 「확인 필요」로 닫는다. 도는 표시는 남기지 않되 멈췄다고 단정하지도 않는다.
4. 나머지 블록은 그대로다. 바뀔 것이 없으면 같은 배열을 돌려준다.

`unknown`·`stopped` 는 화면만의 값이다. 계약의 `status`(`success`·`error`)에는 넣지 않는다.

### 부르는 자리

- **실시간**: `ChatThread` 의 `StreamBlocks` 가 `stream.phase` 가 `done`·`failed`·`cancelled` 일 때 이 함수를 지난 블록을 그린다. 리듀서 상태는 바꾸지 않는다 — 끝나는 길(종료 프레임·중지·재연결 포기)이 여럿이라, 그리는 자리 하나에서 거는 편이 빠뜨릴 곳이 없다.
- **히스토리**: `groupHistory` 가 묶음마다 그 묶음 행들의 `turnId` 를 든다. `turnId` 가 지금 도는 턴(`activeTurn.turnId`)과 다르면 끝난 턴이고, 같은 함수를 지난다. `ChatThread` 는 `personal-chat.tsx` 에서 도는 턴 id 를 받는다. 도는 턴의 행은 건드리지 않는다 — 승인 뒤 실행 중인 쓰기를 「확인 필요」로 바꾸면 그것이 거짓 표시다.
- **히스토리의 짝 맞추기**: 히스토리 행에는 `toolCallId` 가 없다. `APPROVED` 승인 행 뒤에 오는 첫 결과 행을 그 승인의 짝으로 묶는다(같은 id 를 준다). server 는 승인 뒤 재개에서 그 승인된 도구를 먼저 실행하고 결과를 쓰므로 순서로 짝이 맞는다. 짝이 없으면 규칙 2가 「확인 필요」 줄을 세운다.

### 승인 202 뒤의 끝

- `personal-chat.tsx` 의 `resolveApproval` 이 `202` 를 받으면 스트림 상태에 그 승인 블록의 결정을 먼저 적고(`seed`) 다시 붙는다. 앞 스트림이 아직 안 닫혔으면 `open` 이 시작 상태를 버리므로 시작 상태에만 싣지 않는다. server 가 `202` 전에 결정을 확정했으므로 사실이다. 이후 `tool_approval_resolved` 가 같은 값을 다시 적는다.
- `202` 뒤 재접속 스트림의 실패는 승인 실패로 돌려주지 않는다. 돌려주면 훅이 보낸 기록을 지워 카드가 「중단됨」으로 굳는다.
- `useToolApproval` 은 보낸 결정을 기억한다. 승인(`APPROVED`)을 보낸 카드가 비정상 종료로 굳으면 사유를 「확인 필요」로 쓴다. 보내지 않았거나 거절을 보낸 카드는 「중단됨」으로 굳는다. 둘 다 버튼이 없다.

### 화면 문구

`components/chat/chain-of-thought.tsx` 의 도구 줄은 `stopped` 면 「중단됨」, `unknown` 이면 「확인 필요」를 한 줄로 덧붙이고, 점은 돌지 않는 정지 점으로 그린다. 오류 색(`error`)은 쓰지 않는다 — 실패한 것이 아니라 끝을 모르는 것이다.

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| server 가 끝난 턴의 PENDING 승인 행을 마이그레이션과 정산으로 닫는다 | server 는 이미 끝난 턴의 카드를 `APPROVAL_NOT_FOUND` 로 거절한다(`ToolApprovalResolutionHandler`). 화면 문제는 web 규칙 하나로 닫히고, 계약·데이터를 바꿀 까닭이 없다 |
| 리듀서가 종료 프레임마다 블록을 닫는다 | 끝나는 길이 `turn_failed`·`turn_cancelled`·`message_end`·`endStream` 두 갈래로 여럿이라 한 곳을 빠뜨리면 그 길만 돈다. 히스토리는 리듀서를 안 지나므로 규칙이 두 벌이 된다 |
| 끝난 턴의 결과 없는 조회 줄을 실시간에서도 지워 히스토리와 모양을 맞춘다 | 멈춘 자리를 감추는 것이다. 사용자는 무엇을 하다 끝났는지 볼 수 있어야 한다. 히스토리에 없는 것은 server 가 시작 행을 저장하지 않아서이고, 그것을 맞추려 화면에서 지우지 않는다 |
| 승인 대기 탭이 대화 목록 폴링(`runningTurn`)으로 server 쪽 종료를 알아챈다 | 종료 신호가 없는 경우를 새 신호로 메우는 일이라 이 이슈의 규칙과 별개다. 지금도 누르면 버튼 없이 굳는다 |

## 범위 밖

- 승인 요청은 server 가 받았는데 응답만 잃은 경우(네트워크 단절). 화면은 결과를 모르는 재시도 가능 오류로 읽어 카드를 다시 연다. 누르면 server 가 거절하고, 새로고침하면 히스토리가 「확인 필요」로 그린다. 신호 없는 자리라 넷째 안과 같은 부류다.

- 승인 대기로 스트림이 닫힌 탭이 server 쪽 종료를 누르기 전에 알아채는 것. 위 표의 넷째 안이다. 필요하면 별도 이슈로 판정한다.
- 결과 없는 조회 도구 줄을 히스토리에 세우는 것. server 가 `tool_call_start` 행을 저장해야 하고 계약이 바뀐다.
- 실패 사유별 문구 정비. [APP-722](https://linear.app/minswon/issue/APP-722) 는 새 실패 코드를 만들지 않는다.

## 실패와 되돌리기

- 가장 나쁜 실패는 도는 턴의 줄을 「중단됨」·「확인 필요」로 바꾸는 것이다. 실시간은 phase 가 끝난 값일 때만, 히스토리는 행의 `turnId` 가 도는 턴과 다를 때만 거는 것으로 막고, 두 경우 모두 시험으로 고정한다.
- 둘째는 나간 쓰기를 「중단됨」으로 그리는 것이다. 승인 블록의 결정이 `APPROVED` 인가 하나로 가르고, `202` 를 받은 순간 그 결정을 적어 이 판정이 재연결 실패에도 선다.
- 화면만 바뀌고 데이터는 안 바뀐다. 되돌리기는 web 커밋 되돌리기 하나다.

## 열린 질문

없습니다

## 성공 기준

- [ ] 결과 없는 조회 도구 줄과 승인받은 쓰기 줄이 있는 채로 턴이 실패하면, 조회 줄은 「중단됨」, 쓰기 줄은 「확인 필요」이고 돌아가는 아이콘이 없다
- [ ] 같은 턴을 히스토리 행으로 다시 그려도 승인받은 쓰기가 「확인 필요」로 선다
- [ ] 도는 턴의 히스토리 행은 바뀌지 않는다
- [ ] 끝난 턴의 승인 카드에 버튼이 없고, 승인 `202` 를 받은 뒤 끝난 카드는 「확인 필요」다
- [ ] heymoa-web 에서 `pnpm test:run && pnpm verify` 가 통과한다
