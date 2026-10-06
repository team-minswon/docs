---
draftId: PRO-55-I04
title: 데스크톱 로그인과 기존 웹 기록 runtime 통합
repository: heymoa-web
dependsOn: [PRO-55-I01, PRO-55-I02, PRO-55-I03]
---

# PRO-55-I04 — 데스크톱 로그인과 기존 웹 기록 runtime 통합

갱신: 2026-10-05

## 배경

bridge가 있어도 웹 provider가 기존 캡처를 선택하면 시스템 소리가 전사로 들어가지 않으며 인증 session도 별도로 이어야 합니다.

## 하는 것

- [ ] 브라우저 로그인 진입·callback 및 일회용 교환을 Electron session에 연결합니다.
- [ ] 기존 recording runtime에 데스크톱 캡처를 주입하고 source 안내·입력 상태를 노출합니다.
- [ ] OAuth 연동 왕복·기존 제품 navigation·bridge 버전 호환을 검증합니다.

## 안 하는 것

임의 브라우저 쿠키 가져오기·UA 위장·전사 client 복제는 하지 않습니다.

## 완료 기준

- [ ] 새 앱 설치 후 시스템 브라우저 로그인→앱 API 인증 성공
- [ ] 웹 핵심 기능·회의 기록·전사·채팅·설정 흐름 유지
- [ ] bridge 없는 브라우저·구버전 앱에서 이해할 수 있는 fallback/업데이트 안내

## 관련 문서

- [PRD](../../prd.md)
- [책임 경계](../architecture.md)
- [앱 계약](../contract.md)
- [보안](../security.md)
- [출시](../rollout.md)
- [검증](../qa.md)

