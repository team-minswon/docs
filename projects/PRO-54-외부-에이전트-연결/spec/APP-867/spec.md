# 외부 에이전트 연결의 사용 내역에서 회의 도구를 한국어 이름으로 보이고 최근 8개부터 펼친다

갱신: 2026-10-07

> 사용 내역의 도구 이름 표(`TOOL_LABEL`)에 빠졌던 회의 도구 둘을 채우고, 내역이 한꺼번에 다 펼쳐지지 않게 최근 8개만 먼저 보이고 「더 보기」로 8개씩 늘린다.

- 이슈: APP-867 — 관련 APP-843([spec](../APP-843/spec.md), 도구를 더한 이슈) · APP-825(사용 내역 API)
- 프로젝트: [PRO-54 외부 에이전트 연결](../../prd.md) — 「이슈 · 1단계 확장 후속」
- 영향받는 서비스: heymoa-web
- 계약 변경: 없음. server 의 사용 내역 API(쪽 크기 20)는 그대로다
- 근거: Linear 이슈 본문·댓글, web `5db69cd` 의 변경
- 구현: heymoa-web `5db69cd` (dev squash → `main` fast-forward)

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-10-07, 250건 한도 정리).

- 증상과 원인
  - 사용 내역은 MCP 도구 이름을 화면용 이름으로 바꾸는 표(`components/settings/agent-connections-settings.tsx` 의 `TOOL_LABEL`)로 보여 준다. 회의 목록·회의 전사 도구(APP-843)를 server 에 더할 때 이 표에 두 줄을 넣지 않아 `list_meetings`·`get_meeting_transcript` 가 영어 원문으로 나왔다. 표에 없는 이름은 빈칸 대신 원문을 보이는 설계다.
  - server 가 한 쪽에 20개를 주고 화면이 받은 것을 모두 펼쳐, 내역이 길게 늘어졌다.
- 고친 방식
  - `TOOL_LABEL` 에 `list_meetings`(회의 목록)·`get_meeting_transcript`(회의 전사)를 더했다.
  - server 쪽(20개)은 그대로 읽고 화면에 보이는 수만 8개씩 늘린다(`USAGE_STEP`). 「더 보기」는 읽어 둔 것을 먼저 더 보이고, 다 보였을 때만 server 의 다음 쪽을 읽는다. 다음 쪽을 못 읽은 뒤 다시 누르면 읽기만 다시 하고 8개를 더 펼치지 않는다(codex 리뷰 P2).
  - 기존 동작은 그대로다 — 실패 배지, 빈 상태, 다음 쪽 실패 뒤 「더 보기」로 다시 시도.
- 안 한 것: server 사용 내역 API 의 쪽 크기 변경(화면에서 나눠 보여 주는 것으로 충분하다). 사용 내역에 인자·결과 본문 보이기(server 가 남기지 않는다 — APP-825).
- 앞으로: MCP 도구를 server 에 더하거나 이름을 바꾸면 이 표도 함께 고친다. [server-agent.md §6](../../../../contracts/server-agent.md#6-바뀌면)의 표에 같이 적어 두었다.
- 검증: vitest 새 시험 둘(8 → 16 → 20 으로 늘고 회의 도구가 한국어 이름으로 보인다 / 다음 쪽을 못 읽은 뒤 재시도가 24 에서 멈춘다) — 각각 되돌리면 빨개진다. `test:run`(2,015) · lint · typecheck · build 통과, e2e `agent-connections`·`deep-links` 6건 통과(시드 24개가 8 → 16 → 24 로 펼쳐진다). codex 리뷰 두 번째 회차는 지적 없음. 설계와 달라진 것은 없다.
- 미확인·안 돌린 것: 전체 e2e 는 돌리지 않았다(이 화면과 딥링크를 보는 두 파일만). 목 시드(`lib/mocks/db.ts`)의 사용 내역에는 회의 도구가 없어 목 화면에서는 새 이름이 보이지 않는다 — 이름은 vitest 가 본다.
- 운영: dev squash → `main` fast-forward, Vercel Production 배포 성공(`5db69cd`, 2026-10-05).
