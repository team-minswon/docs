---
draftId: PRO-66-I09
title: 데스크톱 앱 언어 선택과 앱 문구 영어판
repository: heymoa-web
milestone: "3 · 대시보드·데스크톱·서버"
dependsOn: [PRO-66-I05, PRO-66-I07]
---

# PRO-66-I09 — 데스크톱 앱 언어 선택과 앱 문구 영어판

## 배경

`apps/desktop`의 트레이 메뉴, 대화상자, 녹음 상태, 온보딩·회의 창 HTML이 한국어 고정이고(`lang="ko"`), 앱에는 언어 설정이 없습니다. 온보딩은 메인 웹 창보다 먼저 별도 세션에서 뜨므로 계정 언어를 알 수 없습니다. 이 이슈가 끝나면 앱이 OS·저장 언어로 시작하고, 로그인 뒤에는 웹(계정)이 정한 언어를 따릅니다.

## 하는 것

- [ ] `userData/preferences.json`에 언어를 저장하고, 없으면 OS 언어(ko 이면 ko, 그 밖은 en)로 정합니다
- [ ] 트레이, 대화상자, 녹음 상태, 온보딩·회의·캡처 화면 문구를 앱 언어 파일로 옮기고 영어판을 씁니다. 렌더러 HTML의 `lang`과 시간 형식도 언어를 따릅니다
- [ ] 메인 웹 창을 처음 열기 전에 `heymoa-lang` 쿠키가 없으면 앱 언어로 심습니다
- [ ] bridge에 `reportLanguage`를 더하고(`desktop-contracts` 포함), web이 함수가 있을 때만 화면 언어를 알립니다. main은 저장하고 트레이·열린 창을 갱신합니다
- [ ] 로그인 시작 요청에 `language`를 실어 보냅니다
- [ ] 렌더러 CSS에 전역 줄바꿈 규칙을 둡니다

## 안 하는 것

- 구버전 앱 지원 추가: 구버전은 한국어로 동작하면 됩니다
- 자동 업데이트 정책 변경

## 완료 기준

- [ ] 영어 OS에서 처음 실행하면 온보딩·트레이가 영어이고, 한국어 OS에서는 한국어입니다
- [ ] 영어 계정으로 로그인하면 한국어 OS에서도 트레이·회의 창·대화상자가 영어로 바뀌고, 앱 재시작·로그아웃 뒤에도 영어가 유지됩니다
- [ ] 영어 앱에서 로그인하면 브라우저 인증 완료 화면이 영어입니다
- [ ] 새 web이 `reportLanguage`가 없는 bridge(구버전 앱 흉내)에서 오류 없이 동작합니다(단위 테스트)
- [ ] `pnpm desktop:typecheck`, `pnpm desktop:test`, `pnpm verify`가 통과하고 `pnpm desktop:package`로 만든 앱을 위 시나리오로 확인합니다

## 관련 문서

- PRD: `projects/PRO-66-웹-국제화/prd.md`
- 프로젝트 문서: `docs/architecture.md`(6절), `docs/contract.md`, `docs/rollout.md`
