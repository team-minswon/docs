# discovery 가 ai 가 따라가는 회의를 목록 밖이어도 싣기

> 녹음을 멈춘 열린 회의 때문에 ai 가 회의마다 `/transcript` 를 끝없이 묻지 않는다. ai 가 따라가는 회의 id 를 discovery 에 실어 보내면 server 가 진행 중 목록 밖이어도 상태를 같이 돌려준다.

- 이슈: [APP-710](https://linear.app/minswon/issue/APP-710)
- 프로젝트: 없음(미분류)
- 영향받는 서비스: heymoa-server · heymoa-ai
- 계약 변경: 내부 `GET /internal/v1/notes/transcript-cursors` 에 선택 쿼리 `noteId`(반복, 최대 200). 응답 모양은 그대로
- 근거 계약·ADR: 내부 discovery 계약. 기준은 [slo.md](../../PRO-51-실시간-전사-끊김-복구/docs/slo.md) 「ai 실시간 추적」 줄(L1 · 멈춘 회의당 반복 조회 0)
- 읽은 문서: docs `origin/main`, ai `docs/design/live-lane.md`
- 구현: heymoa-server PR #295 (머지 `15329a31`) · heymoa-ai PR #189 (머지 `d1da35f7`)

## 문제

discovery 는 녹음 세션이 살아 있는 회의와 끝난 지 30분 안의 회의만 준다. ai 는 목록에서 빠진 회의가 「녹음 중지(할 일 없음)」인지 「끝났는데 ai 가 놓침(경계 저장 필요)」인지 가릴 수 없어, 경계 없는 회의마다 `/transcript` 를 직접 물었다.

| 실측 | 값 | 어떻게 |
|---|---|---|
| 09-27 멈춘 열린 회의 | 13개 · 합계 초당 약 20회 빈 조회 | Tempo `/internal/v1/notes/*/transcript` |
| 09-27 임시 조치 뒤 | 회의당 최대 5분에 한 번 | ai 휴면(`_Rest`, `live.max_unlisted_skips`) |

## 설계

- **server:** `transcript-cursors` 가 `noteId` 를 반복으로 받는다(`@Size(max=200)`). 조건은 기존 「진행 중 또는 30분 안에 끝남」 **또는** `note.id in followed`. 빈 값·형식이 틀린 id 는 조용히 빠지고, 중복은 한 번만 나간다. 삭제된 노트는 응답에 없다.
- **ai:** 원장의 경계 없는 회의 id 를 200개씩 나눠 discovery 에 싣는다. 목록이 「멈춤」이라고 답한 회의는 잠그지도 묻지도 않는다. 목록이 답하지 못한 회의(목록 실패 tick, 옛 server, 사라진 노트)만 정본 `/transcript` 로 가린다. 임시 휴면 로직과 설정 둘을 걷어낸다.
- **경계 뒤 「안 끝남」 목록:** 경계를 저장한 회의에 목록이 「안 끝남」을 주면 잠근 뒤 `/transcript` 로 확인한다(계약 위반을 조용히 삼키지 않는다).

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| server 가 중지 회의를 모두 목록에 싣고 확인 칸(마이그레이션)으로 지우기 | ai 가 아는 회의만 필요하다. 스키마 없이 같은 효과 |
| server→ai push | 알림 실패 재전송 경로가 새로 필요하고 결국 같은 목록이 또 필요하다 |
| 휴면(임시 조치) 유지 | 비용은 거의 0 이지만 구조의 구멍(목록이 버린 정보를 회의별 조회로 메움)이 남는다 |

## 범위 밖

- 오래 멈춘 회의의 자동 종료(제품 판단). 멈춘 회의 N 개는 discovery 요청을 N/200 회로 늘린다
- docs openapi 미러는 구현 뒤 contracts 흐름으로 반영

## 배포 순서와 되돌리기

- **server 먼저, ai 다음.** 새 server + 옛 ai 는 쿼리가 없어 예전과 같다. 새 ai + 옛 server 는 판정은 맞지만 멈춘 회의마다 매 tick `/transcript` 를 물어 09-27 이전 부하로 돌아간다.
- 되돌리기: ai 를 먼저 되돌리고 server. 스키마 없음.

## 열린 질문

없습니다

## 성공 기준

- [x] server 시험(먼저 빨강): 멈춘 회의·30분 창 밖 종료 회의가 `noteId` 로 실리면 응답에 있다 · 없으면 예전 목록만 · 200 초과 400
- [x] ai 시험(먼저 빨강): 멈춘 회의 600 tick 동안 잠금·조회 0 · 늦게 확정된 꼬리를 놓치지 않는다 · 옛 server 와 짝이면 판정 없이 ACTIVE 유지
- [x] 운영 배포 뒤 멈춘 회의의 `/internal/v1/notes/*/transcript` 반복 조회 0 — 09-29 server td:57(16:03)·ai(16:13) 뒤 Prometheus `http_server_request_duration_seconds{http_route="/internal/v1/notes/{noteId}/transcript"}` 0, `transcript-cursors` 초당 1.95(ai 두 대 × 1초, 배포 전과 같음), WARN·ERROR 0
- [x] 두 저장소 verify 통과

## 구현 기록

- 방향 확정(2026-09-29, 사용자 합의): 이슈 본문의 「확인 칸·마이그레이션」안과 ai 메모리 「쉼」안을 버리고, ai 가 따라가는 회의 id 를 discovery 쿼리로 보내는 안.
- 본문안을 버린 이유: APP-451 불변식 ⑥(ai 가 창보다 오래 내려가 있던 사이 시작·종료된 회의는 실시간 분석 대상이 아니다)을 바꾸게 되고, ai 응답 모델이 `extra="forbid"` 라 응답 필드를 더하면 옛 ai 가 매 tick 멈춘다. 그래서 응답 모양은 그대로, 쿼리만 더했다.
- 09-27 임시 조치(ai #179, 1·3·7… tick 늘려 묻기, `max_unlisted_skips`)는 이 구현이 걷었다.
- 운영 반영: server `15329a31` td:57 2026-09-29 16:03 KST → ai `d1da35f7` 16:13 KST.
- 배포 뒤: 회의별 `/internal/v1/notes/{noteId}/transcript` 0, `transcript-cursors` 초당 1.95(대기 회의가 200 아래라 분할 1회). 15분 WARN·ERROR 0.
- 시험: server `in` 조건을 빼면 IT 2건 빨강, ai 새 시험 12건 빨강을 먼저 확인했다.
- codex 로 받아들인 것: P1 첫 배치(150토큰·15초) 전에 멈춘 짧은 회의는 ai 원장에 행이 없어 꼬리를 안 읽는다(이전부터 있던 경로, 회의 분석이 받음). P2 둘(혼합 버전 부하, 분할 반복)은 배포 순서·규모로 받음.
