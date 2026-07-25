# Hermes Knowledge Graph Harness Implementation Plan

갱신: 2026-07-26

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Hermes가 `docs` 저장소에서 Codex를 one-shot 실행하여 `heymoa-server`, `heymoa-web`, `heymoa-ai`의 `dev` 지식 그래프를 생성하고, 결과를 `docs` 단일 원본으로 갱신할 수 있는 하네스를 구축한다.

**Architecture:** Hermes native `--no-agent --script` cron은 저장소의 deterministic launcher를 실행한다. Launcher는 clean docs runtime worktree와 disposable source checkout, 고정 prompt와 JSON Schema를 사용해 Codex를 one-shot 실행한다. Codex는 Understand Anything 분석과 staging 산출물 생성을 담당하고 launcher/publisher가 검증·Git 게시를 결정적으로 수행한다. Hermes는 Slack Gateway 질의응답, 승인, 실행 상태와 main 반영 후 알림을 책임진다. Hermes brain은 특정 폴더가 아니라 `docs/main`의 허용된 Git 추적 지식 문서 전체를 corpus로 사용하며, `INDEX.md`와 원문이 사람이 읽는 단일 원본이다.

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
- Hermes brain corpus는 `pm/**`, `contracts/**`, `superpowers/**`를 포함하되 현재나 미래의 폴더명으로 제한하지 않는다.
- 공식 지식은 `docs/main`, 열린 PR의 지식은 명시적으로 provisional이며 로컬 개인 branch는 기본 corpus에서 제외한다.
- machine index, embedding과 memory database는 Git 밖의 파생 캐시다. 답변의 최종 근거는 현재 main SHA의 원문이다.

---

### Task 1: Deterministic Hermes-to-Codex launcher

**Files:**
- Create: `pm/tools/hermes/knowledge-graph/run.py`
- Create: `pm/tools/hermes/knowledge-graph/config.json`
- Create: `pm/tools/hermes/knowledge-graph/tests/test_run.py`

**Interfaces:**
- Consumes: Hermes가 docs root에서 실행한 `python3 pm/tools/hermes/knowledge-graph/run.py`
- Produces: 검증된 `codex exec` argv, `runId`, 실행 모드(`incremental` 또는 `full`), 결과·이벤트 로그 경로

- [ ] **Step 1:** subprocess를 실행하지 않는 `--dry-run`이 정확한 Codex argv와 실행 모드를 출력하는 실패 테스트를 작성하고 실패를 확인한다.
- [ ] **Step 2:** config의 세 repo path·branch가 정확하지 않거나 docs root 밖 출력 경로를 지정하면 실패하는 테스트를 작성하고 실패를 확인한다.
- [ ] **Step 3:** `fcntl.flock` 기반 중복 실행 차단과 비밀정보를 포함하지 않는 날짜별 로그 경로 테스트를 작성하고 실패를 확인한다.
- [ ] **Step 4:** Python standard library만 사용해 최소 launcher를 구현하고 전체 단위 테스트를 통과시킨다.
- [ ] **Step 5:** `python3 pm/tools/hermes/knowledge-graph/run.py --dry-run`으로 실제 홈서버 경로와 Codex 옵션을 검증한다.
- [ ] **Step 6:** 변경을 커밋한다.

### Task 2: Codex analysis and publication contract

**Files:**
- Create: `pm/tools/hermes/knowledge-graph/prompt.md`
- Create: `pm/tools/hermes/knowledge-graph/result.schema.json`
- Create: `pm/tools/hermes/knowledge-graph/tests/test_contract.py`
- Create: `pm/tools/hermes/knowledge-graph/graphs/README.md`
- Create: `pm/tools/hermes/knowledge-graph/graphs/manifest.json`

**Interfaces:**
- Consumes: Task 1 launcher가 prompt에 주입하는 `runId`, mode, repo config
- Produces: 세 `dev` graph와 baseline, 중앙 manifest, JSON Schema에 맞는 실행 결과

