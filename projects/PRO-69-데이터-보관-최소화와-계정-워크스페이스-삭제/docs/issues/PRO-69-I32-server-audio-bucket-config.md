---
draftId: PRO-69-I32
title: 음성 버킷 설정 분리
repository: heymoa-server
milestone: "운영 보안"
dependsOn: [PRO-69-I31]
---

# PRO-69-I32 — 음성 버킷 설정 분리

## 배경

버킷을 분리하면 서버가 음성과 공유 메일 PDF를 다른 버킷에 써야 한다.

## 하는 것

- [ ] 음성 저장·조회·삭제·presigned URL 경로가 음성 버킷 설정을 쓰고, 공유 메일은 기존 버킷을 쓴다
- [ ] 분리 전 객체 처리(옮기지 않고 30일 만료에 맡기는지)를 spec에서 정한다
- [ ] taskdef·README 갱신

## 안 하는 것

- 버킷 생성: I31

## 완료 기준

- [ ] lab에서 회의 녹음·화자 분리·직후 삭제가 새 버킷에서 동작한다
- [ ] `./gradlew spotlessCheck build`가 통과한다

## 관련 문서

- PRD: `projects/PRO-69-데이터-보관-최소화와-계정-워크스페이스-삭제/prd.md`
- 프로젝트 문서: `docs/security.md`

## 위험과 열린 질문

버킷을 분리하지 않기로 하면 이 이슈는 닫는다.
