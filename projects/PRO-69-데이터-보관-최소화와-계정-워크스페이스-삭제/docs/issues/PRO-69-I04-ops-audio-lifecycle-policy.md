---
draftId: PRO-69-I04
title: heymoa-audio 음성 30일 수명주기와 버킷 정책 강화
repository: 운영 설정
milestone: "2 · 음성 남기지 않기"
owner: 에이전트(사람 승인 뒤 AWS CLI 적용)
dependsOn: []
---

# PRO-69-I04 — heymoa-audio 음성 30일 수명주기와 버킷 정책 강화

## 배경

`heymoa-audio`의 수명주기 규칙은 `share-mails/` 30일 하나뿐이고 음성과 미완료 멀티파트 조각에는 규칙이 없다. 버전 관리는 꺼져 있다(2026-10-22 실측). 켜져 있으면 지워도 이전 버전이 남아 삭제가 숨김이 된다. 음성 전용 버킷은 따로 만들지 않고 암호화는 SSE-S3를 유지한다(사용자 결정). 기존 버킷에 접두어 수명주기와 정책 강화만 건다. 이 이슈가 끝나면 어떤 이유로 남은 음성도 30일 뒤 지워지고 버킷 접근이 서버 태스크 역할로 좁혀진 것이 기록된다.

## 하는 것

- [ ] `notes/` 접두어에 30일 만료 규칙을 더한다(`share-mails/` 규칙은 유지). `notes/warmup/`을 같은 규칙에 넣을지 확인한다
- [ ] 버킷 전체에 미완료 멀티파트 업로드 정리 규칙(짧은 기간)을 더한다
- [ ] 버전 관리가 꺼져 있음을 다시 확인한다. 켜져 있으면 비현재 버전 만료도 건다
- [ ] 버킷 정책을 강화한다: TLS 강제 유지, 퍼블릭 차단 4개·ACL 끔 확인, 서버 태스크 역할만 Put/Get/Delete/List 하도록 최소 권한을 확인하고 넓은 허용이 있으면 좁힌다
- [ ] 암호화가 SSE-S3(버킷 키)인지 확인하고 그대로 둔다. pyannote 전달이 1시간 presigned URL뿐인지 확인한다
- [ ] 적용한 규칙과 확인 명령을 heymoa-server `deploy/app/README.md`의 S3 절에 반영한다(「음성 수명주기 없음(보류)」 문장 정정)

## 안 하는 것

- 음성 전용 버킷 분리·서버 버킷 설정 분리: 하지 않는다(사용자 결정)
- SSE-KMS 전환: 하지 않는다(사용자 결정)
- CloudTrail·S3 데이터 이벤트: 후속(I15)

## 완료 기준

- [ ] `aws s3api get-bucket-lifecycle-configuration` 결과에 `share-mails/`·`notes/`·미완료 멀티파트 규칙이 있다
- [ ] `get-bucket-versioning`이 꺼짐, `get-bucket-encryption`이 SSE-S3, `get-bucket-policy`·`get-public-access-block` 결과가 이슈에 있다
- [ ] README의 S3 절이 실제 규칙과 같다

## 관련 문서

- PRD: `projects/PRO-69-데이터-보관-최소화와-계정-워크스페이스-삭제/prd.md`
- 프로젝트 문서: `docs/security.md`, `docs/baseline.md`
