---
draftId: PRO-57-I25
title: 공용 계층 이동 2 — note · proposal · diarization · transcription(realtime 소속 제외)
repository: heymoa-server
dependsOn: [PRO-57-I24, PRO-57-I12, PRO-57-I13, PRO-57-I09, PRO-57-I16, PRO-57-I29]
---

# PRO-57-I25 — 공용 계층 이동 2 — note · proposal · diarization · transcription(realtime 소속 제외)

## 배경

회의·전사·화자 분리·제안 도메인은 서로 얽혀 있어 앞 단계의 후방 의존 해소가 끝나야 옮길 수 있다. realtime 이 import 하는 공용 파일(커널)은 I60 이 먼저 옮겼으므로 여기서는 나머지를 옮긴다. transcription 의 application 에는 WebSocket 스트림 런타임이 섞여 있어, I29 가 realtime 소속으로 판정한 파일은 여기서 옮기지 않고 조립 모듈에 둔다(공용 계층에 갔다가 I31 에서 다시 옮기는 이중 이동을 피한다).

## 하는 것

- [ ] 아래 도메인에서 I60 이 옮기지 않은 파일을 같은 방식으로 공용 계층으로 옮긴다. transcription 은 I29 의 realtime 소속 목록에 없는 파일 중 I60 이 옮기지 않은 것만 옮긴다
- [ ] 회의 생애주기 경계(노트와 세션의 한 유스케이스 트랜잭션 경계)는 같은 위치에 둔다
- [ ] 이 초안이 바꾸는 규칙 문서를 같은 PR 에서 고친다

## 안 하는 것

- 영속 구현 이동
- realtime 소속 파일 이동(I30, I31)

## 완료 기준

- [ ] I06 의 동작 테스트가 이동 전후 같은 결과를 낸다
- [ ] `./gradlew :core:build` 가 조립 모듈 클래스 없이 단독으로 통과한다
- [ ] 옮긴 파일의 내용이 바뀌지 않는다(`git diff -M --stat` 에서 이름 변경만 보이고, 내용이 바뀐 줄은 가시성·빌드 설정·규칙 문서뿐이며 이유가 적혀 있다)
- [ ] 기준선 대조(`docs/qa.md`)를 통과한다

## 관련 문서

- PRD: `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/prd.md`
- 프로젝트 문서: `docs/architecture.md`, `docs/qa.md`, `docs/risks.md`

## 위험과 열린 질문

대상 도메인의 `domain`·`application` 파일 수(`find src/main/kotlin/com/heymoa/{note,proposal,transcription,diarization}/{domain,application} -name '*.kt' | wc -l`, transcription 은 I29 의 realtime 소속 파일과 I60 이 옮긴 파일을 뺀 값)가 `docs/architecture.md` 가 정한 한 회차 100~250파일 목표를 넘으면 도메인 묶음으로 나눠 여러 PR 로 올린다. 나누는 순서는 아래 도메인이 위 도메인을 import 하지 않게 한다. 병행 브랜치가 같은 도메인의 파일을 바꾸고 있으면 착수 조건(병행 브랜치와의 충돌 범위 확인)을 닫은 뒤 병합한다. 프로젝트 브랜치를 `origin/dev` 에 다시 맞추고, 병행 브랜치와 겹치는 파일을 다시 세고, 먼저 병합될 순서를 확인하고, 충돌을 푼 뒤 전체 `./gradlew spotlessCheck build` 를 통과시킨다.
