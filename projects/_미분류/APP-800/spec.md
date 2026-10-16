# 서비스 다섯 곳의 순수 판단 분리 (2차)

> 락·DML·이벤트와 섞여 IT로만 검증되던 다섯 곳에서 판단만 순수 함수로 뺐다. 동작·호출 순서·로그·지표는 그대로다. 1차는 [APP-798](../APP-798/spec.md).

- 이슈: [APP-800](https://linear.app/minswon/issue/APP-800)
- PR: [heymoa-server#317](https://github.com/team-minswon/heymoa-server/pull/317)
- 프로젝트: 없음 (`_미분류`)
- 영향받는 서비스: heymoa-server
- 계약 변경: 없음
- 읽은 문서: server `dev @ 45455f59`

## 설계

| 서비스 | 뺀 것 | 위치 | 지킨 순서 |
|---|---|---|---|
| `PersistTranscriptSegmentHandler` | 늦은 발화 판정 `Accept`/`AcceptInGrace`/`Reject(레벨)` | `transcription/application/LateUtterancePolicy` | 노트→세션 락 → 판정 → 로그 레벨 → throw |
| `StartTranscriptionSessionService` | 열린 세션 인수 판정 `Reuse`/`Interrupt(사유)`/`RecorderDisconnected`/`AlreadyRecording` | `transcription/application/OpenSessionTakeover` | 판정 → `previousStatus` 저장 → `interrupt` → `flush` → 정리 로그 → `startMeetingBy` |
| `ToolApprovalResolutionHandler` | 승인 행 검증(404→403)과 턴 검증 | `agentchat/application/ToolApprovalGate` | `findById` → 승인 검증 → **멤버십(함수 밖)** → `turnId` 가 있을 때만 `findLiveByChatId` → 턴 검증 → claim |
| `GetAgentChatMessagesService` | 라이브 상태 `None`/`CardOnly`/`Rebuild` | `TurnFrames.planLive` | 판정과 `rowsOf` 가 기존 `runCatching` 안 |
| `FailStaleAgentChatTurnsService` | 읽기 실패 타임아웃, 먼저 굳힐지, 낡았는지 | `agentchat/application/StaleTurns` | 굳히기가 `false` 면 아래로 fall-through, `lastSeenByTurn` 쓰기가 `timeOut` 앞 |

## 보안 회귀 지점 — 404와 403의 선후

승인 행이 없거나, 다른 채팅이거나, PENDING 이 아니면 소유자가 달라도 **404** 다. 그래야 승인 id 의 존재를 남에게 흘리지 않는다. `ToolApprovalGateTest` 가 이 네 경우를 고정한다. 멤버십 조회가 두 검증 사이에 있다는 위치는 순수 함수로 못 잡으므로 MockK `verify(exactly = 0)` 로 고정했다(소유자가 다르면 멤버십 0회, 멤버십 거부면 `findLiveByChatId` 와 claim 0회).

IT `클릭 시점에 멤버가 아니면 거절된다` 는 `isInstanceOfAny(AgentChatNotFoundException, RuntimeException)` 로 사실상 아무 예외나 통과했다. 실제로 던지는 `WorkspaceNotFoundException`(HTTP 404 `WORKSPACE_NOT_FOUND`)으로 조였다.

## 검증

- 새 단위 케이스: 트랜스크립션 35건(`LateUtterancePolicyTest` 19, `OpenSessionTakeoverTest` 16), agentchat 36건(`ToolApprovalGateTest` 10, 핸들러 MockK 7, `StaleTurnsTest` 15, `planLive` 4). 구현을 뺀 사본에서 컴파일 실패(빨강)를 확인한 뒤 초록으로.
- `./gradlew spotlessCheck build` 2,460건 실패 0.
- codex 적대적 리뷰: dev 와 줄 단위 대조에서 동작 변경 없음.

## 알려진 갭

- `StaleTurnsTest` 는 판정의 경계만 고정한다. 굳히기가 `false` 일 때 타임아웃 판정으로 내려가는 흐름과 `lastSeenByTurn` 쓰기 순서는 서비스 안에 있고 `FailStaleAgentChatTurnsServiceIT` 16건이 지킨다. 단위로 옮기려면 서비스를 MockK 로 감싸야 한다.
- 열린 세션이 ACTIVE 가 아닐 때 인수 판정의 마지막 분기에 도달하는지 확인했다: 만료 전 READY 이고 남의 세션이거나 시작자가 null(V11 이전 노트)이면 `AlreadyRecording` 이 된다. 단위가 두 경우를 고정한다.
- IT 케이스는 줄이지 않았다. 락·DB 와 함께 지키는 케이스라 단위가 같은 회귀를 지킨다고 확신하지 못했다.

## 이 PR 밖에서 나온 가설 — 확인되지 않음

codex 가 [APP-797](https://linear.app/minswon/issue/APP-797) 쪽에서 같은 `groupKey` 의 아웃박스 행 둘이 한 트랜잭션에 저장되면 커밋 직후 발행이 순서를 뒤집을 수 있다고 지적했다(`PublishOutboxHandler.kt:59`, `claimPendingById` 가 해당 id 만 잠근다; 기존 조회는 `next_attempt_at, id` 순). 재현하지 못했고 이슈로 만들지 않았다. SQS FIFO 의 `messageGroupId` 순서가 필요한 흐름이 한 트랜잭션에 같은 그룹 행을 둘 쓰는지 먼저 봐야 한다.

## 남은 후보

없음. [APP-793](../APP-793/spec.md) 에 적었던 중간 난이도 후보는 이 PR 로 모두 처리했다.

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-10-07, 250건 한도 정리).

- 병합: heymoa-server#317 → dev `cc8c811d`. 병합 시점(2026-10-01)에 CI 체크는 아직 대기 중이었다.
- 배포: 병합 시점에는 하지 않았다. 운영 코드를 건드렸으므로 다음 배포 전에 `운영SHA..배포SHA` 범위를 확인해야 한다(이 변경이 함께 나간다).
- 설계와 달라진 것: 없다.
