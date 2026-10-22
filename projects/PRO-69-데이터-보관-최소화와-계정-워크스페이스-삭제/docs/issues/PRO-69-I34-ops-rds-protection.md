---
draftId: PRO-69-I34
title: RDS 마스터 비밀 회전과 삭제 보호
repository: 운영 설정
milestone: "운영 보안"
owner: 에이전트(사람 승인 뒤 AWS CLI 적용)
dependsOn: []
---

# PRO-69-I34 — RDS 마스터 비밀 회전과 삭제 보호

## 배경

RDS 마스터 비밀 회전이 꺼져 있고(README는 「7일마다」라고 적음) 삭제 보호도 꺼져 있다. server·ai 모두 마스터 계정으로 접속한다.

## 하는 것

- [ ] 회전을 켜기 전에 server·ai가 회전 뒤 새 비밀로 다시 접속하는지 확인한다(태스크 시작 때만 읽으면 회전이 장애가 된다)
- [ ] 확인되면 회전을 켜고, 아니면 앱 쪽 대책을 후속 이슈로 남긴다
- [ ] `DeletionProtection`을 켠다
- [ ] README를 실제 값으로 고친다

## 안 하는 것

- 앱 DB 계정 분리: 범위 밖

## 완료 기준

- [ ] `describe-secret`의 회전 설정과 `describe-db-instances`의 삭제 보호가 켜짐이다
- [ ] 회전 한 번 뒤 server·ai가 정상 접속한다

## 관련 문서

- PRD: `projects/PRO-69-데이터-보관-최소화와-계정-워크스페이스-삭제/prd.md`
- 프로젝트 문서: `docs/security.md`, `docs/risks.md`
