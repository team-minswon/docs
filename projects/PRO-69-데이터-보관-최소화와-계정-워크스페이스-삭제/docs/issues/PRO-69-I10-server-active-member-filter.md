---
draftId: PRO-69-I10
title: 활성 멤버 공용 필터와 멤버 상태 열
repository: heymoa-server
milestone: "3 · 삭제 기능"
dependsOn: []
---

# PRO-69-I10 — 활성 멤버 공용 필터와 멤버 상태 열

## 배경

멤버 판정이 모두 「`workspace_members` 행이 있는가」다(존재 확인, ADMIN 수, 첫 ADMIN, QueryDsl 조회 약 10곳). 탈퇴한 사람의 행을 「탈퇴함」으로 남기면 그 사람이 분석 요청자·메일 수신자·ADMIN 수에 잡힌다. 역할 CHECK는 ADMIN/MEMBER뿐이라 별도 열이 필요하다. 이 이슈가 끝나면 모든 판정이 활성 멤버만 본다.

## 하는 것

- [ ] `workspace_members.status`(ACTIVE/LEFT) 열을 더한다. 기존 행은 ACTIVE
- [ ] 리포지토리 판정 메서드 4개와 멤버 조회 QueryDsl 약 10곳을 공용 식 하나로 ACTIVE만 보게 한다
- [ ] 이름 표시용 조인(`MemberNameExpressions`)만 상태와 무관하게 둔다
- [ ] 멤버 응답에 상태를 싣는다(계약 미러 갱신)

## 안 하는 것

- LEFT로 바꾸는 쓰기: I21

## 완료 기준

- [ ] LEFT 행이 분석 요청자 해소·중지 회의 메일 수신자·ADMIN 수·초대 중복 검사에서 빠진다(테스트, 판정마다 하나)
- [ ] LEFT 행의 표시 이름이 팀 기록 표시에 그대로 나온다(테스트)
- [ ] `./gradlew spotlessCheck build`가 통과한다

## 관련 문서

- PRD: `projects/PRO-69-데이터-보관-최소화와-계정-워크스페이스-삭제/prd.md`
- 프로젝트 문서: `docs/architecture.md`, `docs/state.md`, `docs/contract.md`
