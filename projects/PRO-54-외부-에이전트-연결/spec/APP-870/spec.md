# Codex 연결 블록을 두 번 붙여 넣어도 설정이 깨지지 않게 한다

갱신: 2026-10-07

> 새 연결 화면의 Codex 블록이 덧붙이기 전에 기존 `heymoa` 등록을 지운다. 블록을 몇 번 붙여 넣어도, 예전 방식으로 이미 등록했어도, 이미 깨진 설정에 붙여 넣어도 Codex 가 열리고 `heymoa` 가 하나만 등록된다.

- 이슈: APP-870 — 선행 APP-869([spec](../APP-869/spec.md), Codex 한 번 붙여 넣기)
- 프로젝트: [PRO-54 외부 에이전트 연결](../../prd.md) — 「연결 방식」
- 영향받는 서비스: heymoa-web
- 계약 변경: 없음
- 근거: Linear 이슈 본문·댓글, web `69129c7` 의 변경
- 구현: heymoa-web `69129c7` (dev · `main`, Vercel Production success)

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-10-07, 250건 한도 정리).

- 증상과 원인: APP-869 의 Codex 블록은 `~/.codex/config.toml` 끝에 `[mcp_servers.heymoa]` 를 덧붙이기만 했다. 2026-10-05 같은 블록을 두 번 실행하자 같은 표가 두 번 생겨 Codex 가 「configuration could not be loaded — duplicate key」로 아예 시작하지 않았다. 「이미 등록했으면 먼저 지우세요」 안내 한 줄로는 막지 못했고, `codex mcp remove` 로 먼저 지우는 방법은 설정이 이미 깨진 사람에게는 통하지 않는다(설정을 읽지 못한다).
- 고친 방식(`components/settings/agent-connections-settings.tsx` 의 Codex 블록)
  - `CODEX_HOME`(없으면 `~/.codex`)의 `config.toml` 에서 **평소에는 `codex mcp remove heymoa`** 로 기존 등록을 지우고 한 번만 붙인다. Codex 가 TOML 을 직접 읽고 고치므로 따옴표 키·여러 줄 문자열이 있어도 안전하고 파일 권한이 유지된다. 등록이 없어도 종료 코드가 0 이라 줄 단위 경로로 넘어가지 않는다.
  - 설정이 이미 중복으로 깨져 Codex 가 못 읽을 때만 원본을 `config.toml.bak-heymoa` 로 권한째 백업한 뒤 `heymoa` 표(와 하위 표)만 줄 단위로 걷어 내고 다시 붙인다. 파일이 없으면 0600 으로 만든다(토큰이 담기는 파일).
  - 화면 안내는 「Codex 블록은 기존 heymoa 등록을 바꿔 넣으므로 다시 붙여 넣어도 됩니다. Claude Code 는 이미 등록했다면 먼저 `claude mcp remove heymoa` 로 지우세요」로 바꿨다. Codex 쪽 「먼저 지우세요」 안내는 뺐다.
- 설계가 바뀐 경과: 착수 때의 계획은 `awk` 한 줄로 기존 `[mcp_servers.heymoa]`(와 하위 표)를 줄 단위로 걷어 내는 것이었다 — 설정을 해석하지 않아 이미 깨진 파일도 고치고, `codex mcp remove` 는 깨진 설정을 읽지 못해 쓰지 않는다고 했다. 구현은 처음에 임시 파일 + `mv` 로 바꿔치기했으나 권한·심볼릭 링크를 잃어 제자리 쓰기로 바꿨고, 다시 TOML 을 아는 `codex mcp remove` 를 우선하는 지금 모양으로 바꿨다.
- 안 한 것: Claude Code 명령 — `claude mcp add` 는 이미 있으면 「이미 있음」 오류로 멈출 뿐 설정을 깨지 않아 명령은 그대로 두고 안내만 더했다.
- 남은 한계: 이미 깨진 설정을 줄 단위로 걷어 낼 때는 TOML 문맥을 모른다. `heymoa` 표 안에 여러 줄 문자열이 있으면 틀릴 수 있어 그 경우에만 백업을 남긴다.
- 검증: 화면에 렌더된 블록을 임시 HOME 에서 실행했다 — 평범한 설정 · 반복 실행 · 이미 깨진 중복 설정 · 파일 없음 · 별도 `CODEX_HOME` 3회 모두 `heymoa` 가 하나만 남고, 다른 서버 설정이 보존되고, 권한이 600 이었다. `test:run` 2,016 · lint · typecheck · build · e2e(`agent-connections` 3건) 통과, codex 리뷰 지적 없음. 착수 때 `awk` 안으로 먼저 확인한 네 경우는 두 번 쳐서 깨진 설정 · 예전 환경 변수 방식(하위 표 포함) · 세 번 연달아 · 파일 없음이다.
- 운영: dev·`main` 반영, Vercel Production success(`69129c7`, 2026-10-05).
