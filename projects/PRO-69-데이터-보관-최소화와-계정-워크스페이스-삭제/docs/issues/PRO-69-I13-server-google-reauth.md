---
draftId: PRO-69-I13
title: 민감 작업 Google 재로그인 확인
repository: heymoa-server
milestone: "3 · 삭제 기능"
dependsOn: []
---

# PRO-69-I13 — 민감 작업 Google 재로그인 확인

## 배경

탈퇴·워크스페이스 삭제는 되돌릴 수 없는데 refresh 쿠키는 30일 슬라이딩이라 쿠키 하나로 영구 삭제가 가능하다. 이 이슈가 끝나면 서버가 최근 Google 재로그인을 증명받은 요청만 받는다.

## 하는 것

- [ ] Google `prompt=login` + `max_age`로 재로그인을 시작하고 ID 토큰 `auth_time`을 서버가 검사해 짧은 수명의 증명을 발급한다(방식·유효 시간은 spec)
- [ ] 증명은 요청한 사용자·작업 종류에 묶고 한 번만 쓴다
- [ ] 계약 미러를 갱신한다

## 안 하는 것

- 화면: I23·I24
- 삭제 API: I18·I21

## 완료 기준

- [ ] 오래된 `auth_time`·다른 사용자·재사용 증명이 거절된다(테스트)
- [ ] `./gradlew spotlessCheck build`가 통과한다

## 관련 문서

- PRD: `projects/PRO-69-데이터-보관-최소화와-계정-워크스페이스-삭제/prd.md`
- 프로젝트 문서: `docs/security.md`, `docs/contract.md`
