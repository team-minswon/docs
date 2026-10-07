# ai 채팅 자리 상한과 프레임 쓰기 경로 경량화

> ai 태스크가 동시에 받는 채팅 턴에 상한을 두고 넘치면 429 로 빨리 거절하며, 답 프레임을 Valkey 에 쓰는 경로를 가볍게 해 같은 CPU 로 더 많은 턴을 처리한다.

- 갱신: 2026-10-07
- 이슈: APP-771(Linear 이슈는 250건 한도 정리로 지운다, 2026-10-07). 선행: APP-770(server)
- 프로젝트: [PRO-52 에이전트 채팅 몰림 대응](../../prd.md)
- 영향받는 서비스: heymoa-ai
- 계약 변경: `contracts/specs/openapi3-ai.yml` 의 채팅 접수·승인 재개에 429 `CAPACITY` + `Retry-After`. 구현 전에 docs main 에 반영돼 있었다(docs PR #131, `d5c3905`)
- 근거: [PRD](../../prd.md) · [이슈 초안 PRO-52-I02](../../docs/issues/PRO-52-I02-ai-capacity-admission.md) · [architecture.md](../../docs/architecture.md) · [slo.md](../../docs/slo.md)
- 구현: heymoa-ai PR #200(dev 머지 `409212c3`, 2026-09-30)

설계와 값의 근거는 위 문서가 정본이다. 이 문서에는 구현 결과와 이슈에만 있던 검증 상태를 둔다.

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-10-07, 250건 한도 정리).

- 반영: [이슈 초안](../../docs/issues/PRO-52-I02-ai-capacity-admission.md) 의 하는 것 여섯이 모두 들어갔다. 접수 전 `admit()` 으로 자리를 확인하고 없으면 429 `CAPACITY`, 청크 0.1초 묶음과 취소 확인·XADD·EXPIRE 의 Lua 한 번 쓰기, 종결 프레임 쓰기 실패의 0.5·1·2초 재시도, Valkey 연결 `BlockingConnectionPool`(상한 50, 대기 5초), Langfuse 토큰 콜백의 이벤트 루프 처리, docs 계약의 429 반영이다.
- 이슈 본문의 「토큰마다 Valkey 를 세 번 왕복」은 명령 수다. 409212c3 이전 코드(`ValkeyTurnStream`)는 `append` 가 XADD·EXPIRE 를 파이프라인 하나로 보내고 `is_cancelled` 가 EXISTS 를 한 번 보내, 청크마다 명령 셋·왕복 둘이었다([PRD](../../prd.md) 의 「왕복 2회」가 맞다). 우선순위는 근거가 없어 3 Medium 으로 뒀다.
- 값: 정책 파일에 `chat_admission` 을 더했다(`max_running_turns: 40`·`wait_seconds: 0.3`·`retry_after_seconds: 10`). 자리 40 은 로컬 1 vCPU 측정에서 CPU ≈70% 벽보다 낮게 잡은 값이고 운영 Graviton 에서 다시 본다고 PR 이 적었다. 이후 APP-845(heymoa-ai `7e88aa35`, 2026-10-03)가 12 로 낮췄다. 값의 정본은 정책 파일이다.
- 검증(PR #200 본문의 자기 보고): ruff·format·mypy, `lint-imports` 11 kept, `pytest` 3,418 passed, 통합 8 passed(`test_valkey_client.py`·`test_turn_stream.py`), 짝 검사 `pytest -m "pair and not eval"` 32 passed(server 는 APP-770 브랜치로 만든 `heymoa-app:local`, ai 는 이 브랜치로 만든 `heymoa-ai:local`), 계약 대조(docs 에 429 가 반영된 뒤 통과), 로컬 docker 부하(ai 1 vCPU, 운영 청크 속도)에서 동시 40 일 때 CPU 52%·실시간 lane 지연 1.8초·자리 밖은 429.
- 미확인: Linear 이슈는 2026-10-01 정리에서 완료 기준 넷(검사 넷, 짝 검사, 로컬 부하 — 동시 40 에서 CPU ≤ 60%·실시간 lane 지연 유휴 대비 +1초 안·202 뒤 실패 0, 계약 시험)의 측정 기록을 찾지 못해 모두 「미확인」으로 적고 「측정 기록을 남긴다」를 남은 일로 뒀다. 위 검증은 PR 본문에 적힌 자기 보고다. 부하의 「유휴 대비 +1초 안」과 「202 뒤 실패 0」은 PR 본문과 PRO-52 문서 어디에도 유휴 기준값·실패 수가 없어 판정할 수 없다.
- 부하 도구 위치: `infra/chatload` 는 dev 에 없고 heymoa-ai 의 로컬 실험 브랜치 `실험/채팅-몰림`(원격 없음)의 `3804c3a3`·`aa84f8f0`·`6ea138c6` 에 있다. [qa.md](../../docs/qa.md) 의 부하 행이 가리키는 도구다.
