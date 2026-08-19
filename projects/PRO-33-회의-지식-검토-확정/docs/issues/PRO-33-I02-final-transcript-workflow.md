---
draftId: PRO-33-I02
title: final 전사 입력과 맥락 조립
repository: heymoa-ai
dependsOn: [PRO-33-I01]
---

# PRO-33-I02 — final 전사 입력과 맥락 조립

## 제품 결과

끝난 발화만 받아 회의 맥락과 원문 근거를 후보 생성 단계에 일관된 입력으로 전달한다.

## 왜 필요한가

모델 호출 전에 partial을 제외하고, 이월 기억·현재 후보·인접 발화를 일관된 규칙으로 조립해야 실험과 운영 결과를 비교할 수 있다.

## 하는 것

- [ ] `transcript.final`만 처리하고 partial은 지식 후보에 사용하지 않는다.
- [ ] 회의 헤더·승인된 이월 기억·현재 후보·이전 발화·현재 final 발화를 맥락으로 조립한다.
- [ ] 프롬프트 버전·해시, 입력 세그먼트 ID와 순서, 입력 토큰을 본문 없이 계측한다.

## 안 하는 것

- LangGraph checkpointer를 확정 프로젝트 기억의 정본으로 쓰지 않는다.
- 범용 `value`, 자동 회의 간 연결, 사람 역할 전체 분류를 추가하지 않는다.

## 완료 기준

- [ ] partial은 입력에 포함되지 않고, 같은 final 세그먼트는 한 번만 조립된다.
- [ ] 여러 final 세그먼트의 순서와 ID가 보존되며 프롬프트 입력 제한을 넘으면 절단 규칙이 남는다.

## 관련 문서

- PRD: `projects/PRO-33-회의-지식-검토-확정/prd.md`
- 프로젝트 문서: `docs/architecture.md`, `docs/contract.md`, `docs/data-flow.md`, `docs/observability.md`
