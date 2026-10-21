---
draftId: PRO-66-I05
title: 사용자 언어 설정과 데스크톱 인증 완료 화면 현지화
repository: heymoa-server
milestone: "3 · 대시보드·데스크톱·서버"
dependsOn: []
---

# PRO-66-I05 — 사용자 언어 설정과 데스크톱 인증 완료 화면 현지화

## 배경

`users` 테이블과 `GET /v1/users/me`·`GET /v1/auth/session`에 언어가 없고, 사용자 설정을 바꾸는 API도 없습니다. 데스크톱 브라우저 인증 완료 화면(`DesktopAuthCompletionPage.kt`)은 서버가 한국어로 그립니다. 이 이슈가 끝나면 계정에 언어를 저장해 다른 기기에서도 이어지고, 영어를 고른 데스크톱 사용자는 인증 완료 화면을 영어로 봅니다.

## 하는 것

- [ ] `users.language`(NULL 허용, `ko`·`en`) 컬럼을 더합니다
- [ ] `GET /v1/auth/session`의 `user`와 `GET /v1/users/me`에 `language`를 냅니다
- [ ] `PATCH /v1/users/me`로 `language`를 바꿉니다
- [ ] `POST /v1/auth/desktop/start`에 선택 필드 `language`를 받고 `desktop_auth_flows`에 저장합니다
- [ ] 인증 완료 화면을 저장된 언어로 그립니다(성공·실패, `<html lang>` 포함). 없으면 ko입니다
- [ ] OpenAPI 정본을 갱신합니다

## 안 하는 것

- API 오류 문구 영어판: I06
- 이메일·Slack 영어판: 이번 프로젝트 범위 밖
- `authorizeUrl`에 파라미터 추가: 구버전 앱이 거절합니다(`contract.md`)

## 완료 기준

- [ ] 로컬 마이그레이션이 적용되고 기존 사용자의 `language`는 NULL입니다
- [ ] `PATCH /v1/users/me {"language":"en"}` 뒤 `GET /v1/auth/session`이 `language: "en"`을 냅니다. 잘못된 값은 400입니다(계약 테스트)
- [ ] `language` 없이 시작한 데스크톱 로그인은 지금과 같은 한국어 완료 화면을, `language: "en"`으로 시작한 로그인은 영어 완료 화면을 냅니다(테스트)
- [ ] 구버전 요청 본문(`state`, `codeChallenge`만)이 계속 성공합니다
- [ ] 서버 테스트 전체가 통과합니다

## 관련 문서

- PRD: `projects/PRO-66-웹-국제화/prd.md`
- 프로젝트 문서: `docs/contract.md`, `docs/architecture.md`(5·6절)
