---
draftId: PRO-69-I08
title: ai 데이터 삭제 계약 — 워크스페이스 · 프로젝트 · 채팅 단위 삭제 소비
repository: heymoa-ai
milestone: "3 · 삭제 기능"
dependsOn: []
---

# PRO-69-I08 — ai 데이터 삭제 계약 — 워크스페이스 · 프로젝트 · 채팅 단위 삭제 소비

## 배경

ai는 `NOTE_DELETED`만 소비한다. 프로젝트 단위 테이블(`project_knowledge_index`·`project_knowledge_versions`·`project_analysis_runs`·`relation_events`·`agenda_index` 등)은 노트 삭제로 지워지지 않는다(승인 항목은 독립 자산으로 남긴다). 채팅 대화 원문은 LangGraph 체크포인트(`thread_id=chat_id`)와 턴 펜스에 남는데 채팅 삭제 경로가 없다. 이 이슈가 끝나면 server가 보낸 워크스페이스·채팅 단위 삭제 메시지로 ai의 프로젝트·채팅 데이터가 지워진다.

## 하는 것

- [ ] server → ai 워크스페이스 단위 삭제 메시지(프로젝트 id 목록 포함 여부는 spec)를 소비해 프로젝트·워크스페이스 단위 행을 지운다(멱등)
- [ ] server → ai 채팅 단위 삭제 메시지를 소비해 체크포인트·턴 펜스를 지운다(멱등)
- [ ] 늦게 되살아난 행을 다시 지우는 sweep 안전망을 노트 삭제와 같은 방식으로 둔다
- [ ] 메시지 계약을 `docs/contract.md`와 맞춘다. server 발행(I09·I11)보다 먼저 운영에 배포한다

## 안 하는 것

- 노트 단위 삭제: 기존 경로
- 메시지 발행: I09(워크스페이스), I11(탈퇴자 개인 채팅)

## 완료 기준

- [ ] 워크스페이스 메시지를 받으면 해당 프로젝트의 ai 행이 0개이고, 채팅 메시지를 받으면 그 채팅의 체크포인트·턴 펜스 행이 0개다(테스트)
- [ ] 같은 메시지를 두 번 받아도 성공이다(테스트)
- [ ] ai 레포 검증 명령이 통과한다

## 관련 문서

- PRD: `projects/PRO-69-데이터-보관-최소화와-계정-워크스페이스-삭제/prd.md`
- 프로젝트 문서: `docs/contract.md`, `docs/data-flow.md`
