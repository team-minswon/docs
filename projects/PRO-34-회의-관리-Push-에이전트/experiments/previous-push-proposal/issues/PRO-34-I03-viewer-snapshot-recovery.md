---
draftId: PRO-34-I03
title: 공동 Viewer outbound 수렴과 snapshot 복구
repository: heymoa-web
dependsOn: [PRO-34-I01, PRO-34-I05]
---

# PRO-34-I03 — 공동 Viewer outbound 수렴과 snapshot 복구

갱신: 2026-08-19

## 제품 결과

참가자는 중복·역순·연결 끊김 뒤에도 같은 공동 Viewer 최신 상태로 수렴한다.

## 왜 필요한가

projection·policy·notification revision을 하나로 취급하면 정상 message를 버릴 수 있다. 마지막 delta가 빠진 경우 다음 event가 없어 gap을 발견하지 못할 수도 있다.

## 하는 것

- [ ] meeting-scoped WebSocket을 현재 권한으로 구독한다.
- [ ] shared delivery sequence와 사용자 notification sequence를 따로 관리한다.
- [ ] projection revision을 Viewer 적용의 동시성 기준으로 따로 관리한다.
- [ ] 한 feed의 gap에서도 두 feed를 모두 멈추고 후속 message를 buffer한다.
- [ ] gap·재연결·주기적 reconciliation에서 원자 snapshot을 적용하고 cutoff 이하를 폐기한 뒤 초과 buffer를 feed별 순서로 재생한다.
- [ ] notification은 required projection revision이 적용된 뒤 표시한다.

## 안 하는 것

- server 후보·근거를 직접 조회하지 않는다.
- Notifier 설정과 receipt UI는 PRO-34-I04가 맡는다.

## 완료 기준

- [ ] 중복·역순·중간 gap·마지막 delta 유실 fixture가 snapshot으로 수렴한다.
- [ ] snapshot 요청 중 다른 feed가 계속 도착해도 rollback·마지막 delta 유실 없이 수렴한다.
- [ ] 서로 다른 참가자가 같은 outbound prefix에서 같은 Viewer 항목을 본다.
- [ ] 권한 거부·삭제 뒤 기존 화면과 대기 message를 정리한다.

## 관련 문서

- PRD: projects/PRO-34-회의-관리-Push-에이전트/prd.md
- 프로젝트 문서: docs/contract.md, docs/openapi3.yml, docs/asyncapi.yml
