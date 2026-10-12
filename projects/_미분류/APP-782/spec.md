# 워크스페이스에서 나가거나 추방된 사람의 연동 토큰을 워크스페이스가 계속 쓰는 문제

> 멤버가 워크스페이스를 나가거나 추방되면, 그 사람이 자기 OAuth 계정으로 연결해 둔 Linear · GitHub 연동을 같은 트랜잭션에서 지운다. 워크스페이스는 떠난 사람의 이름으로 외부 서비스에 더 쓰지 않고, 남은 ADMIN 은 연동 화면에서 「연결 안 됨」을 보고 자기 계정으로 다시 연동한다.

- 이슈: APP-782 (관련: 연동 도입 [APP-68](../../PRO-11-Linear-GitHub-연동-이슈-생성/spec/APP-68/spec.md) · 워크스페이스 스코프 재작업 [APP-104](../../PRO-11-Linear-GitHub-연동-이슈-생성/spec/APP-104/spec.md) · 멤버 역할 변경·추방·나가기 API 와 ADMIN 최소 1명 불변식 APP-379)
- 프로젝트: 없음(미분류)
- 영향받는 서비스: heymoa-server
- 계약 변경: 없음
- 구현: heymoa-server PR #311 (dev `2b18278b`)

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-10-07, 250건 한도 정리). spec 은 따로 쓰지 않았고 plan 문서도 두지 않았다 — 서비스 둘과 핸들러 하나라 순서가 착수 댓글로 충분했다.

- 증상: 연동은 워크스페이스당 제공자별 하나(`uq_tool_connections_workspace_provider`)이고, 토큰은 연동을 수행한 ADMIN 의 OAuth 계정 것이다(`ToolConnection.connectedByUserId`, V9 `connected_by_user_id`). `LeaveWorkspaceService` 와 `RemoveWorkspaceMemberService` 는 멤버 행만 지우고 연동은 건드리지 않았다. 연동 해제(`DisconnectToolService`)는 `requireAdmin` 이라 떠난 본인은 자기 토큰을 끊을 방법이 없었다. 그래서 A 가 자기 GitHub 계정으로 연동한 뒤 추방되면 남은 멤버들이 에이전트 도구로 만드는 이슈 · 코멘트가 계속 A 의 이름으로 GitHub · Linear 에 남았다. A 가 막으려면 각 제공자 설정에서 직접 권한을 철회하는 수밖에 없었다.
- 두 번째 원인(착수 때 코드를 읽다 확인): `CompleteToolConnectionService` 는 ADMIN 을 토큰 교환(외부 HTTP) 전에, 트랜잭션 밖에서 확인한다. 저장(`PersistToolConnectionHandler.upsert`)은 멤버십을 다시 보지도 워크스페이스 락을 잡지도 않았다. 그래서 OAuth 콜백이 도는 사이에 추방되면 추방 뒤에 그 사람의 연동이 저장됐다. 이슈 본문이 우려한 「추방과 동시에 재연동」 경합은 이미 실재했다.
- 고친 방식:
  - 나가기 · 추방이 `WorkspaceMembershipEndedEvent(workspaceId, userId, cause)` 를 낸다. `cause` 는 `LEAVE` · `REMOVE` 다. integration 의 동기 리스너 `RevokeToolConnectionsOnMembershipEnded` 가 같은 트랜잭션 · 워크스페이스 락(`workspaceMemberChangeHandler.lock`) 안에서 그 사람이 이 워크스페이스에 연결한 연동을 지운다. 다른 사람이 연결한 연동과 같은 사람의 다른 워크스페이스 연동은 그대로다.
  - 이슈 본문은 두 서비스가 직접 지우는 것으로 적었지만, workspace 가 integration 을 알지 않게 이벤트로 바꿨다. 지금 의존은 integration → workspace 한 방향뿐이라 반대 방향을 만들지 않았다. 동작과 원자성은 같다.
  - 리스너가 동기인 까닭: 커밋 뒤(`AFTER_COMMIT`)로 미루면 그 사이에 끝난 OAuth 콜백이 다시 저장할 틈이 생긴다. 반대쪽 틈은 `upsert` 가 막는다.
  - `PersistToolConnectionHandler.upsert` 가 같은 워크스페이스 락을 먼저 잡고 ADMIN 을 다시 확인한다(`requireAdmin`). 콜백 도중 추방되면 저장이 추방 뒤로 줄 섰다가 거절되어(`WorkspaceNotFoundException`) 연동이 남지 않는다. 역할 변경도 같은 락을 잡으므로 콜백 중 강등도 막힌다. 락 순서는 추방과 같게 워크스페이스 → 연동 행이다.
  - 해제 사실은 INFO 로그로 남긴다(「떠난 멤버의 도구 연동 해제」: `workspaceId` · `provider` · `connectedByUserId` · `cause` 는 leave/remove).
- 시험: `RevokeToolConnectionsOnMembershipEndedIT` 4건(추방하면 추방된 사람이 연결한 연동이 사라진다 / 스스로 나가도 같다 / 다른 사람이 연결한 연동은 남는다 / 같은 사람이 다른 워크스페이스에 연결한 연동은 남는다)과 `PersistToolConnectionHandlerIT`(추방이 워크스페이스를 잠근 동안 들어온 연동 저장은 추방 뒤에 거절되고 연동이 남지 않는다 — `commitBehind`, 수정 전 실패 · 수정 후 통과 확인). `spotlessCheck build` 는 2,332건 중 2,331건 통과했고, 실패 1건 `DeleteNoteServiceIT` 는 이 변경과 무관하다 — 수정 전 dev(`198f5868`)에서도 3번 모두 실패했다(나노초 `Instant` 와 DB 마이크로초 비교). codex 리뷰 2회 지적 없음.
- 안 한 것:
  - 제공자 쪽 OAuth 권한 철회(revoke API 호출) — 우리 DB 에서 토큰을 지우면 우리는 더 쓸 수 없다. 제공자 계정에 남는 앱 권한은 사용자가 정리할 몫이고, 제공자별 철회 API 배선은 범위를 넘는다.
  - 남은 ADMIN 에게 「재연동 필요」 알림 — 알림 타입 추가는 별도로 판단한다. 연동 상태 조회는 이미 「연결 안 됨」을 돌려준다.
- 이어진 것: 같은 이벤트를 PRO-54 의 위임 회수(`RevokeAgentDelegationsOnMembershipEnded`)도 구독한다. [PRO-54-I01 초안](../../PRO-54-외부-에이전트-연결/docs/issues/PRO-54-I01-delegation-and-personal-token.md)과 [APP-939 spec](../../PRO-54-외부-에이전트-연결/spec/APP-939/spec.md) 참고.
