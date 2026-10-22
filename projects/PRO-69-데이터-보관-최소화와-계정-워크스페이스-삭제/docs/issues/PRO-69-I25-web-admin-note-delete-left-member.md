---
draftId: PRO-69-I25
title: 노트 삭제 관리자 전용 표시와 「탈퇴함」 멤버 표시
repository: heymoa-web
milestone: "3 · 삭제 기능"
dependsOn: [PRO-69-I10]
---

# PRO-69-I25 — 노트 삭제 관리자 전용 표시와 「탈퇴함」 멤버 표시

## 배경

노트 삭제 메뉴가 멤버 누구에게나 보인다. 탈퇴한 사람을 화면에서 구분할 표시가 없다.

## 하는 것

- [ ] 노트 삭제 메뉴·확인창을 ADMIN에게만 보인다(server 403보다 먼저 배포)
- [ ] 멤버 목록·화자·참석자 표시에서 상태 LEFT를 「탈퇴함」으로 표시한다(국제화 키)
- [ ] 도움말의 「분석이 끝난 회의는 삭제할 수 없어요」 문장을 실제 동작으로 고친다

## 안 하는 것

- 처리방침: I28

## 완료 기준

- [ ] MEMBER로 로그인하면 노트 삭제 메뉴가 없다
- [ ] LEFT 멤버가 「탈퇴함」으로 보인다
- [ ] `pnpm test:run && pnpm verify`가 통과한다

## 관련 문서

- PRD: `projects/PRO-69-데이터-보관-최소화와-계정-워크스페이스-삭제/prd.md`
- 프로젝트 문서: `docs/userflow.md`, `docs/contract.md`
