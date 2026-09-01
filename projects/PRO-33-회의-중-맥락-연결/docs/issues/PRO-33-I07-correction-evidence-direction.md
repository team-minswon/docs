---
draftId: PRO-33-I07
title: 정정 근거가 무엇을 뒤집었는지 가리킨다
repository: heymoa-ai
dependsOn: []
---

# PRO-33-I07 — 정정 근거가 무엇을 뒤집었는지 가리킨다

## 배경

실시간 분류가 기존 후보를 정정할 때 `CORRECT` 연산을 낸다. server 계약은 그 연산에
`SUPPORTS`와 `REFUTES` 근거를 각각 최소 하나씩 요구한다. 모델은 뒤집는 발화 한 줄만
내므로, 투영층이 그 `REFUTES` 줄을 복제해 `SUPPORTS`를 만들어 계약을 통과시킨다.

그 파생 때문에 두 값이 같은 것을 가리킨다. 근거 둘이 같은 세그먼트면 화면은 같은 전사
문장을 한 카드에 두 번 세우고, 원장만 읽어서는 이 정정이 **무엇을** 뒤집었는지 알 수
없다. `REFUTES`가 대체 대상 revision의 근거를 가리켜야 그 관계가 남는다.

이 작업이 끝나면 정정 하나에서 「무엇이 무엇으로 바뀌었는가」를 원장으로 되짚을 수 있다.

## 하는 것

- [ ] `CORRECT`의 `REFUTES`가 대체 대상 revision의 근거 줄을 가리키게 한다.
- [ ] `SUPPORTS`를 `REFUTES` 줄에서 복제하는 파생을 걷는다.

## 안 하는 것

- 화면에서 중복 근거를 접는 처리는 heymoa-web 범위다.
- server의 근거 역할 계약은 바꾸지 않는다. 계약이 요구하는 값을 정직하게 채우는 것이
  이 초안의 범위다.

## 완료 기준

- [ ] `CORRECT` revision 중 `SUPPORTS`와 `REFUTES`가 같은 세그먼트인 것이 없다.
- [ ] `CORRECT` revision의 `REFUTES` 근거가 직전 revision의 근거 집합과 교집합을 갖는다.

## 관련 문서

- PRD: `projects/PRO-33-회의-중-맥락-연결/prd.md`
- 이슈 지도: `projects/PRO-33-회의-중-맥락-연결/docs/issue-map.md`

## 위험과 열린 질문

- 대체 대상의 근거 줄은 이전 cycle의 배치에 속한다. server의 근거 출처 검사는 현재
  배치 밖의 줄을 제한하므로, 계약 안에서 가리킬 수 있는지 먼저 확인해야 한다.
