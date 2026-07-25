# Hermes 전체 docs 인출 계약

갱신: 2026-07-26

## 목적

Hermes는 `docs/main`의 허용된 **전체 Git 추적 지식 문서**를 공식 brain corpus로 사용한다. `pm/**`, `contracts/**`, `superpowers/**`를 모두 포함하지만 이 경로들로 한정하지 않으며, 미래에 추가될 decision·review·incident·runbook 같은 문서도 자동으로 포함한다. 폴더 allowlist를 사용하지 않는다.

`INDEX.md`와 사람이 읽는 원문이 단일 원본이다. 별도 brain database, embedding, vector DB와 index daemon을 만들지 않는다.

## 단순 인출

질문을 처리하기 전에 `git fetch --prune origin main`으로 remote ref만 갱신한다. local main이 diverged하거나 작업 중이어도 checkout·pull·reset하지 않는다. fetch가 실패하면 기존 ref를 최신 공식 상태로 표현하지 않는다.

- `OFFICIAL`: fetch에 성공한 `origin/main` SHA
- `OFFICIAL_NOT_FRESH`: fetch 실패. 현재 상태라고 단정하지 않는다.
- `PROVISIONAL`: 허용된 열린 docs PR의 head SHA

공식 문서와 provisional 문서는 별도 절로 답한다. `git show origin/main:INDEX.md`에서 시작해 하위 INDEX와 선택 원문을 읽고, 부족할 때만 `git grep origin/main`으로 전체 tree를 검색한다. 삭제·이동·추가는 fetch된 tree와 같은 commit의 INDEX에서 자연스럽게 반영된다.

문서·cron·하네스를 수정할 때는 main checkout에 쓰지 않는다. 최신 `origin/main`에서 task별 worktree branch를 만들고 docs PR로 반영한다.

## 소스 역할

프로젝트·코드베이스 질문은 docs에서 시작한다. 실제 구현 여부는 implementation repository에서 교차 검증하고, Knowledge Graph는 구조와 영향 범위 탐색에 사용한다. Notion은 회의 원문, Linear는 담당자·상태·기한, Slack은 요청·승인·결과 대화의 정본이다.
