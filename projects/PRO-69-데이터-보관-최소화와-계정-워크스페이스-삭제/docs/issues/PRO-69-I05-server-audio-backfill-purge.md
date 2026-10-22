---
draftId: PRO-69-I05
title: 기존 회의 음성 일괄 삭제 — 1회 작업과 절차
repository: heymoa-server
milestone: "2 · 음성 남기지 않기"
dependsOn: [PRO-69-I03, PRO-69-I04]
---

# PRO-69-I05 — 기존 회의 음성 일괄 삭제 — 1회 작업과 절차

## 배경

직후 삭제(I03)는 새 회의에만 적용된다. 그 전에 쌓인 녹음 조각·합본이 남아 있다. 이 이슈가 끝나면 화자 분리가 끝난 회의의 기존 음성이 한 번에 지워지고, 같은 절차를 다시 돌릴 수 있다.

## 하는 것

- [ ] 대상을 접두어 화이트리스트(`notes/*/sessions/`, `notes/*/merged/`)로 제한한다. `share-mails/`·`notes/warmup/`은 대상이 아니다
- [ ] 진행 중이거나 화자 분리가 끝나지 않은 노트는 제외한다(DB 기준)
- [ ] dry-run으로 개수·용량을 출력하고 사람이 확인한 뒤에만 실행한다
- [ ] 실행 절차·명령·결과 기록 위치를 `deploy/app/README.md`에 둔다

## 안 하는 것

- 새 회의의 삭제: I03
- 수명주기 규칙: I04

## 완료 기준

- [ ] dry-run 개수와 실행 개수가 같다
- [ ] 실행 뒤 화자 분리가 끝난 노트의 `notes/{id}/` 녹음 객체가 0개이고 `share-mails/` 객체 수는 그대로다
- [ ] `./gradlew spotlessCheck build`가 통과한다(코드가 있으면)

## 관련 문서

- PRD: `projects/PRO-69-데이터-보관-최소화와-계정-워크스페이스-삭제/prd.md`
- 프로젝트 문서: `docs/rollout.md`, `docs/data-flow.md`

## 위험과 열린 질문

지운 음성은 되돌릴 수 없다. dry-run 결과를 사람이 확인한다.
