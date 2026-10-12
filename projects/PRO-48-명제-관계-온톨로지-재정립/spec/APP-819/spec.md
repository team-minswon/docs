# 끝난 회의의 실시간 dispatch 정지를 ERROR 로 세는 문제

갱신: 2026-10-07

> 지워졌거나 끝난 회의의 실시간 dispatch 정지(`STOPPED_NOT_FOUND`)가 ERROR 로 쏟아진다고 보고된 문제는, 조사해 보니 #190(APP-711)이 배포되기 전 로그였고 지금 코드는 이미 요구대로 동작했다. 코드 변경 없이 닫았다.

- 이슈: APP-819 (Linear Done, 2026-10-02 04:12 KST에 코드 변경 없이 닫음) — 관련 APP-711
- 프로젝트: [PRO-48 명제·관계 온톨로지 재정립](../../prd.md)
- 영향받는 서비스: heymoa-ai
- 계약 변경: 없음
- 근거: heymoa-ai PR #190(`9e8fb732`, APP-711) · heymoa-ai `infrastructure/observability/live_dispatch.py` 의 `_level`

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-10-07, 250건 한도 정리).

- **증상(이슈를 열 때).** 운영 로그(9/28~10/1)에 `실시간 dispatch 결과: … lane_status=STOPPED_NOT_FOUND … error_type=LiveSnapshotStoppedError` 가 ERROR 수준으로 한 번에 십여 줄씩 찍혔다(scope `heymoa.infrastructure.observability.live_dispatch`). 서버에서 회의가 지워졌거나 끝나 스냅숏이 멈춘 것은 정상 종료다. 그것을 ERROR 로 세면 진짜 오류가 묻히고 알림 기준이 흐려진다. #190 이 지운 노트의 404 `NOTE_NOT_FOUND` 를 ERROR 로 내지 않게 고쳤는데도 같은 로그가 남아 있어, 711 이 놓친 경로인지 확인하는 것이 이 이슈의 첫 일이었다. 우선순위는 동작 문제가 없는 관측 잡음이라 Low 였다.
- **조사 결과.** 이슈를 열 때 본 ERROR 는 #190 이 배포되기 전의 로그였다. 711 이 놓친 경로가 아니라 같은 경로(`observability/live_dispatch.py`)다.

  | 시점 | 로그 수준 | 근거 |
  |---|---|---|
  | 09-29 12시께, #190 배포 전 | ERROR | 줄에 `note_deleted` 칸이 없는 옛 코드의 로그 |
  | #190 배포 뒤 | 회의마다 한 번만 WARN(삭제 메시지가 오기 전)이나 INFO(온 뒤), 그 뒤로는 DEBUG | 닫을 때 기준 최근 72시간: WARN 43줄, ERROR 0줄 |

- **판단.** 지금 코드의 `_level` 이 이 이슈가 요구한 것과 같다. 정지 사유는 처음 한 번만 올리고 같은 회의의 반복되는 줄은 DEBUG 로 내린다. 삭제 표식이 있으면 INFO, 아직 없으면 WARN 이다(코드 확인). 그래서 코드를 바꾸지 않고 닫았다.
- **후속.** 없음. PR 도 없다.

로그 수준 규칙의 정본은 [APP-711 spec](../../../_미분류/APP-711/spec.md)의 「404 `NOTE_NOT_FOUND`」 항목이다.
