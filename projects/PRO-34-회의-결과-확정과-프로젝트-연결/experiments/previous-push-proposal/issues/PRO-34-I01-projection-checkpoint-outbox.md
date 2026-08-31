---
draftId: PRO-34-I01
title: Ordered Viewer projection과 durable outbox
repository: heymoa-server
dependsOn: []
---

# PRO-34-I01 — Ordered Viewer projection과 durable outbox

갱신: 2026-08-19

## 제품 결과

PRO-33의 ordered candidate event log를 중복·유실 없이 공동 Viewer projection으로 만들고, 마지막 delta도 재전달할 수 있다.

## 왜 필요한가

opaque publish ID만으로는 gap과 snapshot 경계를 판정할 수 없다. checkpoint를 먼저 전진하거나 commit 뒤 process가 중단되면 화면 변화가 영구 유실될 수 있다.

## 하는 것

- [ ] PRO-33 snapshot의 cutoff 다음 meeting event sequence부터 재생한다.
- [ ] previous event sequence와 aggregate별 revision으로 gap·중복·역순을 판정한다.
- [ ] projection·checkpoint·Viewer outbound를 한 transaction으로 커밋한다.
- [ ] 오래된 aggregate no-op event에서도 유효한 event checkpoint를 전진한다.
- [ ] durable outbox를 기존 WebSocket 전달 경로에 연결한다.

## 안 하는 것

- 후보·전이·근거의 새 정본을 만들지 않는다.
- 새 broker를 도입하지 않는다.
- Notifier policy와 알림 생성은 PRO-34-I02가 맡는다.

## 완료 기준

- [ ] 중복·역순·gap·snapshot 동시 event fixture에서 하나의 projection으로 수렴한다.
- [ ] projection commit 직후 process를 중단해도 outbox 재처리로 마지막 delta가 전달된다.
- [ ] 같은 meeting event sequence와 delivery sequence 재처리가 제품 row를 늘리지 않는다.

## 관련 문서

- PRD: projects/PRO-34-회의-관리-Push-에이전트/prd.md
- 프로젝트 문서: docs/erd.md, docs/contract.md, docs/asyncapi.yml
