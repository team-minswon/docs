# Hermes Knowledge Graph Harness Implementation Plan

갱신: 2026-07-26

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Hermes가 `docs` 저장소에서 Codex를 one-shot 실행하여 `heymoa-server`, `heymoa-web`, `heymoa-ai`의 `dev` 지식 그래프를 생성하고, 결과를 `docs` 단일 원본으로 갱신할 수 있는 하네스를 구축한다.

**Architecture:** cron은 Hermes `heymoa` Profile에 한 번 요청하고 Hermes는 저장소의 deterministic launcher를 실행한다. Launcher는 고정 prompt와 JSON Schema를 사용해 Codex를 `docs` 작업 루트에서 실행하며 세 코드 저장소는 분석 입력으로만 허용한다. Codex는 Understand Anything 분석, 중앙 산출물 검증, docs 전용 branch·PR·auto-merge와 Slack 결과 보고를 수행한다.

**Tech Stack:** Python 3 standard library, Codex CLI 0.145+, Hermes Agent 0.19+, Git/GitHub CLI, Understand Anything skill

## Global Constraints

- Knowledge Graph의 Git 단일 원본은 `/home/soma/Project/docs`다.
- 분석 대상은 `/home/soma/Project/heymoa-server`, `/home/soma/Project/heymoa-web`, `/home/soma/Project/heymoa-ai`의 `dev` branch뿐이다.
- 코드 저장소에는 분석 산출물, commit, push 또는 PR을 만들지 않는다.
- docs 갱신은 `automation/knowledge-graph-<runId>` branch에서 수행하고 `main` 대상 PR을 검증 후 squash auto-merge한다.
- 월요일부터 토요일까지 증분 분석하고 일요일에는 전체 분석한다. 모든 텍스트 산출물은 한국어다.
- 위험한 sandbox 우회, Hermes `--yolo`, Codex `--dangerously-bypass-approvals-and-sandbox`를 사용하지 않는다.
- Token, credential, Slack raw payload와 원시 agent transcript를 저장소에 기록하지 않는다.
- 실제 cron 설치, Slack 전송, push, PR과 merge는 dry-run 검증과 운영자 승인 후에만 활성화한다.

---

### Task 1: Deterministic Hermes-to-Codex launcher

**Files:**
- Create: `automation/knowledge-graph/run.py`
- Create: `automation/knowledge-graph/config.json`
- Create: `automation/knowledge-graph/tests/test_run.py`

**Interfaces:**
- Consumes: Hermes가 docs root에서 실행한 `python3 automation/knowledge-graph/run.py`
- Produces: 검증된 `codex exec` argv, `runId`, 실행 모드(`incremental` 또는 `full`), 결과·이벤트 로그 경로

- [ ] **Step 1:** subprocess를 실행하지 않는 `--dry-run`이 정확한 Codex argv와 실행 모드를 출력하는 실패 테스트를 작성하고 실패를 확인한다.
- [ ] **Step 2:** config의 세 repo path·branch가 정확하지 않거나 docs root 밖 출력 경로를 지정하면 실패하는 테스트를 작성하고 실패를 확인한다.
- [ ] **Step 3:** `fcntl.flock` 기반 중복 실행 차단과 비밀정보를 포함하지 않는 날짜별 로그 경로 테스트를 작성하고 실패를 확인한다.
- [ ] **Step 4:** Python standard library만 사용해 최소 launcher를 구현하고 전체 단위 테스트를 통과시킨다.
- [ ] **Step 5:** `python3 automation/knowledge-graph/run.py --dry-run`으로 실제 홈서버 경로와 Codex 옵션을 검증한다.
- [ ] **Step 6:** 변경을 커밋한다.

### Task 2: Codex analysis and publication contract

**Files:**
- Create: `automation/knowledge-graph/prompt.md`
- Create: `automation/knowledge-graph/result.schema.json`
- Create: `automation/knowledge-graph/tests/test_contract.py`
- Create: `knowledge-graphs/README.md`
- Create: `knowledge-graphs/manifest.json`

**Interfaces:**
- Consumes: Task 1 launcher가 prompt에 주입하는 `runId`, mode, repo config
- Produces: 세 `dev` graph와 baseline, 중앙 manifest, JSON Schema에 맞는 실행 결과

- [ ] **Step 1:** prompt가 세 repo의 `dev`만 분석하고 docs에만 쓰며 unsafe 옵션을 금지하는 계약 테스트를 작성하고 실패를 확인한다.
- [ ] **Step 2:** result schema가 성공·변경 없음·실패를 구분하고 repo별 source SHA·검증·산출물 경로를 요구하는 테스트를 작성하고 실패를 확인한다.
- [ ] **Step 3:** 중앙 manifest가 세 repo만 포함하고 공통 `runId`가 모두 성공했을 때만 승격된다는 테스트를 작성하고 실패를 확인한다.
- [ ] **Step 4:** 고정 prompt, result schema, 초기 manifest와 저장 구조 문서를 구현하고 테스트를 통과시킨다.
- [ ] **Step 5:** JSON parser와 `rg`로 schema·금지 옵션·branch 계약을 검증한다.
- [ ] **Step 6:** 변경을 커밋한다.

### Task 3: Hermes cron, PR, Slack operations

**Files:**
- Create: `automation/knowledge-graph/README.md`
- Modify: `pm/tools/hermes/README.md`
- Modify: `pm/tools/hermes/operating-model.md`
- Modify: `pm/tools/hermes/INDEX.md`
- Modify: `pm/tools/plans/INDEX.md`

**Interfaces:**
- Consumes: cron → Hermes `heymoa` Profile one-shot → Task 1 launcher
- Produces: 운영자용 bootstrap, 수동 dry-run, 3회 파일럿, cron 활성화, 실패 복구 절차

- [ ] **Step 1:** 문서 검증 테스트에 cron이 `03:00 Asia/Seoul`, Hermes가 docs cwd에서 launcher를 실행하고 실제 channel ID는 secret으로 주입한다는 요구를 추가하고 실패를 확인한다.
- [ ] **Step 2:** push·PR·auto-merge와 Slack `#공지`는 dry-run 및 수동 3회 성공 전 비활성이라는 운영 게이트를 문서화한다.
- [ ] **Step 3:** cron 예시, 환경변수, 최소 GitHub·Slack 권한, 수동 실행과 rollback 없는 실패 복구 절차를 문서화한다.
- [ ] **Step 4:** 전체 테스트와 launcher dry-run을 실행한다.
- [ ] **Step 5:** secret placeholder, unsafe flag와 코드 저장소 쓰기 명령이 없는지 정적 검색한다.
- [ ] **Step 6:** 변경을 커밋한다.
