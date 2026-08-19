---
draftId: PRO-34-I04
title: Notifier 설정과 사용자 receipt UI
repository: heymoa-web
dependsOn: [PRO-34-I02, PRO-34-I05]
---

# PRO-34-I04 — Notifier 설정과 사용자 receipt UI

갱신: 2026-08-19

## 제품 결과

허용된 사용자는 공용 Notifier를 끄고 켜며, 각 사용자는 자신의 강조를 열거나 닫을 수 있다.

## 왜 필요한가

공용 policy와 개인 receipt를 같은 상태로 다루면 한 사용자의 행동이 다른 참가자 화면을 바꾸거나 후보 승인처럼 보일 수 있다.

## 하는 것

- [ ] 공용 on/off와 policy revision을 모든 참가자에게 같은 값으로 보여 준다.
- [ ] 권한 있는 사용자만 expected policy revision으로 설정을 바꾼다.
- [ ] 사용자별 notification과 VIEWED·DISMISSED receipt를 표시한다.
- [ ] stale policy·권한 거부·재연결 뒤 server snapshot과 수렴한다.
- [ ] 알림 처리와 회의 결과 확인을 다른 동작으로 표현한다.

## 안 하는 것

- 알림 type·threshold를 web에서 판정하지 않는다.
- receipt로 PRO-33 confirmation을 보내지 않는다.

## 완료 기준

- [ ] 한 사용자의 dismiss가 다른 사용자의 notification이나 Viewer를 바꾸지 않는다.
- [ ] policy conflict에서 낙관적 성공을 되돌리고 current policy를 보여 준다.
- [ ] off 뒤에도 Viewer가 계속 갱신된다.

## 관련 문서

- PRD: projects/PRO-34-회의-관리-Push-에이전트/prd.md
- 프로젝트 문서: docs/contract.md, docs/openapi3.yml, docs/asyncapi.yml
