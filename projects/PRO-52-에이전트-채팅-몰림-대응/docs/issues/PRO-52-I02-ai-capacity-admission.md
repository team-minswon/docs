---
draftId: PRO-52-I02
title: ai 채팅 자리 상한과 프레임 쓰기 경로 경량화
repository: heymoa-ai
dependsOn: [PRO-52-I01]
---

# PRO-52-I02 — ai 채팅 자리 상한과 프레임 쓰기 경로 경량화

## 배경

ai 는 동시 턴 수에 상한이 없고, 토큰마다 Valkey 를 세 번 왕복한다. 한 태스크에 채팅이 몰리면 CPU 가 포화해 같은 태스크의 회의 실시간 분석이 밀린다.

## 하는 것

- [ ] 접수 전 `admit()` 으로 자리(`chat_admission.max_running_turns`)를 확인하고 없으면 429 `CAPACITY` + `Retry-After`
- [ ] 청크를 0.1초 단위로 묶고, 취소 확인·XADD·EXPIRE 를 Lua 한 번으로
- [ ] 종결 프레임 쓰기 실패를 0.5·1·2초로 재시도
- [ ] Valkey 연결을 BlockingConnectionPool(상한 50, 대기 5초)로
- [ ] Langfuse 토큰 콜백을 이벤트 루프 위에서 처리
- [ ] docs 계약 `openapi3-ai.yml` 에 429 반영(구현 뒤, main 직접)

## 안 하는 것

- SQS 대기열, 오토스케일링, 회의·프로젝트 분석 경로 변경

## 완료 기준

- [ ] 검사 넷 통과(ruff·format·mypy·lint-imports·pytest)
- [ ] **`uv run pytest -m "pair and not eval"` 통과**
- [ ] 로컬 부하: 동시 40 CPU ≤ 60%, 실시간 lane 지연 유휴 대비 +1초 안, 202 뒤 실패 0
- [ ] 계약 시험 통과(docs main 에 429 반영 후)

## 관련 문서

- PRD: `projects/PRO-52-에이전트-채팅-몰림-대응/prd.md`
- 프로젝트 문서: `docs/slo.md`, `docs/architecture.md`, `docs/qa.md`
