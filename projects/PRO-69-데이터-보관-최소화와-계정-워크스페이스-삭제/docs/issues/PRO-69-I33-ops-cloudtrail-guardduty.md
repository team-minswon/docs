---
draftId: PRO-69-I33
title: CloudTrail · S3 데이터 이벤트 · GuardDuty
repository: 운영 설정
milestone: "운영 보안"
owner: 에이전트(사람 승인 뒤 AWS CLI 적용)
dependsOn: []
---

# PRO-69-I33 — CloudTrail · S3 데이터 이벤트 · GuardDuty

## 배경

CloudTrail trail이 없어 운영자의 비밀 조회·SSM 명령이 기본 90일 이벤트 기록에만 남는다. GuardDuty는 꺼져 있다. 음성 객체를 누가 읽었는지 남는 곳이 없다.

## 하는 것

- [ ] 다중 리전 CloudTrail trail(로그 파일 검증 켬)을 전용 S3 버킷에 둔다
- [ ] 음성 버킷에 S3 데이터 이벤트(또는 S3 서버 접근 로그)를 켠다. 비용을 확인하고 범위를 음성 접두어로 좁힌다
- [ ] GuardDuty를 켠다
- [ ] trail 버킷의 보존·접근 정책을 정하고 README에 반영한다

## 안 하는 것

- pgaudit·운영자 DB 계정 분리: 범위 밖

## 완료 기준

- [ ] `describe-trails`·`get-event-selectors`·`guardduty list-detectors` 결과가 이슈에 있다

## 관련 문서

- PRD: `projects/PRO-69-데이터-보관-최소화와-계정-워크스페이스-삭제/prd.md`
- 프로젝트 문서: `docs/security.md`
