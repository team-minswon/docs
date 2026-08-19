---
draftId: PRO-33-I05
title: 사람 확인과 승인 회의 항목 반영
repository: heymoa-server
dependsOn: [PRO-33-I03, PRO-33-I04]
---

# PRO-33-I05 — 사람 확인과 승인 회의 항목 반영

갱신: 2026-08-19

## 결과

확인·기각·미룸·수정을 별도 불변 행동으로 저장하고, 확인된 결과와 근거만 기존 회의 항목 정본에 반영한다.

## 범위

- [ ] OPEN_EVENT와 EVENT_TRANSITION 대상 confirmation을 저장한다.
- [ ] verdict, actor, base revision, 선택 근거, idempotency key를 검증한다.
- [ ] stale revision을 자동 merge하지 않고 최신 차이를 반환한다.
- [ ] 사람 행동과 NoteItem·evidence 반영 효과를 구분한다.
- [ ] 기존 meeting_items와 단일 정본 통합 위치를 구현 전에 확정한다.
- [ ] 승인 항목 변경·삭제를 검색 projection revision으로 발행한다.

## 제외

- 후보 lifecycle을 승인 상태로 변경
- 병렬 승인 회의록 저장소
- 검증 전 관계 자동 생성

## 완료 기준

- [ ] 같은 confirmation 재시도가 한 행동·한 효과로 수렴한다.
- [ ] DEFERRED가 승인이나 기각으로 집계되지 않는다.
- [ ] 사람이 고른 근거와 수정 필드 범위가 남는다.
- [ ] 부분 실패가 기존 승인 현재 상태를 훼손하지 않는다.
