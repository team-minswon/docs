---
draftId: PRO-69-I15
title: 후속 운영 보안 — CloudTrail · GuardDuty · RDS 비밀 회전·삭제 보호 · /internal ALB 차단
repository: 운영 설정
milestone: "후속"
owner: 에이전트(사람 승인 뒤 AWS CLI 적용)
dependsOn: []
---

# PRO-69-I15 — 후속 운영 보안 — CloudTrail · GuardDuty · RDS 비밀 회전·삭제 보호 · /internal ALB 차단

## 배경

삭제·보관과 직접 걸리지는 않지만 같은 조사에서 나온 운영 보안 공백이다. CloudTrail trail이 없어 운영자의 비밀 조회·SSM 명령이 기본 90일 이벤트 기록에만 남고 GuardDuty는 꺼져 있다. RDS 마스터 비밀 회전이 꺼져 있고(README는 「7일마다」라고 적음) 삭제 보호도 꺼져 있다. ALB 443 리스너는 경로 조건 없이 모두 전달해 `/internal/**`가 인터넷에 열려 있고, 정적 토큰 하나가 새면 노트 id만으로 전사·분석 본문을 읽을 수 있다. 다른 단계와 독립이라 한 이슈로 묶어 여유가 될 때 처리한다.

## 하는 것

- [ ] 다중 리전 CloudTrail trail(로그 파일 검증 켬)을 전용 S3 버킷에 둔다. `heymoa-audio` `notes/`에 S3 데이터 이벤트(또는 서버 접근 로그)를 비용 확인 뒤 켠다. GuardDuty를 켠다
- [ ] RDS: 회전을 켜기 전에 server·ai가 회전 뒤 새 비밀로 다시 접속하는지 확인하고, 되면 회전을 켠다(아니면 앱 쪽 대책을 따로 남긴다). `DeletionProtection`을 켠다
- [ ] ALB: 차단 전 접근 로그로 외부에서 `/internal`을 부르는 정상 호출이 없는지 확인하고(pyannote 웹훅 경로 포함), `/internal/*` 고정 응답(403·404) 규칙을 기본 전달보다 앞에 둔다
- [ ] heymoa-server `deploy/app/README.md`를 실제 값으로 고친다

## 안 하는 것

- pgaudit·운영자 DB 계정 분리·RLS: 범위 밖
- 음성 버킷 정책·수명주기: I04

## 완료 기준

- [ ] `describe-trails`·`get-event-selectors`·`guardduty list-detectors` 결과가 이슈에 있다
- [ ] `describe-secret`의 회전 설정과 `describe-db-instances`의 삭제 보호가 켜짐이고, 회전 한 번 뒤 server·ai가 정상 접속한다
- [ ] 외부에서 `/internal/...` 요청이 ALB에서 거절되고 ai→server 내부 호출은 정상이다

## 관련 문서

- PRD: `projects/PRO-69-데이터-보관-최소화와-계정-워크스페이스-삭제/prd.md`
- 프로젝트 문서: `docs/security.md`, `docs/baseline.md`, `docs/risks.md`
