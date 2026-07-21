# Coding Agent Standard and Codex Pilot Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Codex·Claude 등 코딩 Agent가 같은 Linear 작업 패킷과 저장소 규칙을 사용하고, 격리된 worktree에서 검증 가능한 결과를 반환하는 공통 계약을 만든다.

**Architecture:** `docs/pm/standards/`가 도구 중립 실행 계약의 원본이고 각 저장소의 `AGENTS.md`·`CLAUDE.md`는 로컬 구현 규칙만 가진다. 첫 실행기는 `linear-hermes-adapter`의 Codex runner이며, Hermes가 승인된 작업 패킷을 넘기면 `codex exec`가 별도 worktree에서 실행하고 JSON Schema 결과를 반환한다. Claude runner와 GitHub PR review는 같은 계약 위에 후속 구현한다.

**Tech Stack:** Markdown, JSON Schema 2020-12, Node.js 24+, TypeScript 5.x, `node:child_process`, `node:test`, Git worktree, Codex CLI

## Global Constraints

- Target repositories: `docs`, `heymoa-agent`, `heymoa-server`, `heymoa-web`, `linear-hermes-adapter`.
- 공통 규칙은 `docs/pm/standards/coding-agent-integration.md`에 한 번만 쓰고 저장소 문서에서는 링크한다.
- 기존 `AGENTS.md`와 `CLAUDE.md`의 아키텍처·검증 규칙을 보존한다.
- 자동 실행은 승인된 Linear 이슈, 명시된 저장소, 기준 브랜치, 검증 명령이 모두 있을 때만 허용한다.
- Agent는 `main`·`dev`에서 직접 작업하지 않고 이슈별 worktree와 `codex/APP-{number}-{slug}` 브랜치를 사용한다.
- 첫 파일럿은 `workspace-write`, 비대화형 승인 정책, 일회성 세션만 허용한다. 위험한 전체 접근 권한은 사용하지 않는다.
- MCP는 Linear·Notion·Calendar처럼 최신 외부 데이터가 필요할 때만 사용하고 로컬 파일·Git 작업은 저장소와 CLI를 사용한다.
- Secret, OAuth token, 전체 prompt는 결과 JSON과 Linear activity에 포함하지 않는다.

---

## File Map

| 저장소 | 파일 | 책임 |
|---|---|---|
| `docs` | `pm/standards/coding-agent-integration.md` | 모델 중립 실행·승인·보안 표준 |
| `docs` | `pm/schemas/coding-agent-result.schema.json` | Agent 결과 공통 계약 |
| `docs` | `pm/templates/repository-agent-guide.md` | 신규 저장소 Agent 안내 템플릿 |
| `heymoa-agent` | `AGENTS.md` | Codex가 읽는 로컬 진입점 |
| `heymoa-agent` | `CLAUDE.md` | 기존 상세 규칙 원본 유지 |
| `heymoa-server` | `AGENTS.md` | 공통 표준 링크와 기존 Kotlin 규칙 |
| `heymoa-web` | `AGENTS.md` | 공통 표준 링크와 기존 Next.js 규칙 |
| `linear-hermes-adapter` | `src/coding/task.ts` | 작업 패킷 검증 타입 |
| `linear-hermes-adapter` | `src/coding/codex-runner.ts` | Codex CLI 실행·JSONL 수집 |
| `linear-hermes-adapter` | `test/coding/*.test.ts` | runner 명령·실패·결과 검증 |

### Task 1: 모델 중립 Coding Agent 표준

**Files:**
- Create: `pm/standards/coding-agent-integration.md`
- Create: `pm/templates/repository-agent-guide.md`

**Interfaces:**
- Consumes: `pm/templates/coding-agent-task-packet.md`, 저장소 로컬 Agent 규칙
- Produces: Hermes·Codex·Claude가 공유하는 입력, 실행, 출력, 승인 계약

- [ ] **Step 1: 표준 문서 골격 작성**

```markdown
# Coding Agent 연동 표준

## 책임 경계
## 작업 시작 조건
## 작업 패킷
## 컨텍스트 우선순위
## Worktree와 브랜치
## 실행 권한
## 검증과 완료
## 결과 보고
## 실패와 중단
## MCP 사용 기준
## 후속 확장
```

