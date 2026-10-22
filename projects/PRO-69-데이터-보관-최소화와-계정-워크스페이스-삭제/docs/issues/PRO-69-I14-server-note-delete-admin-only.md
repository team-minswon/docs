---
draftId: PRO-69-I14
title: 노트 삭제 관리자 전용과 시스템 삭제 진입점
repository: heymoa-server
milestone: "3 · 삭제 기능"
dependsOn: [PRO-69-I25]
---

# PRO-69-I14 — 노트 삭제 관리자 전용과 시스템 삭제 진입점

## 배경

노트 삭제는 지금 노트 멤버 누구나 할 수 있고(`requireNoteMemberForDeletion`), 제품 문서는 「회의 시작자 또는 ADMIN」이다. 결정은 관리자만이다. 워크스페이스 삭제 작업은 사람 권한 없이 노트를 지울 진입점이 필요하다.

## 하는 것

- [ ] 사람 경로의 노트 삭제를 ADMIN만 허용한다(아니면 403)
- [ ] 사람 권한 검사와 분리한 시스템용 노트 삭제 진입점을 둔다(아웃박스 경로는 기존과 같음)
- [ ] 배포 순서: web 버튼 숨김(I25) 뒤에 켠다

## 안 하는 것

- 워크스페이스 삭제 작업: I16

## 완료 기준

- [ ] MEMBER의 노트 삭제가 403이고 아무것도 바뀌지 않는다(테스트)
- [ ] 시스템 진입점이 권한 검사 없이 같은 연쇄 삭제를 한다(테스트)
- [ ] `./gradlew spotlessCheck build`가 통과한다

## 관련 문서

- PRD: `projects/PRO-69-데이터-보관-최소화와-계정-워크스페이스-삭제/prd.md`
- 프로젝트 문서: `docs/userflow.md`, `docs/contract.md`
