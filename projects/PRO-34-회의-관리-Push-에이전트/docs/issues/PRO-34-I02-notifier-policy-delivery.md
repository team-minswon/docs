---
draftId: PRO-34-I02
title: Notifier policy와 사용자별 전달 상태
repository: heymoa-server
dependsOn: [PRO-34-I01]
---

# PRO-34-I02 — Notifier policy와 사용자별 전달 상태

갱신: 2026-08-19

## 제품 결과

공용 Notifier를 끄고 켤 수 있고, 허용된 강조는 사용자별로 한 번만 전달·처리된다.

## 왜 필요한가

severity hint를 알림 명령처럼 쓰거나 projection checkpoint와 notification을 따로 커밋하면 중복·유실이 생긴다. 열람·닫기를 후보 승인으로 오해해서도 안 된다.

## 하는 것

- [ ] expected policy revision과 idempotency key로 공용 on/off를 갱신한다.
- [ ] policy·idempotency result·shared delivery sequence·outbox를 한 transaction으로 커밋한다.
- [ ] 허용 type·현재 policy·수신자 권한·aggregate revision을 통과한 event만 알림으로 만든다.
- [ ] publish ID·policy revision·recipient user ID로 dedupe한다.
- [ ] projection·checkpoint·notification·outbox를 한 transaction으로 처리한다.
- [ ] 회의·사용자별 notification high-water mark를 두고 sequence 할당·notification·outbox를 한 transaction으로 처리한다.
- [ ] 취소된 delivery row와 sequence를 보존해 번호 재사용과 snapshot cutoff 후퇴를 막는다.
- [ ] VIEWED·DISMISSED receipt를 사용자별로 멱등 저장한다.

## 안 하는 것

- 품질 gate 없는 이탈·충돌·시간 알림을 만들지 않는다.
- receipt를 PRO-33 confirmation이나 승인 지식으로 바꾸지 않는다.

## 완료 기준

- [ ] off 상태에서도 source 소비와 Viewer projection이 계속된다.
- [ ] 같은 source event 재처리·재연결 뒤 사용자별 알림이 반복되지 않는다.
- [ ] transaction 중단 뒤 notification과 checkpoint가 서로 갈라지지 않는다.
- [ ] 동시 알림 생성·취소·snapshot에서 사용자별 sequence가 중복·재사용·후퇴하지 않는다.
- [ ] policy commit 직후 중단돼도 outbox 재처리로 모든 참가자에게 policy 변화가 전달된다.
- [ ] receipt 전후 후보·승인 상태가 같다.

## 관련 문서

- PRD: projects/PRO-34-회의-관리-Push-에이전트/prd.md
- 프로젝트 문서: docs/erd.md, docs/contract.md, docs/openapi3.yml, docs/asyncapi.yml
