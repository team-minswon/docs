---
draftId: PRO-33-I04
title: 회의 후 후처리 lane과 채택 gate
repository: heymoa-ai
dependsOn: [PRO-33-I02]
---

# PRO-33-I04 — 회의 후 후처리 lane과 채택 gate

갱신: 2026-08-19

## 결과

실시간 graph와 분리된 regress→rekind→derive→check 흐름이 추가·이름 보정·계약 위반을 구분한다.

## 범위

- [ ] 종료 run과 확정 전사 참조를 별도 진입점에서 소비한다.
- [ ] regress는 새 줄만 추가하고 기존 line ID 수정을 거부한다.
- [ ] rekind는 기존 kind를 답으로 노출하지 않고 kind만 제안한다.
- [ ] derive는 국소 mention에서 계산 가능한 값만 만든다.
- [ ] check는 실행·생략 node와 계약 위반을 typed result로 남긴다.
- [ ] 원 실시간 run과 후처리 차이를 보존한다.
- [ ] 채택한 addition·kind·derived diff를 저장과 같은 transaction의 POST_* meeting event로 기록한다.

## 제외

- 효과가 미확인인 node의 자동 활성화
- 과거 실시간 화면 소급 수정
- 자동 회의 간 링크와 관계 생성

## 완료 기준

- [ ] 기존 줄 수정과 rekind의 비-kind 수정이 실패한다.
- [ ] 생략 node가 정상 실행으로 표시되지 않는다.
- [ ] regress·rekind 제품 활성화는 각각 증분 효과 근거가 있을 때만 열린다.
