---
draftId: PRO-69-I04
title: heymoa-audio 수명주기 30일 · 미완료 멀티파트 정리 · 버전 관리 꺼짐 확인
repository: 운영 설정
milestone: "2 · 음성 남기지 않기"
owner: 에이전트(사람 승인 뒤 AWS CLI 적용)
dependsOn: []
---

# PRO-69-I04 — heymoa-audio 수명주기 30일 · 미완료 멀티파트 정리 · 버전 관리 꺼짐 확인

## 배경

`heymoa-audio`의 수명주기 규칙은 `share-mails/` 30일 하나뿐이고 음성과 미완료 멀티파트 조각에는 규칙이 없다. 버전 관리는 꺼져 있다(2026-10-22 실측). 켜져 있으면 지워도 이전 버전이 남아 삭제가 숨김이 된다. 이 이슈가 끝나면 어떤 이유로 남은 음성도 30일 뒤 지워진다.

## 하는 것

- [ ] `notes/` 접두어에 30일 만료 규칙을 더한다(`share-mails/` 규칙은 유지). `notes/warmup/`을 같은 규칙에 넣을지 확인한다
- [ ] 버킷 전체에 미완료 멀티파트 업로드 정리 규칙(짧은 기간)을 더한다
- [ ] 버전 관리가 꺼져 있음을 다시 확인한다. 켜져 있으면 비현재 버전 만료도 건다
- [ ] 적용한 규칙과 확인 명령을 heymoa-server `deploy/app/README.md`의 S3 절에 반영한다(「음성 수명주기 없음(보류)」 문장 정정)

## 안 하는 것

- 버킷 분리·정책·암호화: I31

## 완료 기준

- [ ] `aws s3api get-bucket-lifecycle-configuration` 결과에 세 규칙이 있다
- [ ] `aws s3api get-bucket-versioning` 결과가 꺼짐이다
- [ ] README의 S3 절이 실제 규칙과 같다

## 관련 문서

- PRD: `projects/PRO-69-데이터-보관-최소화와-계정-워크스페이스-삭제/prd.md`
- 프로젝트 문서: `docs/security.md`, `docs/baseline.md`
