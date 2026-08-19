---
draftId: PRO-33-I08
title: 승인 지식 그래프와 구조화 조회
repository: heymoa-server
dependsOn: [PRO-33-I05]
---

# PRO-33-I08 — 승인 지식 그래프와 구조화 조회

갱신: 2026-08-19

## 결과

사람이 확인한 안건·결정·할 일·질문/답·보고·통찰, 변경 사건, 전사·첨부 근거를 `heymoa` DB의 승인 지식 그래프로 저장하고 현재 상태·계보를 구조화 조회로 답한다.

## 범위

- [ ] ERD의 knowledge item·relation·evidence·decision resolution·action change·agenda 전체 컬럼·제약을 migration으로 구현한다.
- [ ] 승인 revision에서 노드·관계·변경 사건·근거·projection outbox를 원자적으로 반영한다.
- [ ] 결정을 불변 버전으로, 대체·일부 대체·공존·철회를 `DecisionResolution`으로 저장한다.
- [ ] 할 일을 지속 개체로, 변경을 `ActionItemChange`로 저장한다.
- [ ] graph·approval revision과 같은 transaction에 self-contained projection outbox를 저장하고 dispatcher가 I07에 재시도·전달하며 `PENDING/PUBLISHED/FAILED`를 갱신한다.
- [ ] 명시적 전사 검색에 필요한 확정 전사 UPSERT/DELETE도 같은 projection 계약으로 발행하고 승인 지식 계열과 source type을 분리한다.
- [ ] 기존 meeting item 읽기 경로를 승인 지식 그래프의 direct query로 이관해 병렬 정본을 없앤다.
- [ ] ID·direct relation·현재 결정·할 일·미답변 질문을 JPQL/direct repository 조회로 제공한다.

## 제외

- 같은 회의라는 이유의 자동 관계
- AI 유사도·근거 공유만으로 만든 관계
- 자동 회의 간 링크
- 승인 지식 모델 밖의 임의 관계 종류
- recursive CTE·가변 깊이 API·챗봇 hop 계획

## 완료 기준

- [ ] 승인 전 후보가 knowledge item/relation에 저장되지 않는다.
- [ ] 이전 결정 `K-41`과 새 결정 `K-52`, `K-53`의 일부 대체 계보를 근거와 함께 재현한다.
- [ ] 승인 transaction 중 하나의 effect가 실패하면 기존 현재 상태가 바뀌지 않는다.
- [ ] 권한·삭제된 node를 경유하거나 반환하지 않는다.
- [ ] 검색 점수를 현재 상태의 정답으로 사용하지 않는다.

다중 hop이 필요하면 챗봇 영역의 별도 spec에서 순회 예산, cycle guard, 권한·삭제 필터를 함께 정의한다.
