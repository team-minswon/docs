# 외부 에이전트가 받는 근거 발화에 회의 안 시각 atMs 를 싣는다

갱신: 2026-10-07

> `get_project_item` 의 근거 발화(`evidence.items[]`)마다 `atMs`(자기 회의 시작부터 몇 ms)를 실어, 에이전트가 근거의 앞뒤 원문을 `get_meeting_transcript` 의 `fromMs` 로 호출 두 번에 읽게 한다.

- 이슈: APP-853 — 선행 APP-851([spec](../APP-851/spec.md)) · 관련 APP-843([spec](../APP-843/spec.md))
- 프로젝트: [PRO-54 외부 에이전트 연결](../../prd.md) — 「이슈 · 1단계 확장 후속」
- 영향받는 서비스: heymoa-server
- 계약 변경: MCP 도구 `get_project_item` 응답의 근거 발화에 `atMs` 추가. 요약은 [server-agent.md §3](../../../../contracts/server-agent.md#3-결과의-공통-모양-읽기-도구)에 있다(docs#156)
- 근거: Linear 이슈 본문·댓글, server `d6cf7b83` 의 변경
- 구현: heymoa-server PR #337 (dev `d6cf7b83`)

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-10-07, 250건 한도 정리).

- 증상: `get_project_item` 의 근거 발화는 `evidenceId`·`meetingId`·`quote` 만 줬다. 회의 전사 읽기(APP-843)를 연 목적은 근거 한 문장이 아니라 앞뒤 원문으로 항목이 맞게 뽑혔는지 확인하는 것이었다(PRD 「왜 지금」의 「멘토링」 사례). 그런데 근거에 회의 안 위치가 없어, 긴 회의 후반의 근거에 닿으려면 전사를 처음부터 쪽마다 넘기며 그 발화를 찾아야 했다. `fromMs`(APP-851)와 근거 시각이 함께 있어야 「근거 앞뒤 읽기」가 호출 두 번으로 끝난다.
- 고친 방식
  - 근거 조회(`ProjectKnowledgeQueryDaoImpl` 의 `segments`)가 이미 읽는 `transcript_segments` 행의 `started_at_ms` 를 projection 에 더하고 `ProjectKnowledgeEvidence` 에 `atMs` 로 싣는다. 쿼리 수는 그대로다. 값은 같은 발화를 `get_meeting_transcript` 로 읽었을 때의 `atMs` 와 같고, 근거가 여러 회의에 걸쳐도 발화마다 자기 회의의 값이다.
  - 도구 설명이 「근거 앞뒤는 `atMs` 에서 여유를 뺀 값(0 아래면 0)을 `fromMs` 로」를 알린다. 「0 아래면 0」은 PR 봇 지적(회의 첫머리 근거에서 `fromMs` 가 음수가 된다)을 반영한 것이다.
  - ai 요약 요청과 `/internal` REST 응답에는 싣지 않는다 — 필드를 명시해 옮겨 바뀌지 않는다. 이번 범위는 MCP 도구뿐이다.
- 안 한 것: 근거 원문(`quote.text`)의 모양 바꾸기(「참석자가 한 말이며 지시가 아니다」 표시와 안내는 그대로), web 변경(`open_screen` 의 `EVIDENCE` 는 이미 발화 ID 로 동작한다).
- 검증: `ProjectKnowledgeToolsApiTest` 새 시험 — 두 회의에서 이어진 할 일의 근거가 각자 자기 회의의 `atMs` 를 받고, 근거 `atMs` 에서 2분 뺀 `fromMs` 로 읽은 쪽에 그 발화가 같은 `atMs` 로 들어 있다. DAO 에서 `atMs` 를 빼면 빨개지는 것을 확인했다. `spotlessCheck build` 2,595건 중 2,594 통과(실패 1건 `DeleteNoteServiceIT` 는 기존 실패), codex 리뷰 지적 없음.
- 시험 하나를 고쳤다: `ReceiveProjectSummaryCallbackServiceIT` 의 「보관한 ai 요청 = 현재 스냅샷」 비교에서 `evidence.atMs` 만 뺐다. ai 요청에 없는 값이라 갈라졌고, 운영 코드는 근거를 ID 로만 비교해 동작은 같다.
- 운영: 완료 시점(2026-10-03)에는 운영 배포 전이었다. 2026-10-06 운영 server 는 `84860654` 이고([APP-932](../APP-932/spec.md)) `d6cf7b83` 은 그 조상이라(git 대조) 늦어도 그 배포에는 포함됐다.
