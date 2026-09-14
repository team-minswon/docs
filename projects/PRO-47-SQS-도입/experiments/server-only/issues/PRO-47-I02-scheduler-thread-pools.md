---
draftId: PRO-47-I02
title: 스케줄러 스레드 풀 분리
repository: heymoa-server
dependsOn: []
---

# PRO-47-I02 — 스케줄러 스레드 풀 분리

갱신: 2026-09-14

## 제품 결과

화자 분리 조립이 몇 분 돌아도 다른 회의의 실시간 녹음이 안 끊긴다.

## 왜 필요한가

`taskScheduler` 가 `poolSize = 2` 인데 `@Scheduled` 가 **일곱** 물려 있다. 그중 `TranscriptionKeepaliveScheduler` 는 8초마다 돌아야 하고 조립은 최대 20분을 문다. 조립이 두 스레드를 잡으면 keepalive 가 굶어 Soniox 상한(20초)에 걸리고, **남의 회의 녹음이 끊긴다.** I01 의 poller 를 얹으면 여덟이 된다.

**큐와 무관하게 지금 있는 버그다.**

## 하는 것

- [ ] `TranscriptionKeepaliveScheduler` 를 전용 `ThreadPoolTaskScheduler` 로 옮긴다
- [ ] 아웃박스 poller 를 전용 풀에 둔다
- [ ] 남는 백스톱들의 공용 `taskScheduler` `poolSize` 를 올린다
- [ ] 풀별 스레드 이름 접두어를 구분해 로그에서 갈린다

## 안 하는 것

- 조립을 별도 ECS 서비스로 빼지 않는다. 필요한 것은 프로세스 분리가 아니라 스레드 격리다
- 스케줄러 개수를 줄이지 않는다. 문제는 개수가 아니라 공유다
- 주기 값을 바꾸지 않는다. 채팅 워치독 1초 → 1분은 ai 가 결과를 보내기 시작한 뒤의 일이라 이 판 밖이다

## 완료 기준

- [ ] 조립이 도는 동안 keepalive 로그 간격이 8초를 안 넘는다
- [ ] 각 스케줄러가 자기 풀에서 도는 것이 스레드 이름으로 확인된다

## 관련 문서

- PRD: [projects/PRO-47-SQS-도입/prd.md](../../../prd.md) 의 「poller — 하나」
