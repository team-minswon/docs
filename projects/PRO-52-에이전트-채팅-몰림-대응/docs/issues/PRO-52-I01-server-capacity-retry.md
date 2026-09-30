---
draftId: PRO-52-I01
title: 채팅 자리 없음 재시도와 가상 스레드 실행기
repository: heymoa-server
dependsOn: []
---

# PRO-52-I01 — 채팅 자리 없음 재시도와 가상 스레드 실행기

## 배경

server 는 ai 의 응답이 429 `CAPACITY`·503 `DRAINING` 인 경우를 모른다. 새 ai 가 자리 상한을 내면 이 응답이 「재시도 없는 거절」로 굳는다. SSE 구독과 STOMP 수신은 스레드 풀 고갈 위험이 있다.

## 하는 것

- [ ] ai 의 429 `CAPACITY`·503 `DRAINING` 을 받으면 다른 태스크로 한 번 재시도하고, 그래도 없으면 202 이전에 503 `AGENT_CHAT_AI_BUSY` + `Retry-After`
- [ ] 서킷브레이커가 「자리 없음」 예외를 실패로 세지 않는다
- [ ] SSE 구독 실행기를 가상 스레드로, 동시 상한 512
- [ ] STOMP 수신 실행기를 가상 스레드로
- [ ] 기준 [slo.md](../slo.md) 의 L2·L3 측정에 필요한 계측(시작 지연, 503 사유 태그) 추가

## 안 하는 것

- ai 쪽 자리 관리 — PRO-52-I02
- STOMP connect·stop 동시성 상한(세마포어) — 재연결 SLO 경로라 잰 뒤에 정한다
- 사람당 동시 턴 한도 — 범위 밖(실험 브랜치에만 있음)
- 노트 토픽 STOMP 의 노트별 구독 — 보류

## 완료 기준

- [ ] 단위·통합 시험: 429 → 재시도 성공, 429 두 번 → 202 전 503, 브레이커가 자리 없음에 열리지 않음
- [ ] `./gradlew spotlessCheck build` 통과
- [ ] 옛 ai(429 를 안 냄)와 섞여도 정상 동작

## 관련 문서

- PRD: `projects/PRO-52-에이전트-채팅-몰림-대응/prd.md`
- 프로젝트 문서: `docs/slo.md`, `docs/architecture.md`, `docs/rollout.md`
