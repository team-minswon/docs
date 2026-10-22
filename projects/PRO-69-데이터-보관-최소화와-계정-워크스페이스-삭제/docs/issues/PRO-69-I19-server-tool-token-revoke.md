---
draftId: PRO-69-I19
title: 외부 도구 연동 해제 때 제공자 토큰 회수
repository: heymoa-server
milestone: "3 · 삭제 기능"
dependsOn: []
---

# PRO-69-I19 — 외부 도구 연동 해제 때 제공자 토큰 회수

## 배경

연동 해제는 DB 행 삭제뿐이고 `OAuthTokenPort`에 회수가 없다. 백업·로그로 암호문과 키가 새면 Linear·GitHub 쪽 토큰이 그대로 쓰인다. 기존 「연동 해제」에도 같은 결함이 있다.

## 하는 것

- [ ] 행을 지우기 전에 복호화해 제공자 회수를 호출한다(Linear `POST /oauth/revoke`, GitHub grant 삭제)
- [ ] 실패해도 행은 지우고 실패 지표·WARN 로그를 남긴다
- [ ] 기존 연동 해제·멤버십 종료 회수·탈퇴·워크스페이스 삭제가 모두 이 경로를 지난다

## 안 하는 것

- 연동 UI 변경 없음

## 완료 기준

- [ ] 회수 호출 성공·실패 모두 행이 지워진다(테스트, 제공자 모의)
- [ ] `./gradlew spotlessCheck build`가 통과한다

## 관련 문서

- PRD: `projects/PRO-69-데이터-보관-최소화와-계정-워크스페이스-삭제/prd.md`
- 프로젝트 문서: `docs/security.md`