컨텍스트 우선순위는 `승인된 Linear 이슈 → docs 계약·설계 → 저장소 AGENTS.md → 더 가까운 중첩 AGENTS.md → 사용자 추가 지시`로 고정한다. 충돌하면 작업을 멈추고 Linear Session에 충돌 원문과 필요한 결정을 남긴다.

- [ ] **Step 2: 상태 전이 기록**

```text
Proposed → Approved → Running → Verifying → Completed
                  ↘ Blocked
                  ↘ Failed
```

`Completed`는 변경 파일, 실행한 검증, 검증 결과, 잔여 위험이 모두 결과 Schema에 있을 때만 허용한다. PR 생성과 merge는 별도 승인 단계다.

- [ ] **Step 3: 저장소 안내 템플릿 작성**

```markdown
# Repository Agent Guide

## 저장소 책임
## 먼저 읽을 문서
## 아키텍처 불변 규칙
## 실행 명령
## 검증 명령
## 금지 사항
## 완료의 정의
## 공통 표준
```

`## 공통 표준`은 `docs/pm/standards/coding-agent-integration.md`를 가리키고, 공통 내용을 복사하지 않는다고 명시한다.

- [ ] **Step 4: PM 문서 검사**

Run: `python3 pm/check.py pm/standards/coding-agent-integration.md pm/templates/repository-agent-guide.md`

Expected: exit code 0, no output

- [ ] **Step 5: 커밋**

```bash
git add pm/standards/coding-agent-integration.md pm/templates/repository-agent-guide.md
git commit -m "docs: define coding agent integration standard"
```

### Task 2: 구조화된 결과 계약

**Files:**
- Create: `pm/schemas/coding-agent-result.schema.json`

**Interfaces:**
- Produces: Codex `--output-schema` 입력 및 모든 runner의 최종 결과 형식

- [ ] **Step 1: JSON Schema 작성**

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "title": "CodingAgentResult",
  "type": "object",
  "additionalProperties": false,
  "required": ["status", "summary", "changed_files", "checks", "risks", "pr_url"],
  "properties": {
    "status": { "enum": ["completed", "blocked", "failed"] },
    "summary": { "type": "string", "minLength": 1 },
    "changed_files": { "type": "array", "items": { "type": "string" }, "uniqueItems": true },
    "checks": {
      "type": "array",
      "items": {
        "type": "object",
        "additionalProperties": false,
        "required": ["command", "status", "summary"],
        "properties": {
          "command": { "type": "string", "minLength": 1 },
          "status": { "enum": ["passed", "failed", "not_run"] },
          "summary": { "type": "string" }
        }
      }
    },
    "risks": { "type": "array", "items": { "type": "string" } },
    "pr_url": { "type": ["string", "null"], "format": "uri" }
  }
}
```

- [ ] **Step 2: Schema 유효·무효 fixture 검사 작성**

`pm/test_result_schema.py`에서 Python 표준 라이브러리로 JSON 자체를 로드하고 required key와 `additionalProperties: false`를 확인한다. 유효 fixture는 모든 필드를 가지고, 무효 fixture는 `checks`를 제거해 검사 함수가 실패하도록 작성한다.

- [ ] **Step 3: 검사 실행**

Run: `cd pm && python3 -m unittest test_result_schema.py -v`

Expected: valid·invalid 사례 2개 PASS

- [ ] **Step 4: 커밋**

```bash
git add pm/schemas/coding-agent-result.schema.json pm/test_result_schema.py
git commit -m "test: define coding agent result contract"
```

### Task 3: 기존 저장소 규칙 연결

**Files:**
- Create: `../heymoa-agent/AGENTS.md`
- Modify: `../heymoa-server/AGENTS.md`
- Modify: `../heymoa-web/AGENTS.md`

**Interfaces:**
- Consumes: 기존 `CLAUDE.md`·`AGENTS.md`, 공통 표준
- Produces: Codex와 Claude가 동일한 로컬 규칙을 발견하는 진입점

- [ ] **Step 1: 변경 전 보존 기준 기록**

Run: `git -C ../heymoa-server diff -- AGENTS.md && git -C ../heymoa-web diff -- AGENTS.md && git -C ../heymoa-agent diff -- CLAUDE.md`

Expected: 기존 사용자 변경이 있으면 해당 저장소 작업을 중단하고 충돌 범위만 보고; 없으면 계속

- [ ] **Step 2: `heymoa-agent/AGENTS.md` 추가**

````markdown
# HeyMoa Agent — Agent Rules

상세 아키텍처·보안·작업 규칙의 원본은 [CLAUDE.md](CLAUDE.md)다. 모든 코딩 Agent는 작업 전에 전체를 읽고 따른다.

공통 실행·승인·결과 계약은 [Coding Agent 연동 표준](../docs/pm/standards/coding-agent-integration.md)을 따른다. 충돌하면 이 저장소의 더 구체적인 규칙을 우선하고 충돌을 결과에 기록한다.

## 현재 검증

```bash
uv run python -m compileall main.py
```

프로젝트 스캐폴드가 추가되면 `CLAUDE.md`의 명령어 절을 실제 test·lint 명령으로 교체하고 이 파일은 그 절을 링크한다.
````

- [ ] **Step 3: 서버·웹 `AGENTS.md`에 공통 표준 링크 추가**

각 파일의 제목 바로 아래에 다음 한 문단만 추가하고 기존 본문은 변경하지 않는다.

```markdown
공통 실행·승인·결과 계약은 [`docs`의 Coding Agent 연동 표준](../docs/pm/standards/coding-agent-integration.md)을 따릅니다. 충돌 시 이 저장소의 더 구체적인 규칙이 우선합니다.
```

- [ ] **Step 4: 저장소별 검증**

Run: `cd ../heymoa-agent && uv run python -m compileall main.py`

Expected: exit code 0

Run: `cd ../heymoa-server && ./gradlew test`

Expected: `BUILD SUCCESSFUL`

Run: `cd ../heymoa-web && pnpm test:run && pnpm lint && pnpm build`

Expected: Vitest PASS, ESLint exit code 0, Next.js build exit code 0

- [ ] **Step 5: 저장소별 독립 커밋**

```bash
git -C ../heymoa-agent add AGENTS.md
git -C ../heymoa-agent commit -m "docs: add coding agent entrypoint"
git -C ../heymoa-server add AGENTS.md
git -C ../heymoa-server commit -m "docs: link coding agent standard"
git -C ../heymoa-web add AGENTS.md
git -C ../heymoa-web commit -m "docs: link coding agent standard"
```

### Task 4: 작업 패킷 검증기

**Files:**
- Create: `src/coding/task.ts` in `linear-hermes-adapter`
- Create: `test/coding/task.test.ts` in `linear-hermes-adapter`

**Interfaces:**
- Produces: `validateCodingTask(value): CodingTask`; 누락·비승인·허용 밖 저장소는 예외

- [ ] **Step 1: 실패 테스트 작성**

```ts
// test/coding/task.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { validateCodingTask } from "../../src/coding/task.js";

