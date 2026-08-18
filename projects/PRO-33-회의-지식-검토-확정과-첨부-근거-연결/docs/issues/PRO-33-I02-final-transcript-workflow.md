---
draftId: PRO-33-I02
title: final 전사 후보 생성 workflow 구축
repository: heymoa-ai
dependsOn: [PRO-33-I01]
---

# PRO-33-I02 — final 전사 후보 생성 workflow 구축

## 제품 결과

끝난 발화만 회의 맥락과 연결해 원문 근거를 보존한 지식 후보 차이로 만든다.

## 왜 필요한가

연구 workflow는 맥락 조립·모델 호출·차이 파싱·메모리 반영까지만 검증했다. 제품에서는 계약 검증, 유효한 근거 보존, 재시도, 중단과 복구가 필요하다.

## 하는 것

- [ ] `transcript.final`만 처리하고 partial은 지식 후보에 사용하지 않는다.
- [ ] 회의 헤더·승인된 이월 기억·현재 후보·이전 발화·현재 final 발화를 맥락으로 조립한다.
- [ ] 후보 추가·수정·철회 차이와 원본 `segmentId`를 구조화한다.
- [ ] 프롬프트·모델·노드별 소요 시간·토큰·재시도·오류를 계측한다.

## 안 하는 것

- LangGraph checkpointer를 확정 프로젝트 기억의 정본으로 쓰지 않는다.
- 범용 `value`, 자동 회의 간 연결, 사람 역할 전체 분류를 추가하지 않는다.

## 완료 기준

- [ ] 하나의 지식 후보가 여러 final 세그먼트를 순서와 ID를 잃지 않고 근거로 보존한다.
- [ ] 모델 실패·타임아웃이 전사 저장·회의 종료를 막지 않고 실패 범위가 남는다.
- [ ] 같은 데이터셋·프롬프트·모델의 3회 반복 결과에 통과율·시간·토큰 산포가 남는다.

## 관련 문서

- PRD: `projects/PRO-33-회의-지식-검토-확정과-첨부-근거-연결/prd.md`
- 프로젝트 문서: `docs/architecture.md`, `docs/contract.md`, `docs/state.md`, `docs/observability.md`, `experiments/rubric.md`
