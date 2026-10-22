---
draftId: PRO-69-I22
title: 탈퇴 사용자 개인 데이터 삭제 — USER_DELETED 처리
repository: heymoa-server
milestone: "3 · 삭제 기능"
dependsOn: [PRO-69-I06, PRO-69-I19, PRO-69-I20, PRO-69-I21]
---

# PRO-69-I22 — 탈퇴 사용자 개인 데이터 삭제 — USER_DELETED 처리

## 배경

users를 가리키는 FK가 20여 개라 행을 지우면 팀 기록이 깨진다. 이 이슈가 끝나면 users 행은 가명화된 채 남고 개인 데이터는 모두 지워진다.

## 하는 것

- [ ] `USER_DELETED` 소비: 이메일을 고유한 자리표시 주소로, 이름·사진 삭제, `accounts`·`sessions`·`desktop_auth_flows`·알림·알림 설정·개인 채팅(ai 채팅 삭제 메시지 포함) 삭제, 연동 회수(I19)·위임 회수, 동의 기록은 버전·일시만
- [ ] FK 없이 사용자 id를 든 열(`docs/data-flow.md` 목록)마다 지움·남김을 표로 확정하고 적용한다
- [ ] 피드백·문의 행 처리는 법무 확인 결과를 따른다(spec에서 사람에게 확인)
- [ ] 완료를 재삭제 목록(I20)에 기록한다. 미처리 `USER_DELETED` 수 지표를 둔다
- [ ] 로그·문서에서 「익명화」라는 말을 쓰지 않는다

## 안 하는 것

- PostHog 삭제: 하지 않는다(결정)

## 완료 기준

- [ ] 탈퇴 뒤 `docs/data-flow.md` 삭제 검증 표의 사용자 항목이 0이다(통합 테스트 + lab)
- [ ] 팀 기록의 표시 이름과 「탈퇴함」 상태가 그대로 보인다(테스트)
- [ ] `./gradlew spotlessCheck build`가 통과한다

## 관련 문서

- PRD: `projects/PRO-69-데이터-보관-최소화와-계정-워크스페이스-삭제/prd.md`
- 프로젝트 문서: `docs/data-flow.md`, `docs/legal-reference.md`
