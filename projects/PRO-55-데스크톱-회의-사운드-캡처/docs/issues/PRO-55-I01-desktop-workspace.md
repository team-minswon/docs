---
draftId: PRO-55-I01
title: 웹 루트를 유지하는 Electron workspace와 보안 경계 구축
repository: heymoa-web
dependsOn: []
---

# PRO-55-I01 — 웹 루트를 유지하는 Electron workspace와 보안 경계 구축

갱신: 2026-10-05

## 배경

같은 운영 웹을 여는 얇은 앱 기반이 없고 기존 pnpm·TypeScript·Vercel 설정은 단일 웹을 가정합니다.

## 하는 것

- [ ] apps/desktop workspace와 독립 TypeScript 빌드·테스트 명령을 추가합니다.
- [ ] 운영 HTTPS exact origin·메인 frame IPC 검증·최소 preload API·navigation 정책을 구현합니다.
- [ ] 웹 tracing과 desktop packager files allowlist를 분리합니다.
- [ ] 지원 Electron 버전·OS 행렬·미지원 시작 차단을 확정하고 packaged capture 테스트용 로컬 .app 명령을 제공합니다.

## 안 하는 것

캡처 믹싱·로그인 교환·제품 트레이는 후속 초안에서 구현합니다.

## 완료 기준

- [ ] web 기존 검증과 desktop typecheck·보안 계약 테스트 통과
- [ ] 외부 frame·origin·payload 및 popup에 캡처 권한 비노출
- [ ] 앱 패키지에 .next·웹 서버·웹 source 미포함

## 관련 문서

- [PRD](../../prd.md)
- [책임 경계](../architecture.md)
- [앱 계약](../contract.md)
- [보안](../security.md)
- [출시](../rollout.md)
- [검증](../qa.md)
