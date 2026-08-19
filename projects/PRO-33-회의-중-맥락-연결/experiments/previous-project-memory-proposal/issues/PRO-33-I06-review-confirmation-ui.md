---
draftId: PRO-33-I06
title: 근거 검토와 사람 확인 UI
repository: heymoa-web
dependsOn: [PRO-33-I03, PRO-33-I05]
---

# PRO-33-I06 — 근거 검토와 사람 확인 UI

갱신: 2026-08-19

## 결과

사용자가 줄과 전이의 근거를 확인하고 확인·기각·미룸·수정할 수 있으며, 회의 중 화면과 회의 기록 후보의 차이를 이해한다.

## 범위

- [ ] 줄에서 원 전사 구간과 근거 역할로 이동한다.
- [ ] 줄과 전이를 별도 대상으로 검토한다.
- [ ] 원 AI 값, 후처리 제안, 사람 수정, base revision을 구분해 보여 준다.
- [ ] 지식 항목·관계·변경 사건 proposed effect와 각 근거를 보이고 적용할 proposal을 선택·수정한다.
- [ ] stale·권한 거부·삭제 응답 뒤 낙관적 성공을 되돌린다.
- [ ] 재접속 뒤 userAuth로 권한 필터된 context review projection과 review revision을 다시 읽어 수렴한다.
- [ ] meeting-global event sequence를 읽거나 PRO-33 service feed를 직접 구독하지 않는다.

## 제외

- PRO-34의 알림 강도·억제·전달 채널 설정
- AI 결과 직접 승인 처리

## 완료 기준

- [ ] 네 verdict와 수정 근거를 제출할 수 있다.
- [ ] 권한 없는 직접 요청이 성공처럼 보이지 않는다.
- [ ] 늦은 AI 결과와 재접속이 사람 수정을 되돌리지 않는다.
