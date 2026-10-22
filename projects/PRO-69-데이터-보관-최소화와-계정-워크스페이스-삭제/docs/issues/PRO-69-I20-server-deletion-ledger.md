---
draftId: PRO-69-I20
title: 삭제 완료 목록 RDS 밖 기록과 백업 복구 재삭제 절차
repository: heymoa-server
milestone: "3 · 삭제 기능"
dependsOn: []
---

# PRO-69-I20 — 삭제 완료 목록 RDS 밖 기록과 백업 복구 재삭제 절차

## 배경

RDS 자동 백업 7일 안에 PITR로 복구하면 삭제한 데이터가 되살아난다. 재삭제 목록을 같은 RDS에 두면 복구와 함께 사라진다.

## 하는 것

- [ ] 삭제 완료 기록(사용자 id 해시, 워크스페이스·노트·프로젝트 id, 처리 시각)을 S3 별도 접두어에 쓴다. 이메일·이름은 쓰지 않는다
- [ ] 목록 보존 기간을 백업 보존 기간에 맞추는 규칙을 spec에서 정한다
- [ ] 복구 절차(복구 → 공개 전 목록으로 server·ai DB 재삭제 → 검증 표)를 `deploy/app/README.md`에 둔다
- [ ] 재삭제를 실행하는 내부 도구는 단건·internal 전용으로 둔다

## 안 하는 것

- 목록에 쓰는 호출: I16·I22

## 완료 기준

- [ ] lab에서 삭제 → 그 이전 시점 복원 → 절차대로 재삭제 → 검증 표가 0이다
- [ ] `./gradlew spotlessCheck build`가 통과한다

## 관련 문서

- PRD: `projects/PRO-69-데이터-보관-최소화와-계정-워크스페이스-삭제/prd.md`
- 프로젝트 문서: `docs/data-flow.md`, `docs/security.md`
