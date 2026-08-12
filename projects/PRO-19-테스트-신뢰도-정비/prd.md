# PRO-19 테스트 신뢰도 정비

> **무엇을 바꾸는가**: 테스트가 목이 돌려준 값을 되읽고 린터 일을 대신한다 → 실제 요청과 흐름을 검증한다

- 닿는 곳: ai · server · web
- 계약 변경: 없음. `openapi3.yml`·`openapi3-ai.yml`을 건드리지 않고, 계약과 대조하는 테스트(`tests/unit/presentation/test_contract.py`)는 그대로 남긴다.
- 관련 ADR: orval-generated-api-only · note-profile-external-tools · pause-github-actions-ci

## 왜 지금

테스트가 검증하는 대상이 코드가 아니라 목이다. ai `tests/unit` 전수 조사에서 목이 돌려주도록 짜준 값을
되읽는 테스트가 31건 나왔다. pydantic·FastAPI·stdlib 동작을 확인하는 테스트는 15건이다.
린터가 할 일도 테스트가 한다. `tests/unit/rules` 세 파일이 모듈 158·셸 85·직군 17을 파라미터로 곱해
수집 921건을 만든다. 루프 안 `pytest.skip`은 종료 코드 0으로 나머지를 통째로 건너뛴다.
스트리밍 테스트는 뭉침을 원리상 감지할 수 없는 도구(`httpx.ASGITransport`) 위에서 돌아 모든 프레임이
같은 시각(0.2527s)에 찍혀도 초록이다. server는 라인 90.9%인데 분기는 75.7%(미커버 323)다.
오픈 리다이렉트 방지·OAuth 성공 핸들러 같은 보안 경계에는 테스트가 아예 없다.

## 시나리오

토큰을 마지막에 몰아 내보내거나 keepalive를 끄면 테스트가 빨개진다. `normalizeReturnTo`의 오픈
리다이렉트 방지를 느슨하게 하면 서버 테스트가 잡는다. 규칙 검사가 실패하면 첫 위반에서 멈추지 않고
개수와 목록이 한 번에 나온다. MSW 목이 nullable 계약의 양쪽 값을 다 주므로 한쪽 값만 가정한 화면이 걸린다.

## 흐름

세 서비스가 각자 자기 게이트를 갖고 그 게이트가 로컬에서 돈다. server는 kover로 미커버 분기를 재고
`./gradlew spotlessCheck build`가 게이트다. ai는 `uv run pytest -m "not eval"`과 ruff·mypy·lint-imports
넷이다. 계약은 `../docs`의 `openapi3-ai.yml`과 대조한다. web은 `pnpm test:run && lint && build`이고
MSW 목이 계약의 양쪽 값을 시드한다. CI는 과금 차단으로 멈춰 있어 셋 다 사람이 돌리는 로컬 게이트뿐이다.

## 하는 것

- server: kover를 상시 도입해 미커버 분기를 잰다. 보안 경계(`HttpCookieOAuth2AuthorizationRequestRepository`·`OAuth2AuthenticationSuccessHandler`)와 초대 4종, 세션 수명주기, 동시성 분기를 Tier로 나눠 채운다 (APP-166·312).
- ai: SSE 스트리밍을 진짜 소켓(임시 포트의 uvicorn) 위에서 잰다. 벽시계 절대값이 아니라 순서와 간격 하한으로만 판정해 느린 기계에서 흔들리지 않게 한다 (APP-203).
- ai: `tests/unit/rules`의 `parametrize`를 걷어 함수 안에서 순회하고 위반을 개수와 함께 한 번에 터뜨린다. 목 되읽기 31건과 프레임워크 확인 15건을 지운다. 대신 잡는 자리를 파일과 줄로 남긴다 (APP-368~370).
- ai: 하네스 드라이버(`scripts/harness_loop/`)의 정렬·페이징·선점·실패 처리 24케이스를 `tests/unit/harness_loop/`에 둔다 (APP-327).
- web: MSW 목이 nullable 계약의 반대 값도 주게 시드하고 회귀 게이트를 붙인다. 아무 데서도 안 쓰이는 orval faker 생성물 1,600줄은 끈다 (APP-204·244). vitest teardown 레이스도 잡는다 (APP-238).

## 안 하는 것

- 커버리지 하한을 게이트로 걸지 않는다. raw-% 강제는 DTO·엔티티를 의도적으로 안 덮는 정책을 임계값이 처벌하게 만든다. `koverVerify` 하드 게이트도 두지 않는다.
- 함수 길이 검사를 ruff `PLR0915`로 옮기지 않는다. 재는 단위가 줄이 아니라 statement라 걸리는 함수 집합이 달라진다. 면제 사유를 `# noqa`로 흩지 않는다.
- 「테스트 줄 수가 소스 줄 수를 넘지 않는다」를 기준으로 삼지 않는다. 소스가 줄면 기준선도 내려가는 움직이는 과녁이다. 지우기 쉬운 것부터 지우면 회귀를 잡던 것이 먼저 지워진다. 대신 수집 건수를 기준으로 쓴다.
- `tests/evaluation/`은 건드리지 않는다(APP-352 소관). 회귀 감시를 eval로 옮기지 않는다.
- CI에 계약 생성·검증과 커버리지 하한을 넣으려던 APP-308은 과금 차단으로 Canceled다. APP-358~361은 APP-357로 합쳐 Canceled이고 APP-310은 중복이다.

## 다 됐다고 판단하는 기준

- 코드를 일부러 망가뜨리면 테스트가 실패한다 — 토큰을 마지막에 몰아 내보내면 뭉침·TTFT 2건, keepalive 발행을 지우면 1건.
- ai 레포 전체 수집이 1,000건 아래이고 `tests/unit/rules`가 100건 아래이며, 한 파일이 60건을 넘게 수집하지 않는다.
- 접으면서 함수 전체가 skip으로 끝나는 자리가 없고, 면제 목록이 낡으면 걸리는 단언이 파일마다 있다.
- server의 보안 경계 클래스에 결정 경로 테스트가 생겨 `koverHtmlReport`의 해당 분기가 준다. `./gradlew test`는 스모크 제외 전량 통과한다.
- 지운 테스트가 덮던 회귀를 소스에 재현하면 남긴 형제 테스트가 빨개진다.

## 이슈

- APP-166
- APP-203
- APP-204
- APP-238
- APP-244
- APP-293
- APP-312
- APP-313
- APP-327
- APP-357
- APP-368
- APP-369
- APP-370
