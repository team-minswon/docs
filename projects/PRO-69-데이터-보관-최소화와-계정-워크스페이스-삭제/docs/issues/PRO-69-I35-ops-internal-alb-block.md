---
draftId: PRO-69-I35
title: /internal 경로 ALB 외부 노출 차단
repository: 운영 설정
milestone: "운영 보안"
owner: 에이전트(사람 승인 뒤 AWS CLI 적용)
dependsOn: []
---

# PRO-69-I35 — /internal 경로 ALB 외부 노출 차단

## 배경

ALB 443 리스너는 경로 조건 없이 모두 전달해 `/internal/**`가 인터넷에 열려 있다. 정적 토큰 하나가 새면 노트 id만으로 전사·분석 본문을 읽을 수 있다. ai는 VPC 안 주소(`http://heymoa-server:8080`)로 부른다.

## 하는 것

- [ ] 차단 전 ALB 접근 로그로 외부에서 `/internal`을 부르는 정상 호출이 없는지 확인한다(pyannote 웹훅 경로가 `/internal` 밖인지 포함)
- [ ] ALB 리스너에 `/internal/*` 고정 응답(403·404) 규칙을 기본 전달보다 앞에 둔다
- [ ] README에 반영한다

## 안 하는 것

- 토큰 회전 절차: 후속

## 완료 기준

- [ ] 외부에서 `/internal/...` 요청이 ALB에서 거절되고, ai→server 내부 호출은 정상이다

## 관련 문서

- PRD: `projects/PRO-69-데이터-보관-최소화와-계정-워크스페이스-삭제/prd.md`
- 프로젝트 문서: `docs/security.md`, `docs/risks.md`
