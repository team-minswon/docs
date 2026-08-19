---
draftId: PRO-33-I10
title: AI 평가 자료와 실행 계보
repository: heymoa-ai
dependsOn: [PRO-33-I02, PRO-33-I04, PRO-33-I07, PRO-33-I08, PRO-33-I11]
---

# PRO-33-I10 — AI 평가 자료와 실행 계보

갱신: 2026-08-19

## 결과

실시간 상태 델타와 후처리의 근거·경계·변동·계약 위반을 회의 단위 holdout과 실행 계보로 재현해 판정한다.

## 범위

- [ ] 비식별 회의 정답을 development와 holdout으로 분리한다.
- [ ] prefix replay와 반복 실행을 축별로 기록한다.
- [ ] run ID·prompt hash·model·workflow·fixture revision을 남긴다.
- [ ] 두 검토자의 독립 판정과 불일치를 보존한다.
- [ ] ai-rubric의 치명적 실패를 출시 차단 gate로 연결한다.
- [ ] regress·rekind·pgvector·RRF·관계 생성 실험을 각각 독립 판정한다.
- [ ] holdout 전에 candidate budget·RRF k·embedding/index revision·K·동점 규칙을 동결한다.
- [ ] 동일 질의·scope·예산의 keyword/vector/RRF를 비교하고 Recall@K·citation precision·degraded lane·retrieval p50/p95 산식을 artifact에서 재현한다.

## 제외

- ontology 연구 수치를 제품 목표로 복사
- 평균 하나로 치명적 실패 상쇄
- LLM judge를 사람 정답으로 사용

## 완료 기준

- [ ] 모든 축이 통과·실패·측정 불가로 보고된다.
- [ ] 실행하지 않은 node와 자료 없는 축은 측정 불가다.
- [ ] 같은 입력 출력 동일성이 아니라 변동과 계보를 재현한다.
- [ ] 출시 보고서가 실제 artifact에서 다시 만들어진다.
- [ ] 수치 문턱이 없는 축은 임의 통과시키지 않고 `미확인`으로 보고한다.
