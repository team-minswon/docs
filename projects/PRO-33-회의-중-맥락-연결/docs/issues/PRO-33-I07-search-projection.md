---
draftId: PRO-33-I07
title: pg_trgm 검색 투영과 revision 동기화
repository: heymoa-ai
dependsOn: [PRO-33-I05]
---

# PRO-33-I07 — pg_trgm 검색 투영과 revision 동기화

갱신: 2026-08-19

## 결과

확정 전사와 승인 항목을 heymoa_ai DB의 분리된 pg_trgm 검색 계열로 투영하고 원 근거 ID를 반환한다.

## 범위

- [ ] source ID·revision·UPSERT·DELETE event를 단조 적용한다.
- [ ] text·scope·citation metadata를 DB 간 join 없이 자기완결적으로 저장한다.
- [ ] transcript와 approved knowledge 검색 계열을 분리한다.
- [ ] pg_trgm 후보와 citation IDs를 server에 반환한다.
- [ ] tombstone보다 늦은 낮은 revision UPSERT를 거부한다.
- [ ] source revision으로 전체 투영을 재구축한다.

## 제외

- pgvector·RRF 기본 도입
- server DB FK·join·분산 transaction
- 현재 상태와 승인 계보 판단

## 완료 기준

- [ ] 같은 revision 재처리가 중복 row를 만들지 않는다.
- [ ] DELETE 뒤 늦은 UPSERT로 결과가 복구되지 않는다.
- [ ] projection 지연·재구축 중에도 server 정본이 우선한다.
- [ ] 사람이 쓴 질의 실험 전에는 pg_trgm 단일 경로만 제공한다.
