---
draftId: PRO-69-I15
title: 워크스페이스 · 프로젝트 단위 삭제 소비
repository: heymoa-ai
milestone: "3 · 삭제 기능"
dependsOn: []
---

# PRO-69-I15 — 워크스페이스 · 프로젝트 단위 삭제 소비

## 배경

ai는 `NOTE_DELETED`만 소비한다. 프로젝트 단위 테이블(`project_knowledge_index`·`project_knowledge_versions`·`project_analysis_runs`·`relation_events`·`agenda_index` 등)은 노트 삭제로 지워지지 않는다(승인 항목은 독립 자산으로 남긴다). 이 이슈가 끝나면 워크스페이스 삭제가 ai의 프로젝트 단위 데이터까지 지운다.

## 하는 것

- [ ] server → ai 워크스페이스 단위 삭제 메시지(프로젝트 id 목록 포함 여부는 spec)를 소비해 프로젝트·워크스페이스 단위 행을 지운다(멱등)
- [ ] sweep 안전망을 둔다
- [ ] server 발행(I16)보다 먼저 운영에 배포한다

## 안 하는 것

- 노트 단위 삭제: 기존 경로

## 완료 기준

- [ ] 메시지를 받으면 해당 프로젝트의 ai 행이 0개다(테스트)
- [ ] 두 번 받아도 성공이다(테스트)
- [ ] ai 레포 검증 명령이 통과한다

## 관련 문서

- PRD: `projects/PRO-69-데이터-보관-최소화와-계정-워크스페이스-삭제/prd.md`
- 프로젝트 문서: `docs/contract.md`, `docs/architecture.md`