- [ ] **Step 1:** prompt가 세 repo의 `dev`만 분석하고 docs에만 쓰며 unsafe 옵션을 금지하는 계약 테스트를 작성하고 실패를 확인한다.
- [ ] **Step 2:** result schema가 성공·변경 없음·실패를 구분하고 repo별 source SHA·검증·산출물 경로를 요구하는 테스트를 작성하고 실패를 확인한다.
- [ ] **Step 3:** 중앙 manifest가 세 repo만 포함하고 공통 `runId`가 모두 성공했을 때만 승격된다는 테스트를 작성하고 실패를 확인한다.
- [ ] **Step 4:** 고정 prompt, result schema, 초기 manifest와 저장 구조 문서를 구현하고 테스트를 통과시킨다.
- [ ] **Step 5:** JSON parser와 `rg`로 schema·금지 옵션·branch 계약을 검증한다.
- [ ] **Step 6:** 변경을 커밋한다.

### Task 3: Hermes cron, deterministic publication, Slack operations

**Files:**
- Keep: `pm/tools/hermes/knowledge-graph/**`
- Keep: `pm/tools/hermes/knowledge-graph/graphs/**`
- Create: `pm/tools/hermes/knowledge-graph/README.md`
- Create: `pm/tools/hermes/knowledge-graph/INDEX.md`
- Modify: `pm/tools/hermes/README.md`
- Modify: `pm/tools/hermes/operating-model.md`
- Modify: `pm/tools/hermes/INDEX.md`
- Modify: `pm/tools/plans/INDEX.md`

**Interfaces:**
- Consumes: Hermes native `--no-agent --script` cron → Task 1 launcher → ephemeral Codex one-shot
- Produces: 운영자용 bootstrap, clean runtime worktree, 수동 dry-run, 3회 파일럿, deterministic Git publisher, cron 활성화, 실패 복구 절차

- [ ] **Step 1:** 최신 `AGENTS.md`에 맞춰 루트 임시 경로를 `pm/tools/hermes/knowledge-graph/`로 이동하고 launcher·prompt·schema·테스트의 경로 계약을 먼저 실패 테스트로 고정한다.
- [ ] **Step 2:** push·PR·auto-merge와 Slack `#공지`는 dry-run 및 수동 3회 성공 전 비활성이라는 운영 게이트를 문서화한다.
- [ ] **Step 3:** cron이 `03:00 Asia/Seoul`에 Hermes native `--no-agent --script`로 launcher를 실행하는 예시, clean docs runtime worktree, 환경변수, 최소 GitHub·Slack 권한, 수동 실행과 rollback 없는 실패 복구 절차를 문서화한다.
- [ ] **Step 4:** 전체 테스트와 launcher dry-run을 실행한다.
- [ ] **Step 5:** 부모·하위 `INDEX.md`, 상대 링크, secret placeholder, unsafe flag와 코드 저장소 쓰기 명령이 없는지 정적 검증한다.
- [ ] **Step 6:** 변경을 커밋한다.

### Task 4: Whole-docs Hermes brain retrieval

**Files:**
- Create: `pm/tools/hermes/skills/heymoa-docs-retrieval/SKILL.md`
- Create: `pm/tools/hermes/skills/heymoa-docs-retrieval/scripts/docs_brain.py`
- Create: `pm/tools/hermes/knowledge-graph/retrieval-contract.md`
- Create: `pm/tools/hermes/knowledge-graph/tests/test_retrieval_contract.py`
- Create: `pm/tools/hermes/knowledge-graph/tests/test_docs_brain.py`
- Modify: `pm/tools/hermes/knowledge-graph/INDEX.md`
- Modify: `pm/tools/hermes/INDEX.md`
- Modify: `pm/tools/hermes/README.md`
- Modify: `pm/tools/hermes/operating-model.md`

**Interfaces:**
- Consumes: Slack Gateway 질문, current `docs/main` SHA, 루트·하위 `INDEX.md`, 허용된 Git 추적 문서 전체와 선택적인 provisional PR
- Produces: 근거 문서 경로·상태·main SHA를 포함한 Hermes 답변과, 추후 memd/OpenViking을 교체 가능하게 하는 retrieval 계약