const valid = {
  issueId: "APP-95", repository: "heymoa-agent", repositoryPath: "/srv/heymoa/heymoa-agent",
  baseBranch: "main", workBranch: "codex/APP-95-agent-entrypoint", approved: true,
  goal: "Add the shared agent entrypoint", acceptanceCriteria: ["AGENTS.md links the common standard"],
  verifyCommands: ["uv run python -m compileall main.py"]
};

test("accepts an approved allowlisted task", () => assert.equal(validateCodingTask(valid).issueId, "APP-95"));
test("rejects an unapproved task", () => assert.throws(() => validateCodingTask({ ...valid, approved: false }), /approved/));
test("rejects a path outside the repository allowlist", () => assert.throws(() => validateCodingTask({ ...valid, repositoryPath: "/tmp/other" }), /allowlist/));
```

- [ ] **Step 2: 테스트 실패 확인**

Run: `npm test -- test/coding/task.test.ts`

Expected: FAIL because `validateCodingTask` is missing

- [ ] **Step 3: 최소 검증기 구현**

```ts
// src/coding/task.ts
export type CodingTask = {
  issueId: string; repository: string; repositoryPath: string; baseBranch: string; workBranch: string;
  approved: true; goal: string; acceptanceCriteria: string[]; verifyCommands: string[];
};

