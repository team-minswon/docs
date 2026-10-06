---
draftId: PRO-36-I01
title: 회의 간 연결 도메인
repository: heymoa-server
dependsOn: []
---

# PRO-36-I01 — 회의 간 연결 도메인

갱신: 2026-10-06

## 제품 결과

회의 뒤 분석이 낸 "이번 회의 명제 → 앞선 회의 명제" 연결이 저장되고, 프로젝트 단위로 노트를 가로질러 조회된다.

## 왜 필요한가

지금 콜백은 승인 지식만 끝점으로 받고, 요청 밖 참조가 하나라도 있으면 `REFERENCE_OUT_OF_SCOPE` 로 콜백 전체를 거절한다. 앞선 회의 명제를 가리키는 순간 분석 결과가 통째로 버려진다.

## 하는 것

- [ ] 별도 테이블(가칭 `meeting_links`): `source_note_id` · source(proposalId, revision) · `target_note_id` · target(proposalId, revision) · kind · definitionVersion · label · judgment · reason · 출처 요청 ID. 근거 발화는 하위 표
- [ ] 회의 분석 요청 `inputs.priorNotes[{noteId, startedAt}]`: 같은 프로젝트의 앞선 노트. 상한(최근 N 개)을 둔다
- [ ] 콜백 `RELATIONS.meetingLinks` 를 받는다. target 노트가 그 요청의 `priorNotes` 안이고 revision 이 그 노트 명제 이력에 있는지 연결마다 본다. 위반은 그 연결만 거절하고 사유를 남긴다. `meetingLinks.target` 은 `REFERENCE_OUT_OF_SCOPE` 검사에서 뺀다
- [ ] 받을 때 그 노트 출발 행을 지우고 다시 쓴다. 같은 트랜잭션이라 교체가 원자적이다
- [ ] 조회: 노트별 연결(검토 화면용), 프로젝트 단위 노트 쌍별 연결과 끝점 명제 본문
- [ ] 안건 간 연결: 끝점 명제가 속한 요약 섹션으로 묶어 "안건 쌍별 연결"을 조회에 싣는다. 섹션 표시 종류는 그 안 연결 중 가장 강한 것(충돌 > 해결 > 승계 > 의존). 새로 저장하지 않고 연결과 요약 섹션에서 계산한다
- [ ] docs `openapi3-ai.yml` 과 server 공개 계약에 반영한다

## 안 하는 것

- `relation_events` 확장. 그쪽은 노트 잠금 순번·바퀴 멱등·접기가 있는 회의 중 이력 원장이고, 이쪽은 실행마다 바뀌는 스냅숏이다
- 승인 안 된 할 일의 상태 변경(`taskChanges` 는 승인 할 일만)
- 사람의 연결 수락·기각. 정확도는 ai 판정 구조가 맡는다

## 완료 기준

- [ ] 범위 안 연결은 저장되고, 범위 밖 연결은 그 연결만 거절되며 나머지 결과는 반영된다
- [ ] 재분석하면 그 노트 출발 연결이 새 결과로 바뀌고 옛 행이 남지 않는다
- [ ] 조회가 노트를 가로질러 연결과 끝점 본문을 돌려주고, 끝점 명제가 지워지면 빠진다
- [ ] `meetingLinks` 가 없는 옛 ai 콜백도 그대로 받는다 (ai 보다 먼저 배포)
