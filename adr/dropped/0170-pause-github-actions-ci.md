- 날짜: 2026-08-01 (근거: `heymoa-server/CLAUDE.md` 본문에 "2026-08-01부터 잠정 중단" 명시. 관련 이슈 APP-321은 2026-07-31 생성, 현재 Todo)
- 상태: 재검토 필요
- 영역: infra
- 관련 이슈: APP-308, APP-318, APP-321

## 요약
GitHub Actions 사용량 한도 초과로 과금이 차단되어 CI·CD가 멈춘 상황에서, CI를 잠정 중단하고 `workflow_dispatch`만 남긴다. 근거는 동일 게이트(`./gradlew spotlessCheck build` + codex 리뷰)를 이미 로컬에서 돌리고 있다는 것이다. 과금 차단이 언제 풀리는지 미정이라 상태는 재검토 필요다.

## 맥락
GitHub Actions 사용량 한도를 넘겨 과금이 차단됐다. CI(`.github/workflows/ci.yml`)와
heymoa-ai의 CD(`cd.yml`) 경로가 함께 멈췄다.

## 결정
CI를 잠정 중단하고 `workflow_dispatch`만 남긴다. 근거는 "동일 게이트를 로컬에서 이미 돌리고 있다"는 것
(`./gradlew spotlessCheck build` + codex 리뷰). harness v002의 `pr-flow` skill도 "CI 중단으로
게이트는 로컬뿐"을 현재 상태로 명시한다.

## 대안
기록 없음.

## 감수한 것
- 게이트가 로컬뿐이라 사람이 안 돌리면 안 걸린다. harness v002의 `pr-flow` skill도 이것을 현재 상태로 명시한다.
- 계약 생성·검증과 커버리지 하한이 전부 CI 밖에 남았다. 그 공백을 메우려던 APP-308이 오히려 Canceled됐다.
- heymoa-ai의 자동 CD 경로가 같이 죽어 배포가 수동이 됐다.

## 이후
- APP-308 「CI 게이트 보강 — 계약 생성·검증과 커버리지 하한이 전부 CI 밖이다」는 Canceled.
- APP-321 「Actions 과금 차단으로 멈춘 CI·CD 경로 복구」는 Todo로 열려 있고,
  cloud-architecture.md §8이 "과금 차단이 언제 풀리는지 미정"으로 기록한다.
- heymoa-ai의 자동 CD(APP-192에서 만든 `dev` push → OIDC → SSM 경로)도 같이 멈춘 상태다.
