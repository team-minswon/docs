---
draftId: PRO-55-I07
title: 실제 회의 캡처와 배포 수용 검증 및 적대적 리뷰
repository: heymoa-web
dependsOn: [PRO-55-I06]
---

# PRO-55-I07 — 실제 회의 캡처와 배포 수용 검증 및 적대적 리뷰

갱신: 2026-10-05

## 배경

가짜 stream·빌드 통과는 OS 권한과 실제 회의 캡처의 증거가 아닙니다.

## 하는 것

- [ ] qa.md의 Mac·Windows 실제 캡처·장치 변경·종료·인증·설치 시나리오를 실행합니다.
- [ ] 독립·적대적 리뷰로 bridge·인증·capture lifecycle 결함을 해결합니다.
- [ ] 웹 필수 검증·browser 검증·패키지 크기와 미검증 조건을 보고합니다.

## 안 하는 것

미실행 검증을 성공으로 기재하지 않습니다.

## 완료 기준

- [ ] 웹 필수 게이트 통과, 실제 OS 증거와 명령/아티팩트 경로 보존
- [ ] Zoom/Webex 상대방 소리·마이크·권한 거부·Bluetooth·sleep/wake·종료 검증
- [ ] 리뷰 결함 해결, Windows 미실측은 완료와 구분
- [ ] OS별 전체 QA 증거표를 작성하고 실제 Windows 로그인·캡처·종료·설치가 미검증이면 이슈와 프로젝트를 완료 처리하지 않음

## 관련 문서

- [PRD](../../prd.md)
- [책임 경계](../architecture.md)
- [앱 계약](../contract.md)
- [보안](../security.md)
- [출시](../rollout.md)
- [검증](../qa.md)