export function validateCodingTask(value: unknown, roots = ["/srv/heymoa/"]): CodingTask {
  if (!value || typeof value !== "object") throw new Error("task must be an object");
  const task = value as Partial<CodingTask>;
  if (task.approved !== true) throw new Error("task must be approved");
  for (const key of ["issueId", "repository", "repositoryPath", "baseBranch", "workBranch", "goal"] as const) {
    if (typeof task[key] !== "string" || !task[key]) throw new Error(`${key} is required`);
  }
  if (!roots.some(root => task.repositoryPath!.startsWith(root))) throw new Error("repositoryPath is outside allowlist");
  if (!task.workBranch!.startsWith(`codex/${task.issueId}-`)) throw new Error("workBranch does not match issue");
  if (!Array.isArray(task.acceptanceCriteria) || !task.acceptanceCriteria.length) throw new Error("acceptanceCriteria is required");
  if (!Array.isArray(task.verifyCommands) || !task.verifyCommands.length) throw new Error("verifyCommands is required");
  return task as CodingTask;
}
```

- [ ] **Step 4: 테스트·빌드 통과 확인**

Run: `npm test -- test/coding/task.test.ts && npm run build`

Expected: 3 tests PASS, TypeScript exits 0

- [ ] **Step 5: 커밋**

```bash
git add src/coding/task.ts test/coding/task.test.ts
git commit -m "feat: validate approved coding tasks"
```

### Task 5: Codex 비대화형 runner

**Files:**
- Create: `src/coding/codex-runner.ts` in `linear-hermes-adapter`
- Create: `test/coding/codex-runner.test.ts` in `linear-hermes-adapter`

**Interfaces:**
- Consumes: validated `CodingTask`, isolated worktree path, result schema path
- Produces: `runCodex(input, spawnImpl): Promise<CodingAgentResult>` and JSONL progress callback

- [ ] **Step 1: 명령 구성 테스트 작성**

```ts
// test/coding/codex-runner.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { buildCodexArgs } from "../../src/coding/codex-runner.js";

test("uses an ephemeral workspace-write run with structured output", () => {
  const args = buildCodexArgs("/srv/worktrees/APP-95", "/srv/docs/pm/schemas/coding-agent-result.schema.json", "implement APP-95");
  assert.deepEqual(args, [
    "-a", "never", "exec", "--sandbox", "workspace-write", "--json", "--ephemeral",
    "--output-schema", "/srv/docs/pm/schemas/coding-agent-result.schema.json",
    "-C", "/srv/worktrees/APP-95", "implement APP-95"
  ]);
});
```

- [ ] **Step 2: 테스트 실패 확인**

Run: `npm test -- test/coding/codex-runner.test.ts`

Expected: FAIL because `buildCodexArgs` is missing

- [ ] **Step 3: 안전한 인자 구성 구현**

```ts
// src/coding/codex-runner.ts
export function buildCodexArgs(worktree: string, schema: string, prompt: string) {
  return [
    "-a", "never", "exec", "--sandbox", "workspace-write", "--json", "--ephemeral",
    "--output-schema", schema, "-C", worktree, prompt
  ];
}
```

`spawn("codex", args, { shell: false, stdio: ["ignore", "pipe", "pipe"] })`로 실행한다. stdout은 줄별 JSONL로 파싱해 Hermes progress event로 전달하고 마지막 구조화 결과만 저장한다. stderr는 8 KiB로 제한하고 token·경로 마스킹 후 실패 요약에만 사용한다. exit code가 0이 아니거나 결과 Schema 객체가 없으면 `failed`를 반환한다.

- [ ] **Step 4: 실행기 단위 테스트 추가**

가짜 child process로 다음을 검증한다.

- stdout JSONL의 progress 순서가 유지됨
- non-zero exit가 `failed` 결과가 됨
- 10분 timeout 시 child에 `SIGTERM`, 5초 후 `SIGKILL`을 보내고 `failed`가 됨
- 출력의 `LINEAR_CLIENT_SECRET=...` 값이 `[REDACTED]`로 바뀜

- [ ] **Step 5: 테스트·빌드 통과 확인**

Run: `npm test -- test/coding/codex-runner.test.ts && npm run build`

Expected: runner tests PASS, TypeScript exits 0

- [ ] **Step 6: 커밋**

```bash
git add src/coding/codex-runner.ts test/coding/codex-runner.test.ts
git commit -m "feat: run Codex with isolated structured output"
```

### Task 6: Worktree 준비와 Hermes 연결

**Files:**
- Create: `src/coding/worktree.ts` in `linear-hermes-adapter`
- Create: `test/coding/worktree.test.ts` in `linear-hermes-adapter`
- Modify: `src/worker.ts` in `linear-hermes-adapter`

**Interfaces:**
- Produces: 승인된 coding action이 worktree 생성 → Codex 실행 → Linear activity 보고로 이어짐

- [ ] **Step 1: worktree 명령 테스트 작성**

`prepareWorktree()`가 allowlist 저장소에서 `git fetch origin base-branch`, `git worktree add -b work-branch worktree-path origin/base-branch` 순서만 실행하는지 가짜 command runner로 검증한다. 이미 존재하는 branch·worktree는 새로 덮어쓰지 않고 `blocked`를 반환한다.

- [ ] **Step 2: worktree 준비 구현**

```ts
export type CommandRunner = (command: string, args: string[], cwd: string) => Promise<void>;

