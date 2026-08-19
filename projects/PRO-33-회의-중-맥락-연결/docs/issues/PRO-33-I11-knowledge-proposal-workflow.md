---
draftId: PRO-33-I11
title: 회의 후보의 지식 효과 제안 workflow
repository: heymoa-ai
dependsOn: [PRO-33-I03, PRO-33-I04]
---

# PRO-33-I11 — 회의 후보의 지식 효과 제안 workflow

갱신: 2026-08-19

## 결과

저장된 후보·전이·근거와 후처리 차이를 분류·추출해 사람이 검토할 지식 항목·관계·결정 해소·할 일 변경 효과를 제안한다. 승인 그래프에는 직접 쓰지 않는다.

## 범위

- [ ] review revision에 고정한 line·transition·evidence·post diff와 선택한 이전 승인 맥락만 입력으로 받는다.
- [ ] item, relation, `DecisionResolution`, `ActionItemChange`, evidence 효과를 각각 typed proposal로 반환한다.
- [ ] proposal ordinal·target ID·base revision·source post diff ID·근거 ID를 안정적으로 반환한다.
- [ ] 이전 결정의 전체 대체·일부 대체·공존·철회·재확인을 서로 다른 resolution 제안으로 구분한다.
- [ ] 질문/답, 안건 occurrence/outcome, 할 일 변경의 identity와 사건을 분리한다.
- [ ] 같은 회의·본문 유사도·공유 근거만으로 회의 간 관계를 제안하지 않는다.
- [ ] run ID·prompt hash·model·workflow revision과 typed failure를 반환한다.

## 제외

- 승인 그래프·server DB 직접 쓰기
- 사람 선택 없이 proposal 적용
- 전체 그래프 탐색·챗봇 hop 계획

## 완료 기준

- [ ] 같은 proposal run 재전송은 server에서 하나로 수렴할 stable ordinal과 payload를 낸다.
- [ ] 모든 proposal이 실제 target revision과 하나 이상의 허용 근거를 가진다.
- [ ] K-41의 일부 대체, 할 일 변경, 질문 부분 답변, 안건 결과 fixture를 typed effect로 재현한다.
- [ ] 근거 없는 관계·resolution·담당자 확정을 성공으로 반환하지 않는다.
