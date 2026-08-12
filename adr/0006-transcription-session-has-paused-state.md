- 날짜: 2026-07-11 (근거: 문서 본문 §7.4·§11.2 명시. 2026-07-12 문서 §6.1·§7.4에서 유지)
- 상태: 뒤집힘
- 영역: contract
- 관련 이슈: 「번호 이전 시기」 (뒤이은 회의 상태 PAUSED는 APP-105,APP-120,APP-218)

## 요약

전사 세션의 상태 기계에 `PAUSED`를 넣고 브라우저 명령에 `SESSION_PAUSE`·`SESSION_RESUME`을 둔다.
pause는 같은 application session을 유지한 채 audio capture만 멈추고 남은 provider buffer를 commit하며,
`PAUSED`도 활성 상태에 포함된다. 멈춤을 세션 종료 + 재시작으로 표현하면 세션이 잘게 쪼개져 전사
타임라인이 흩어지기 때문이다.

## 맥락

세션이 전사 타임라인의 단위이자 「사용자당 활성 세션 하나」 규칙의 단위였다. 클라이언트가 오디오만 안
보내는 것으로 처리하면 서버는 멈춘 것과 끊긴 것을 구분할 수 없고, provider buffer에 남은 오디오를
언제 commit할지도 결정할 수 없다. 반대로 종료로 처리하면 한 회의가 여러 세션으로 쪼개져 타임라인이
흩어진다. 어느 쪽도 그대로는 쓸 수 없었다.

## 결정

전사 세션의 상태 기계에 `PAUSED`를 넣는다
(`CONNECTING → STREAMING ↔ PAUSED → FINALIZING → COMPLETED`). 브라우저 명령에
`SESSION_PAUSE`·`SESSION_RESUME`을 두고, pause는 같은 application session을 유지한 채 audio capture를
멈추고 남은 provider buffer를 commit한다. 활성 상태에 `PAUSED`가 포함된다.

## 대안

- 멈춤을 세션 종료 + 재시작으로 표현한다 — 세션이 잘게 쪼개져 전사 타임라인이 흩어진다.

## 감수한 것

- 상태와 명령이 함께 늘어 계약이 커진다. 상태 기계에 전이가 추가되고, 명령마다 「이 상태에서 받아도
  되는가」가 따라붙어 상태별 허용 명령 표를 계약이 들고 있어야 한다.
- `PAUSED`가 활성이라 그동안 다른 노트에서 기록을 시작할 수 없다. 멈춰둔 세션을 잊으면 계정이 계속
  잠긴 채로 남는다.
- 녹음 시간이 wall clock과 갈린다. pause 구간을 빼고 세야 해서 시간 계산이 구간 누적으로 복잡해졌고,
  그 부담이 「녹음 시간의 원본을 클라이언트 wall-clock에서 서버 계산값 `recordedDurationMs`로
  옮긴다」로 이어졌다.
- 이 모든 무게를 진 기능이 나흘 만에 걷혔다.

## 이후

**2026-07-15 계약 개정이 pause·resume 명령을 걷었다.** 브라우저 명령은 `commit`·`stop` 둘만 남았고,
이후 화면에서도 pause/resume UI를 복원하지 않는다는 제약이 반복해서 적힌다
(2026-07-15-restore-meeting-surfaces-design.md). 멈춤의 자리를 어디에 둘지는 그 뒤로도 회의
상태(APP-218·APP-219)까지 이어져 다시 판단됐다.
