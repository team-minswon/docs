---
draftId: PRO-33-I09
title: 현재 권한 삭제 전파와 장애 복구
repository: heymoa-server
dependsOn: [PRO-33-I03, PRO-33-I04, PRO-33-I05, PRO-33-I07, PRO-33-I08]
---

# PRO-33-I09 — 현재 권한 삭제 전파와 장애 복구

갱신: 2026-08-19

## 결과

회의 시작 뒤 권한 상실·삭제·소비자 장애가 발생해도 새 노출을 막고 커밋된 정본에서 안전하게 복구한다.

## 범위

- [ ] 분석·발행·재생·후처리·확인·검색 반환마다 현재 권한을 검사한다.
- [ ] 삭제 시작부터 후보·발행·후처리·승인·검색에서 source를 제외한다.
- [ ] ai와 PRO-34에 단조 tombstone revision을 발행한다.
- [ ] PRO-34 소비자 적용은 PRO-34 이슈의 외부 의존성으로 추적하고 server 발행만으로 완료 처리하지 않는다.
- [ ] 확정 전사 replay로 실시간 분석을 복구하고 agent state를 복구 정본으로 쓰지 않는다.
- [ ] 로그에는 본문 대신 ID·범위·결과만 남긴다.
- [ ] backup 복원 뒤에도 삭제 원장과 tombstone revision을 재적용해 server graph와 AI projection의 부활을 막는다.
- [ ] prompt 주입·토큰·비밀번호 형태의 본문이 로그·검색 projection·평가 artifact로 전파되지 않는 fixture를 둔다.

## 제외

- 새 보존 기간과 삭제 SLO
- 첨부 원본 삭제 구현

## 완료 기준

- [ ] 권한 상실 뒤 제목·개수·빈자리·오류에서도 존재가 새지 않는다.
- [ ] 삭제 뒤 retry·replay가 자료를 되살리지 않는다.
- [ ] AI·PRO-34 장애가 전사 저장과 회의 종료를 막지 않는다.
- [ ] 같은 input replay가 후보·전이·발행을 중복하지 않는다.
- [ ] 삭제 이후 backup 복원 시나리오에서도 승인 항목과 citation이 되살아나지 않는다.
