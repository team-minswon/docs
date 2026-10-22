---
draftId: PRO-69-I12
title: 실시간 연결 사용자 단위 종료 — SSE · WebSocket
repository: heymoa-server
milestone: "3 · 삭제 기능"
dependsOn: [PRO-69-I11]
---

# PRO-69-I12 — 실시간 연결 사용자 단위 종료 — SSE · WebSocket

## 배경

SSE는 토큰 만료와 멤버십 재확인으로만 닫히고, WS는 핸드셰이크 한 번 뒤 토큰과 무관하게 산다. 소켓 레지스트리는 socketId로만 닫는다. 이 이슈가 끝나면 사용자 세션 폐기가 모든 인스턴스의 그 사용자 연결을 닫는다.

## 하는 것

- [ ] 사용자 세션 폐기 사건을 Valkey로 모든 인스턴스에 뿌린다(커밋 뒤)
- [ ] SSE는 기존 사용자 채널로 닫는다. WS는 `session.principal.name` 색인을 더해 닫는다
- [ ] 진행 중 녹음이 있으면 정상 종료(정산) 경로로 끝낸다(탈퇴·삭제는 녹음 중이면 거절되므로 경합 대비)
- [ ] 워크스페이스 삭제 때 그 워크스페이스의 연결도 닫는다(멤버십 재확인으로 충분한지 spec에서 확인)

## 안 하는 것

- 토큰 검사: I11

## 완료 기준

- [ ] 폐기 사건 뒤 다른 인스턴스의 SSE·WS 연결이 닫힌다(통합 테스트)
- [ ] `./gradlew spotlessCheck build`가 통과한다

## 관련 문서

- PRD: `projects/PRO-69-데이터-보관-최소화와-계정-워크스페이스-삭제/prd.md`
- 프로젝트 문서: `docs/security.md`, `docs/architecture.md`
