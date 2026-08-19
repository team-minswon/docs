---
draftId: PRO-33-I08
title: 검증 관계 저장과 구조화 조회
repository: heymoa-server
dependsOn: [PRO-33-I05]
---

# PRO-33-I08 — 검증 관계 저장과 구조화 조회

갱신: 2026-08-19

## 결과

사람 또는 검증된 규칙이 확정한 관계만 heymoa DB에 저장하고, 현재 상태·승인 계보는 구조화 조회로 답한다.

## 범위

- [ ] 허용 관계 종류·방향·근거·승인 주체·source revision을 제약한다.
- [ ] 실제 제품 질문이 요구하는 직접 관계 조회만 먼저 구현한다.
- [ ] 가변 깊이 질의가 검증되기 전에는 recursive CTE API를 열지 않는다.

## 제외

- 같은 회의라는 이유의 자동 관계
- AI 유사도·근거 공유만으로 만든 관계
- 자동 회의 간 링크
- 질의 없는 범용 지식 그래프
- 검증된 가변 깊이 질의가 없는 recursive CTE·depth parameter

## 완료 기준

- [ ] gate를 통과하지 않은 후보가 NoteRelation에 저장되지 않는다.
- [ ] 권한·삭제된 node를 경유하거나 반환하지 않는다.
- [ ] 검색 점수를 현재 상태의 정답으로 사용하지 않는다.

가변 깊이 질의가 실제로 채택되면 별도 spec에서 depth budget, cycle guard, 권한·삭제 필터와 JPQL 밖 native query 경계를 함께 정의한다.
