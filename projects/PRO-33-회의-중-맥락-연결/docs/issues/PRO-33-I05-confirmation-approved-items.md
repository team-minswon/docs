---
draftId: PRO-33-I05
title: 후처리 수락과 사람 확인·승인 입력
repository: heymoa-server
dependsOn: [PRO-33-I03, PRO-33-I04, PRO-33-I11]
---

# PRO-33-I05 — 후처리 수락과 사람 확인·승인 입력

갱신: 2026-08-19

## 결과

확인·기각·미룸·수정을 별도 불변 행동으로 저장하고, 확인된 결과와 근거만 승인 revision으로 반영한다.

## 범위

- [ ] CONTEXT_LINE과 LINE_TRANSITION 대상 confirmation을 저장한다.
- [ ] `POSTPROCESS_NODE_RESULT`, `POSTPROCESS_DIFF`, `REVIEW_EFFECT_PROPOSAL`을 ERD 전체 컬럼·제약으로 저장한다.
- [ ] I04의 stable diff와 I11의 stable proposal을 멱등 적용하고 오래된 source snapshot 결과는 최신 후보를 덮지 않게 격리한다.
- [ ] verdict, actor, base revision, 선택 근거, idempotency key를 검증한다.
- [ ] item·relation·decision resolution·action change proposal를 근거와 함께 보이고 사용자가 적용할 proposal ID를 선택·수정하게 한다.
- [ ] stale revision을 자동 merge하지 않고 최신 차이를 반환한다.
- [ ] `human_confirmation`, `approval_revision`, `approval_effect`를 구분하고 한 행동의 파생 효과를 중복 집계하지 않는다.

## 제외

- 후보 lifecycle을 승인 상태로 변경
- 병렬 승인 회의록 저장소
- 사람 승인 전 관계 확정

## 완료 기준

- [ ] 같은 confirmation 재시도가 한 행동·한 효과로 수렴한다.
- [ ] DEFERRED가 승인이나 기각으로 집계되지 않는다.
- [ ] 사람이 고른 근거와 수정 필드 범위가 남는다.
- [ ] 부분 실패가 기존 승인 현재 상태를 훼손하지 않는다.
- [ ] 같은 post/proposal run 재전송과 역순 도착이 diff·proposal·`POST_*` event를 늘리지 않는다.
