---
draftId: PRO-33-I07
title: 정정 근거가 무엇을 뒤집었는지 남는다
repository: heymoa-ai
dependsOn: []
---

# PRO-33-I07 — 정정 근거가 무엇을 뒤집었는지 남는다

## 배경

실시간 분류가 기존 후보를 정정할 때 `CORRECT` 연산을 내고, server 계약은 그 연산에
`SUPPORTS`와 `REFUTES` 근거를 각각 최소 하나씩 요구한다. 모델은 뒤집는 발화 한 줄만
내므로, 투영층이 그 `REFUTES` 줄을 복제해 `SUPPORTS`를 만들어 계약을 통과시킨다.

2026-09-01 배포 덤프 실측에서 그 결과가 둘로 나타났다.

- `CORRECT` 35건 중 23건이 `SUPPORTS`와 `REFUTES`에 **같은 세그먼트**를 실었다.
  화면은 근거를 `segmentId`와 role의 조합으로 그리므로 같은 전사 문장이 한 카드에
  두 번 선다.
- `REFUTES`가 **대체되는 이전 revision의 근거 줄**을 가리킨 경우가 35건 중 0건이다.
  원장만 읽어서는 이 정정이 무엇을 뒤집었는지 알 수 없다.

같은 역할 규칙에서 출력이 버려지기도 한다. 같은 날 `INVALID_EVIDENCE_ROLE`로 19건이
드롭됐고, 그만큼의 명제가 화면에 오지 못했다.

이 작업이 끝나면 정정 하나에서 「무엇이 무엇으로 바뀌었는가」를 원장만으로 되짚을 수 있다.

## 하는 것

- [ ] `CORRECT`의 `REFUTES`가 대체 대상 revision의 근거 줄을 가리키도록 한다.
- [ ] `SUPPORTS`를 `REFUTES` 줄에서 복제하는 파생을 걷는다.
- [ ] 역할 규칙 위반으로 드롭되는 출력의 사유별 건수를 실행 지표에 남긴다.

## 안 하는 것

- 화면에서 중복 근거를 접는 처리는 heymoa-web 범위이므로 여기서 하지 않는다.
- server의 근거 역할 계약(`ContextApplyValidator`)은 바꾸지 않는다. 계약이 요구하는
  값을 정직하게 채우는 것이 이 초안의 범위다.

## 완료 기준

- [ ] 한 회의를 재생한 뒤 `CORRECT` revision 중 `SUPPORTS`와 `REFUTES`가 같은
      세그먼트인 건수가 0이다.
- [ ] `CORRECT` revision마다 `REFUTES` 근거가 직전 revision의 근거 집합과 교집합을
      갖는다.
- [ ] 역할 위반 드롭 건수가 지표로 출력되고, 재생 전후를 비교할 수 있다.

## 관련 문서

- PRD: `projects/PRO-33-회의-중-맥락-연결/prd.md`
- 이슈 지도: `projects/PRO-33-회의-중-맥락-연결/docs/issue-map.md`

## 위험과 열린 질문

- 대체 대상의 근거 줄은 이전 cycle의 배치에 속한다. 그 줄이 현재 배치 밖이면 server의
  근거 출처 검사에 걸린다. 계약 안에서 가리킬 수 있는지 먼저 확인해야 한다.
