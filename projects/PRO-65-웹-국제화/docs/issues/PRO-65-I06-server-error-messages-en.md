---
draftId: PRO-65-I06
title: 요청 언어에 맞춘 API 오류 문구
repository: heymoa-server
milestone: "3 · 대시보드·데스크톱·서버"
dependsOn: []
---

# PRO-65-I06 — 요청 언어에 맞춘 API 오류 문구

## 배경

오류 봉투의 `error.message`는 `AppErrorType`(약 86개)에 박힌 한국어이고, 검증 오류 `details[].message`는 `ValidationMessages.properties`와 DTO 인라인 문구, `GlobalExceptionHandler`의 형식 오류 문구에서 옵니다. 서버에는 `MessageSource`·`LocaleResolver`·`Accept-Language` 처리가 없습니다. web은 서버 문구를 먼저 보여 주므로, 이 이슈 없이는 영어 화면에 한국어 오류가 남습니다.

## 하는 것

- [ ] `Accept-Language`에서 `ko`·`en`을 고르고 없으면 ko로 하는 언어 해석을 둡니다(계정 조회 없음)
- [ ] 모든 `AppErrorType`에 영어 문구를 더합니다. 빠지면 컴파일되지 않게 합니다
- [ ] 검증 문구 영어판을 두고, DTO 인라인 문구와 형식 오류 문구도 언어를 따르게 합니다
- [ ] 보안 계층의 401·403 응답(`RestAuthenticationEntryPoint`, `RestAccessDeniedHandler`)도 같은 규칙을 따릅니다
- [ ] `contracts/server-web.md` 오류 봉투 설명을 갱신합니다

## 안 하는 것

- 성공 응답에 실린 한국어 문구(토큰 갱신 등). 화면에 보이지 않습니다
- MCP 도구 문구, 이메일, Slack
- 오류 코드 세분화. 지금 코드를 그대로 둡니다

## 완료 기준

- [ ] `Accept-Language: en` 요청의 404·400·검증 오류·401이 영어 `message`를, 헤더 없음·`ja`는 지금과 같은 한국어를 냅니다(테스트)
- [ ] 모든 `AppErrorType`의 영어 문구가 비어 있지 않고, 검증 문구의 ko·en 키가 같습니다(테스트)
- [ ] 서버 테스트 전체가 통과합니다

## 관련 문서

- PRD: `projects/PRO-65-웹-국제화/prd.md`
- 프로젝트 문서: `docs/architecture.md`(7절), `docs/contract.md`
