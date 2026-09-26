---
draftId: PRO-51-I08
title: 끊겨 멈춘 뒤 다시 녹음하면 끊긴 시간을 회의 축에 남긴다
repository: heymoa-server
dependsOn: [PRO-51-I01]
---

# PRO-51-I08 — 끊겨 멈춘 뒤 다시 녹음하면 끊긴 시간을 회의 축에 남긴다

## 배경

창을 넘겨 녹음이 멈추고 [다시 녹음]을 누르면 새 세션이다. 지금은 두 세션 사이가 PAUSE 로 그려지거나 축에서 사라지고, 짝인 `recordedDurationMs` 가 안 맞으면 새로고침 때 녹음 시계가 뒤로 간다.

## 하는 것

- [ ] 끊겨서 닫힌 세션(`HEARTBEAT_TIMEOUT`) 뒤에 여는 새 세션의 원점을 옛 세션 끝에 이어 잡고, 그 사이를 LOST 로 유도한다([D-25](../결정.md#d-25))
- [ ] `recordedDurationMs` 와 그 짝 검사를 같이 바꾼다

## 완료 기준

- [ ] 기대 동작 테스트 먼저: 워치독 종료 뒤 새 세션 → 축에 LOST 구간, 정상 stop 뒤 새 세션 → 지금처럼 PAUSE
- [ ] QA Q5 에서 끊긴 시간이 회의록에 LOST 로 보인다

## 관련 문서

- PRD: `projects/PRO-51-실시간-전사-끊김-복구/prd.md`
- 프로젝트 문서: [결정 D-25](../결정.md#d-25)
