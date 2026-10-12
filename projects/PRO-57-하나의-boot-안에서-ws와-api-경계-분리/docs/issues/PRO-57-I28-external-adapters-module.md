---
draftId: PRO-57-I28
title: 외부 어댑터의 모듈 이전
repository: heymoa-server
dependsOn: [PRO-57-I26, PRO-57-I19, PRO-57-I18, PRO-57-I51, PRO-57-I29]
---

# PRO-57-I28 — 외부 어댑터의 모듈 이전

## 배경

S3, SQS, SES, ai, ECS, pyannote, ffmpeg 같은 외부 연동 어댑터가 도메인 패키지 안에 섞여 있다. api 와 realtime 이 모두 쓰는 것과 한쪽만 쓰는 것을 나눠야 하고, 두 모듈은 공용 계층만 의존하므로 둘이 직접 import 하는 공용 구성은 외부 어댑터 모듈이 아니라 공용 계층에 있어야 한다.

## 하는 것

- [ ] I29 의 판정과 import 그래프에 따라 두 모듈 이상이 쓰는 어댑터(예: S3 오디오 저장소)는 외부 어댑터 모듈로, 한 모듈만 쓰는 것은 그 모듈로 옮긴다. 외부 어댑터가 아니어도 I19 의 분류표에서 api 소속으로 표시된 `infra` 파일(예: presentation 만 쓰는 `auth/infra/DesktopLoginAdmission`, 보안 체인이 쓰는 `agentdelegation/infra/oauth` 의 인가 저장소·토큰 생성기)은 같은 기준으로 api 모듈로 옮긴다. I32·I33·I52·I53 이 컨트롤러와 보안 체인을 api 로 옮길 때 이 파일이 조립 모듈에 남아 있으면 api 가 조립 모듈을 import 하게 된다. realtime 소속은 I30·I31 이 옮긴다
- [ ] api·realtime 이 직접 import 하는 공용 구성(아웃바운드 HTTP 로깅 등)은 공용 계층에 둔다
- [ ] realtime 만 쓰는 Soniox 클라이언트와 ECS 메타데이터 클라이언트는 옮기지 않는다(I31 이 realtime 으로 옮긴다). 드레인 신호의 소비자는 api 와 realtime 에 있지만 ECS 조회를 쓰는 곳은 realtime(전사 스트림 계층·드레인 스케줄러)뿐이다(I16)
- [ ] 이 초안이 바꾸는 규칙 문서를 같은 PR 에서 고친다

## 안 하는 것

- 어댑터 동작 변경
- realtime 전용 어댑터(Soniox·ECS 메타데이터 클라이언트) 이동
- api·realtime 이 외부 어댑터 모듈을 의존하게 하는 일

## 완료 기준

- [ ] 외부 어댑터를 검증하는 기존 통합 테스트(에뮬레이터, 목 서버)가 컴파일되고 통과한다. `internal` 생성자를 쓰는 `S3AudioObjectStoreIT` 는 I22 방침대로 처리한다
- [ ] `./gradlew :api:dependencies`·`:realtime:dependencies` 에 외부 어댑터·영속 모듈이 나타나지 않는다
- [ ] `./gradlew :core:build` 가 외부 어댑터 모듈 없이 통과한다
- [ ] 옮긴 파일의 내용이 바뀌지 않는다(`git diff -M --stat` 에서 이름 변경만 보이고, 내용이 바뀐 줄은 가시성·빌드 설정·규칙 문서뿐이며 이유가 적혀 있다)
- [ ] I19 의 분류표에서 api 소속으로 표시된 `infra` 파일이 조립 모듈에 남아 있지 않다(표와 `rg` 대조 기록이 이슈 계획 폴더에 있다)
- [ ] 기준선 대조(`docs/qa.md`)를 통과한다

## 관련 문서

- PRD: `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/prd.md`
- 프로젝트 문서: `docs/architecture.md`, `docs/qa.md`
