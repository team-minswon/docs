---
draftId: PRO-33-I03
title: 후보 전이 근거 저장과 발행 원장
repository: heymoa-server
dependsOn: [PRO-33-I01, PRO-33-I02]
---

# PRO-33-I03 — 후보 전이 근거 저장과 발행 원장

갱신: 2026-08-19

## 결과

AI 결과를 server 정본의 후보·전이·근거로 원자 저장하고, 커밋된 event만 PRO-34 service feed로 전달한다. Viewer는 PRO-34 projection과 delivery cursor를 소비한다.

## 범위

- [ ] `CONTEXT_ANALYSIS_RUN`, `CONTEXT_LINE`, `CONTEXT_LINE_TRANSITION`, `CONTEXT_LINE_EVIDENCE`, `CONTEXT_PERSON_MENTION`, `MEETING_EVENT_LOG`를 ERD 전체 컬럼·제약으로 저장한다.
- [ ] input·run·prompt·target revision으로 중복과 역순 결과를 제어한다.
- [ ] 사람 수정 이후의 늦은 AI 결과는 덮지 않고 차이로 남긴다.
- [ ] 저장 transaction과 발행 원장을 함께 커밋한다.
- [ ] meeting event sequence·previous event sequence와 원자 snapshot cutoff event sequence를 제공한다.
- [ ] DB event log와 PRO-34 service delivery feed를 구분하고, meeting-global sequence는 service consumer에만 노출한다.
- [ ] MAY_IGNORE event는 projection을 바꾸지 않아도 cursor를 전진한다.
- [ ] severity와 suppression 힌트를 계산하되 실제 노출 정책은 PRO-34에 맡긴다.
- [ ] projection payload·로그·평가 artifact에 전사 본문의 민감 패턴이 섞이지 않도록 trust-boundary 필터를 적용한다.
- [ ] model `extra`는 저장 전에 credential 패턴과 현재 scope 밖 ID를 거부·격리한다.

## 제외

- PRO-34 projection·알림 전달 상태
- 승인 지식과 검색 index

## 완료 기준

- [ ] 저장 전 장애에서는 event가 보이지 않는다.
- [ ] 저장 후 전달 장애는 cutoff 또는 마지막 적용 sequence 다음부터 복구한다.
- [ ] 중복·역순 결과가 줄·전이·발행을 늘리지 않는다.
- [ ] live·실패·후처리·삭제·권한 회수·종료 event가 각 원인 키로 하나의 sequence에 수렴한다.
- [ ] PRO-34 장애가 server 저장을 rollback하지 않는다.
