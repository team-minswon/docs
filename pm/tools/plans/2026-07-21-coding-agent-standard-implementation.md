# Coding Agent Standard and Pilot Implementation Plan

> **For agentic workers:** 각 태스크를 순서대로 구현한다. 이 저장소는 `superpowers:*` 스킬을 사용하지 않는다 — [스킬 거버넌스](../designs/2026-07-26-codex-project-skill-governance-design.md).

**Goal:** 별도 runner를 만들지 않고 Slack의 Hermes가 저장소 규칙을 읽고 Codex를 호출하는 최소 개발 흐름을 검증한다.

**Architecture:** Slack 요청 → Hermes → Codex MCP → 격리된 worktree → 검증 결과를 Slack thread와 Linear issue에 기록한다. 저장소별 `AGENTS.md`가 구현 규칙의 원본이다.

## 제외 범위

- 자체 Coding Agent runner와 결과 수집 서비스
- Linear–Hermes Adapter 의존성
- Claude 동시 지원
- 자동 PR 생성·merge·review

## Task 1: 저장소 규칙 연결

- [ ] 기존 `heymoa-server/AGENTS.md`와 `heymoa-web/AGENTS.md`는 유지한다.
- [ ] `heymoa-agent/AGENTS.md`가 없다면 기존 `CLAUDE.md`를 읽도록 짧은 진입점만 추가한다.
- [ ] 각 저장소에 실제 검증 명령이 하나 이상 있는지 확인한다.

```text
heymoa-server: ./gradlew test
heymoa-web: pnpm test:run && pnpm lint && pnpm build
heymoa-agent: uv run python -m compileall main.py
```

## Task 2: Codex MCP 연결

- [ ] 홈서버 PATH에서 Codex CLI가 실행되는지 확인한다.

```bash
codex --version
```

- [ ] Hermes 기본 preset을 사용한다.

```bash
hermes mcp add codex --preset codex
hermes mcp test codex
```

별도 MCP server나 runner 코드는 작성하지 않는다.

## Task 3: 작업 규칙

- [ ] Slack 요청에는 Linear issue, 저장소, 기준 branch, 목표, 수용 조건, 검증 명령을 포함한다.
- [ ] Agent는 `main`과 `dev`에서 직접 작업하지 않는다.
- [ ] branch는 `codex/APP-{number}-{slug}` 형식을 사용한다.
- [ ] 이슈 하나마다 별도 Git worktree를 사용한다.
- [ ] commit·push·PR은 결과 검증 후 별도 승인을 받는다.

## Task 4: APP-95 파일럿

- [ ] Slack 운영 채널에서 `heymoa-agent`의 작은 문서 변경 하나를 요청한다.
- [ ] Hermes가 변경 proposal과 검증 명령을 먼저 제시하는지 확인한다.
- [ ] 승인 후 Codex MCP로 worktree 작업을 실행한다.
- [ ] 변경 파일과 검증 결과가 Slack thread에 표시되는지 확인한다.
- [ ] Linear APP-95에는 결과 요약과 branch만 기록한다.

Expected: 별도 서비스 없이 Slack → Hermes → Codex 흐름이 한 번 성공한다.

## Task 5: 확장 기준

- [ ] Codex 파일럿이 3회 연속 성공한 뒤에만 다른 저장소로 확대한다.
- [ ] Claude는 Codex 흐름이 부족하다는 실제 사례가 생길 때 추가한다.
- [ ] GitHub PR review는 별도 이슈로 다루고 merge 권한을 주지 않는다.
