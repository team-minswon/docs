---
draftId: PRO-33-I02
title: 4-node 상태 델타 실시간 workflow
repository: heymoa-ai
dependsOn: [PRO-33-I01]
---

# PRO-33-I02 — 4-node 상태 델타 실시간 workflow

갱신: 2026-08-19

## 결과

AI가 현재 화면에 새 줄을 열거나 기존 줄을 수정하고, 코드는 before/after diff로 전이와 근거를 만든다.

## 범위

- [ ] 연구 코드명 S3의 build-context, invoke-model, parse-deltas, apply-deltas 네 node만 제품 계약에 연결한다.
- [ ] timeout·연결 실패만 invoke-model에서 제한 재시도한다.
- [ ] line ID·kind·content·state·evidence role과 선택 값을 parser 계약으로 낸다.
- [ ] 미지 필드는 extra에 보존하고 malformed output은 typed failure로 반환한다.
- [ ] `extra`에 credential 패턴이나 요청 scope 밖 ID가 있으면 저장 가능한 성공으로 반환하지 않는다.
- [ ] server가 준 source segment ID를 delta별로 되돌려 주고 새 ID를 만들지 않으며, `deltaOrdinal`로 transition과 안정적으로 연결한다.
- [ ] 상태 단조성, 명시 철회와 전체 segment 근거를 code diff에 적용한다.
- [ ] axis는 extra로 보존하며 정식 필드와 overwrite guard는 별도 승격 gate 뒤에만 연다.
- [ ] run ID·prompt hash·model·workflow revision을 반환한다.

## 제외

- S1의 classify·lookup·bind·relation node
- checkpointer와 장기 agent state
- 승인·관계 그래프·실시간 검색

## 완료 기준

- [ ] prefix fixture에서 미래 발화를 사용하지 않는다.
- [ ] 같은 줄 수정은 새 줄 생성이 아니라 전이로 나온다.
- [ ] 원문에 없는 근거·화자·담당자를 만들지 않는다.
- [ ] 필드 유실과 빈 성공이 없다.
- [ ] 층 2의 WITHDRAWN·INSIGHT와 층 3의 INSIGHT line ID를 제외하는 fixture가 통과한다.
