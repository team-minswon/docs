---
draftId: PRO-33-I07
title: Hybrid 검색 투영과 RRF retrieval
repository: heymoa-ai
dependsOn: [PRO-33-I08]
---

# PRO-33-I07 — Hybrid 검색 투영과 RRF retrieval

갱신: 2026-08-19

## 결과

확정 전사와 승인 지식을 `heymoa_ai` DB의 재구축 가능한 projection으로 만들고, `pg_trgm`과 `pgvector`를 병렬 실행한 뒤 RRF로 합쳐 원 근거 ID를 반환한다.

## 범위

- [ ] source ID·revision·UPSERT·DELETE event를 단조 적용한다.
- [ ] text·scope·citation metadata를 DB 간 join 없이 자기완결적으로 저장한다.
- [ ] transcript와 approved knowledge 검색 계열을 분리한다.
- [ ] `search_projection`, `search_embedding`, apply log를 ERD 전체 컬럼·제약으로 구현한다.
- [ ] `pg_trgm`과 `pgvector` 후보를 독립 쿼리로 병렬 실행한다.
- [ ] 두 lane 순위를 RRF로 합치고 keyword/vector rank, source revision, citation IDs를 server에 반환한다.
- [ ] 한 lane timeout 시 나머지 lane으로 degraded 반환하고 상태를 남긴다.
- [ ] tombstone보다 늦은 낮은 revision UPSERT를 거부한다.
- [ ] source revision으로 전체 투영을 재구축한다.

## 제외

- BM25
- server DB FK·join·분산 transaction
- 현재 상태와 승인 계보 판단
- RRF 결과의 정본 저장

## 완료 기준

- [ ] 같은 revision 재처리가 중복 row를 만들지 않는다.
- [ ] DELETE 뒤 늦은 UPSERT로 결과가 복구되지 않는다.
- [ ] projection 지연·재구축 중에도 server 정본이 우선한다.
- [ ] keyword-only, vector-only, RRF의 recall·citation 정확성·지연을 같은 holdout에서 비교한다.
- [ ] vector 차원·index·RRF k·후보 예산은 실측 근거와 함께 고정한다.