export async function prepareWorktree(task: CodingTask, root: string, run: CommandRunner) {
  const path = `${root}/${task.issueId}`;
  await run("git", ["fetch", "origin", task.baseBranch], task.repositoryPath);
  await run("git", ["worktree", "add", "-b", task.workBranch, path, `origin/${task.baseBranch}`], task.repositoryPath);
  return path;
}
```

worktree root는 `/srv/heymoa-worktrees`로 고정하고 사용자 입력을 경로 문자열에 직접 붙이기 전에 `issueId`를 `^APP-[0-9]+$`로 검증한다.

- [ ] **Step 3: Hermes action 연결**

Hermes approval event의 action hash와 승인된 `CodingTask` hash가 일치할 때만 `prepareWorktree()`와 `runCodex()`를 호출한다. Linear에는 `작업 시작`, `검증 중`, 최종 `response`만 보내고 token delta나 전체 CLI 로그는 보내지 않는다.

- [ ] **Step 4: 통합 테스트**

가짜 Git·Codex 실행기로 승인 hash 불일치 시 아무 명령도 실행되지 않는지, 정상 흐름에서 worktree 명령 2개 후 Codex 1회가 호출되고 결과 요약이 Linear response가 되는지 검증한다.

- [ ] **Step 5: 전체 Adapter 검증**

Run: `npm test && npm run build && git diff --check`

Expected: all tests PASS, TypeScript exits 0, diff check has no output

- [ ] **Step 6: 커밋**

```bash
git add src/coding src/worker.ts test/coding
git commit -m "feat: delegate approved Linear work to Codex"
```

### Task 7: APP-95 파일럿과 확장 결정

**Files:**
- Modify: `pm/standards/coding-agent-integration.md`
- Modify: `linear-hermes-adapter/README.md`

**Interfaces:**
- Consumes: 실제 APP-95 Agent Session, `heymoa-agent` 저장소
- Produces: 재현 가능한 파일럿 증거와 Claude·PR review 후속 조건

- [ ] **Step 1: Linear에서 작업 제안 생성**

APP-95 하위 작업으로 `heymoa-agent Agent 진입점 검증`을 제안한다. 작업 패킷에는 저장소, `main`, `codex/APP-95-agent-entrypoint`, 수용 조건, `uv run python -m compileall main.py`를 포함한다.

- [ ] **Step 2: 승인 전 무실행 확인**

Expected: Linear에 변경 미리보기와 elicitation만 표시되고 branch·worktree가 없음

- [ ] **Step 3: 승인 후 파일럿 실행**

Expected: 별도 worktree와 branch가 생성되고 Codex가 `AGENTS.md` 계약을 읽어 허용 범위만 변경하며 검증 결과 JSON을 반환

- [ ] **Step 4: 결과와 감사 정보 확인**

Expected: Linear에 issue ID, branch, changed files, check 결과, 위험이 표시되고 secret·전체 prompt·전체 CLI 로그는 없음

- [ ] **Step 5: 확장 조건 기록**

표준 문서 `## 후속 확장`에 다음 gate를 기록한다.

- Claude runner: 동일 입력 패킷·결과 Schema로 3회 연속 파일럿 성공 후
- GitHub PR 생성: branch 결과 검증과 사람 승인 분리 후
- 자동 PR review: GitHub App 최소 권한, review-only 파일럿, merge 권한 없음
- 저장소별 MCP: Agent가 최신 외부 원본 없이는 수용 조건을 판단할 수 있을 때만

- [ ] **Step 6: 최종 검증과 커밋**

Run: `python3 pm/check.py pm/standards/coding-agent-integration.md && git diff --check`

Expected: exit code 0, no output

```bash
git add pm/standards/coding-agent-integration.md
git commit -m "docs: record APP-95 coding agent pilot"
```
