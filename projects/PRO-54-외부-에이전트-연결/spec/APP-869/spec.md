# 외부 에이전트 연결 안내에서 Codex CLI 를 터미널에 한 번 붙여 넣기로 끝낸다

갱신: 2026-10-07

> 새 연결 화면의 Codex CLI 안내를 환경 변수와 설정 파일 두 단계에서, `~/.codex/config.toml` 에 `http_headers` 로 토큰을 싣는 블록 하나로 줄였다. Claude Code 는 명령을 그대로 두고 연결되는 폴더 범위를 안내 한 줄로 알린다.

- 이슈: APP-869 — 후속 APP-870([spec](../APP-870/spec.md)) · 관련 APP-889([spec](../APP-889/spec.md), OAuth 안내 전환)
- 프로젝트: [PRO-54 외부 에이전트 연결](../../prd.md) — 「연결 방식」
- 영향받는 서비스: heymoa-web
- 계약 변경: 없음
- 근거: Linear 이슈 본문·댓글, web `1693a3a` 의 변경, 2026-10-05 codex-cli 0.160.0 실측
- 구현: heymoa-web `1693a3a` (dev squash → `main` fast-forward)

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-10-07, 250건 한도 정리).

- 증상: 새 연결을 만들면 보이는 안내(`components/settings/agent-connections-settings.tsx` 의 `IssuedToken`)가 두 군데서 헷갈렸다.
  - Codex CLI 가 두 단계였다 — 터미널에 `export HEYMOA_TOKEN=…` 을 넣고, 따로 `~/.codex/config.toml` 에 `bearer_token_env_var = "HEYMOA_TOKEN"` 블록을 넣으라고 안내했다.
  - Claude Code 는 안내한 `claude mcp add` 에 `--scope` 가 없어 기본(local)으로 등록되므로 명령을 실행한 폴더에서만 연결된다. 다른 폴더에서 켜면 HeyMoa 가 없다.
- 고친 방식
  - **Codex: 한 번 붙여 넣는 블록.** 2026-10-05 codex-cli 0.160.0 으로 확인하니 `config.toml` 의 `http_headers` 에 `Authorization: Bearer …` 를 직접 넣으면 그대로 실려 간다(로컬 가짜 서버로 헤더 도착을 확인했다). 환경 변수 단계가 필요 없다. 블록은 `~/.codex/config.toml` 끝에 `[mcp_servers.heymoa]`(`url` · `http_headers` 의 `Authorization`)를 덧붙이며, 빈 줄로 시작해 줄바꿈 없이 끝난 기존 설정에 붙여도 TOML 이 깨지지 않는다(codex 리뷰 P2).
  - **Claude Code 명령에는 `--scope user` 를 붙이지 않는다**(이슈 본문과 다르게 간 곳). 폴더마다 따로 등록해 쓰는 쓰임이 있어(기본 local), 명령을 그대로 따라 하면 모든 폴더에 등록되는 쪽을 기본으로 두지 않기로 했다. 대신 안내 한 줄에 「Claude Code 는 명령을 실행한 폴더에서만 연결된다 · 어느 폴더에서나 쓰려면 `--scope user`」를 적는다. 그래서 이슈 제목에서 Claude Code 부분을 빼고 Codex 두 단계 문제로 좁혔다.
  - 같은 안내 줄에 Codex 는 모든 폴더에서 연결된다는 것과, 이미 `heymoa` 를 등록했으면 지우는 법(Codex 는 블록이 겹치면 설정을 못 읽는다)을 적었다. Codex 쪽 문구는 APP-870 이 바꿨다.
- 안 한 것
  - 토큰을 설정 파일에 두지 않는 환경 변수 방식 안내 — 두 단계라 헷갈린다. Claude Code 도 헤더를 설정에 그대로 저장하므로 같은 수준이다.
  - OAuth 연결 — PRO-54 2단계(APP-889).
  - Codex 폴더별 연결 안내 — 신뢰한 프로젝트의 `.codex/config.toml` 이면 되지만 토큰이 레포 안에 남아 커밋될 수 있다.
- 검증: 임시 HOME 에서 화면 블록을 그대로 실행해, 다른 서버가 있는 설정과 줄바꿈 없이 끝난 설정 모두 `codex mcp list` 에 `heymoa · Bearer token` 으로 잡혔다(codex-cli 0.160.0). Claude Code 기본 등록은 토큰을 홈의 `~/.claude.json` 에만 저장하고 레포에 파일이 생기지 않음을 확인했다. vitest 2,016 · lint · typecheck · build · e2e `agent-connections` 통과, codex 재리뷰 지적 없음. 전체 e2e 는 돌리지 않았다(이 화면을 보는 `agent-connections` 만).
- 운영: dev squash → `main` fast-forward, Vercel Production 배포 성공(`1693a3a`, 2026-10-05).
