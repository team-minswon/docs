---
draftId: PRO-55-I02
title: 시스템 브라우저 로그인과 데스크톱 일회용 세션 교환 구현
repository: heymoa-server
dependsOn: []
---

# PRO-55-I02 — 시스템 브라우저 로그인과 데스크톱 일회용 세션 교환 구현

갱신: 2026-10-05

## 배경

Google 인증은 embedded user-agent 정책이 있고 OS 브라우저의 HttpOnly 쿠키는 Electron session과 공유되지 않습니다.

## 하는 것

- [ ] 기존 OAuth·쿠키·redirect 정책을 조사하고 브라우저 로그인→일회용 code 교환 경로를 구현합니다.
- [ ] PKCE·state·짧은 만료·원자적 1회 교환·동일 기기 challenge 결합을 검증합니다.
- [ ] 기존 웹 로그인 호환을 유지하며 성공 교환은 Electron HTTP session에서 HttpOnly 쿠키를 설정합니다.
- [ ] 앱에서 인증된 계정·workspace에 결합한 일회용 연결 OAuth 시작 ticket과 승인된 callback을 제공하고 브라우저 계정 불일치·만료·재사용을 거부합니다.

## 안 하는 것

Electron callback 수신·웹 로그인 진입 분기는 I04가 담당합니다.

## 완료 기준

- [ ] 기존 웹 로그인 회귀 없음
- [ ] code 재사용·잘못된 verifier/state·만료·열린 redirect 거부 테스트
- [ ] 토큰을 URL·renderer·로그로 전달하지 않고 로그인 후 기존 API 사용
- [ ] 브라우저가 다른 계정 또는 미로그인 상태여도 의도한 앱 계정·workspace의 연결만 승인

## 관련 문서

- [PRD](../../prd.md)
- [책임 경계](../architecture.md)
- [앱 계약](../contract.md)
- [보안](../security.md)
- [출시](../rollout.md)
- [검증](../qa.md)