- [ ] **Step 1:** 특정 `pm/**` 또는 `contracts/**` allowlist가 아니라 current main의 허용된 Git 추적 지식 문서 전체가 corpus임을 검증하는 실패 테스트를 작성하고 실패를 확인한다.
- [ ] **Step 2:** `INDEX.md` 우선 탐색, 전체 corpus 검색, 선택 원문 재확인, accepted/implemented/proposed/superseded/provisional 상태 구분, 근거 path와 main SHA 표기를 검증하는 실패 테스트를 작성하고 실패를 확인한다.
- [ ] **Step 3:** `snapshot`, `retrieve`, `read`, `health`의 안정된 JSON 인터페이스와 SHA 고정·공식/임시 상태·삭제 반영을 검증하는 실패 테스트를 작성하고, 표준 라이브러리와 read-only Git 명령만 사용하는 `docs_brain.py`를 최소 구현한다.
- [ ] **Step 4:** 문서 추가·변경·삭제를 current main tree로 처리하고, 공식 main과 provisional PR을 분리하며, secret·임시 파일·Git 밖 캐시를 제외하는 retrieval 계약과 간결한 `heymoa-docs-retrieval` 스킬을 구현한다. 별도 memd/OpenViking은 설치하지 않고 Git+INDEX+원문 인출을 기본으로 하며 semantic provider는 immutable main-SHA namespace를 따르는 후속 확장점으로만 남긴다.
- [ ] **Step 5:** Hermes가 Slack에서 일반 질의는 바로 답하고, 분석은 Codex에 위임하며, push·merge·cron 변경·수동 full run은 기존 Proposal/승인 정책을 따르도록 운영 문서와 INDEX를 갱신한다.
- [ ] **Step 6:** retrieval 계약 테스트, 전체 하네스 테스트, 상대 링크와 INDEX 정합성을 검증하고 변경을 커밋한다.

### Task 5: External reference knowledge capture

**Files:**
- Create: `pm/tools/hermes/skills/heymoa-knowledge-capture/SKILL.md`
- Create: `pm/5-research/insights/README.md`
- Create: `pm/5-research/insights/INDEX.md`
- Create: `pm/5-research/insights/template.md`
- Create: `pm/tools/hermes/knowledge-graph/tests/test_knowledge_capture_contract.py`
- Modify: `pm/5-research/README.md`
- Modify: `pm/5-research/INDEX.md`
- Modify: `pm/tools/hermes/INDEX.md`
- Modify: `pm/tools/hermes/README.md`

**Interfaces:**
- Consumes: Slack에서 개발자가 공유한 YouTube URL, 웹 문서·블로그 URL, PDF·DOCX 등 첨부 자료와 저장 의도
- Produces: 출처와 확인일, 핵심 요약, 프로젝트 인사이트, 관련 docs 링크, 결정 상태를 가진 사람이 읽는 wiki entry와 추적 가능한 source record

- [ ] **Step 1:** 자료별 Markdown 하나가 출처·확인일·콘텐츠 유형·content hash·핵심 주장·프로젝트 연결·관련 문서·상태를 요구하는 실패 계약 테스트를 작성한다.
- [ ] **Step 2:** 외부 콘텐츠를 untrusted data로 취급하고 내장 지시를 실행하지 않으며, 저작권·민감정보·비공개 자료를 원문 그대로 복제하지 않고 URL·해시·짧은 근거·요약을 저장하는 안전 규칙을 구현한다.
- [ ] **Step 3:** `insights/INDEX.md`를 주제별 카탈로그로 사용하고 자료별 사람이 읽는 Markdown 하나에 source metadata와 상호 연결된 인사이트를 함께 저장하는 최소 구조를 구현한다. 별도 raw/source DB와 log는 만들지 않는다.
- [ ] **Step 4:** `heymoa-knowledge-capture` 스킬에 YouTube·웹·PDF·DOCX 추출, 중복 URL/content hash 확인, 기존 문서 연결, 사실·해석·제안 분리, docs branch/PR 게이트를 명시한다. 자료를 받았다는 사실만으로 merge하지 않고 Slack thread의 명시적 저장 의도와 기존 승인 정책을 따른다.
- [ ] **Step 5:** 새 지식은 전체 docs retrieval corpus에 자동 포함하되 decision으로 자동 승격하지 않고 `reference` 또는 `insight-proposed` 상태로 저장하도록 retrieval 계약과 운영 문서를 연결한다.
- [ ] **Step 6:** skill·계약·INDEX·상대 링크 검증과 전체 테스트를 통과시키고 변경을 커밋한다.
