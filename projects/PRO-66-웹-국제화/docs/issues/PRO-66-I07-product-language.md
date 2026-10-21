---
draftId: PRO-66-I07
title: 제품 면 언어 결정과 계정 언어 연동
repository: heymoa-web
milestone: "3 · 대시보드·데스크톱·서버"
dependsOn: [PRO-66-I02, PRO-66-I05]
---

# PRO-66-I07 — 제품 면 언어 결정과 계정 언어 연동

## 배경

I01 뒤 제품 면은 별도 루트지만 언어를 정하는 규칙이 없습니다. 계정 언어(I05)를 읽고 쓰는 곳, 서버에 언어를 알리는 헤더, 언어를 따르는 날짜·숫자 형식이 필요합니다. 이 이슈가 끝나면 제품 면이 계정 → 쿠키 → ko 순서로 언어를 정하고, 사용자가 설정에서 언어를 바꿀 수 있습니다. 화면 문구 번역은 I08입니다.

## 하는 것

- [ ] 제품 루트의 `getRequestConfig`가 SSR 사용자(`getCurrentUserForSsr`)의 `language` → `heymoa-lang` 쿠키 → ko로 언어를 정합니다
- [ ] 계정 값이 없고 쿠키가 있으면 로그인 뒤 한 번 계정에 옮기고, 계정 값이 있으면 쿠키를 계정 값으로 맞춥니다
- [ ] 설정 화면에 언어 선택을 두고, 랜딩 푸터 선택도 로그인 상태면 계정을 함께 바꿉니다
- [ ] 로그아웃 뒤 현재 언어의 랜딩(`/` 또는 `/en`)으로 이동합니다
- [ ] `apiFetch`, SSE, SSR fetch가 현재 화면 언어를 `Accept-Language`로 보냅니다
- [ ] `formatAppDate` 호출부와 `"ko-KR"` 직접 사용처가 현재 언어를 따르게 합니다. 시간대는 그대로입니다
- [ ] 제품 루트 `not-found`와 공용 셸(내비게이션, 토스트 fallback, 오류 경계) 문구를 언어 파일로 옮깁니다
- [ ] web 규칙 `error-loading.md`에 서버 문구가 요청 언어로 온다는 점을 더합니다

## 안 하는 것

- 대시보드 화면별 문구 번역: I08
- 데스크톱 bridge 호출: I09

## 완료 기준

- [ ] 쿠키 en·계정 NULL 사용자가 로그인하면 계정이 en이 되고, 다른 브라우저(쿠키 없음)로 로그인해도 제품 면이 en으로 SSR됩니다(e2e, mock)
- [ ] 계정 ko·쿠키 en이면 제품 면은 ko이고 쿠키가 ko로 바뀝니다
- [ ] 첫 SSR과 hydration의 언어가 같아 hydration 경고가 없습니다
- [ ] 영어 로그아웃은 `/en`, 한국어 로그아웃은 `/`로 이동하고 다음 방문에서도 고른 언어가 유지됩니다
- [ ] 영어 화면에서 API 요청의 `Accept-Language`가 `en`입니다(단위 테스트)
- [ ] 영어 화면의 날짜가 영어 형식이고 날짜 경계는 서울 기준 그대로입니다(단위 테스트)
- [ ] `pnpm verify`, `pnpm test:run`, `pnpm test:e2e`가 통과합니다

## 관련 문서

- PRD: `projects/PRO-66-웹-국제화/prd.md`
- 프로젝트 문서: `docs/architecture.md`(5·7·9절), `docs/contract.md`

## 위험과 열린 질문

- 언어를 바꾼 뒤 클라이언트 메시지를 새로 받는 방식(`router.refresh` 또는 전체 로드)은 spec에서 정합니다
