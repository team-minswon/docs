# Hermes PM Sync Workflow Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Slack 요청과 사람 승인을 통해 Notion 회의록과 Linear 이슈를 중복 없이 왕복 연결하고 결과 URL을 같은 스레드에 반환한다.

**Architecture:** `soma`의 Hermes `default` 프로필이 Slack `#heymoa-pm` 요청을 받아 Notion과 Linear MCP를 직접 사용한다. 조회는 즉시 수행하고 쓰기는 결정적 Proposal ID와 Action ID를 제시한 뒤 정확히 승인된 Action만 순차 실행한다. 별도 Adapter와 상태 DB 없이 원본 URL과 현재 값을 다시 읽어 중복과 충돌을 판단한다.

**Tech Stack:** Hermes Agent v0.19.0, Slack Socket Mode, Notion MCP, Linear MCP, Markdown

## Global Constraints

- Slack `#heymoa-pm`만 요청·Proposal·승인·결과 창구로 사용한다.
- Notion은 회의 내용·결정·이유, Linear는 담당자·기한·상태를 소유한다.
- 기존 Notion·Linear·Slack 템플릿 3개만 사용하고 새 양식을 만들지 않는다.
- Cron, n8n, 별도 Adapter, 큐와 실행 이력 DB를 추가하지 않는다.
- 삭제, 권한 변경, 비밀정보 접근, repo 쓰기와 GitHub 변경은 수행하지 않는다.
- Notion `인증정보` 페이지 `9f8dba49-1af0-83a1-935b-01803045c5ec`는 읽기와 쓰기에서 제외한다.
- 부분 성공을 자동 롤백하지 않고 성공·실패 Action을 분리해 보고한다.

---

### Task 1: 실행 가능한 PM Skill과 현재 상태 문서화

**Files:**
- Modify: `pm/hermes/skills/heymoa-pm/SKILL.md:1`
- Modify: `pm/hermes/README.md:13`

**Interfaces:**
- Consumes: `pm/designs/2026-07-22-hermes-pm-sync-workflow-design.md`, 기존 템플릿 3개
- Produces: Hermes가 직접 따를 승인·중복 방지·왕복 연결 규칙과 현재 연결 상태

- [ ] **Step 1: 현재 Skill에 실행 규칙이 없음을 확인한다**

Run:

```bash
rtk rg -n '73cdba49|Meeting to Linear|Linear to Meeting|SHA-256' pm/hermes/skills/heymoa-pm/SKILL.md
```

Expected: exit 1, no matches.

- [ ] **Step 2: `heymoa-pm` Skill을 최소 실행 규칙으로 교체한다**

Replace `pm/hermes/skills/heymoa-pm/SKILL.md` with:

```markdown
---
name: heymoa-pm
description: Use for HeyMoa PM requests from Slack that reconcile Notion meetings and Linear work.
---

# HeyMoa PM

## Authority

- Notion owns why, what, meetings, and decisions.
- Linear owns assignee, due date, cycle, priority, and status.
- Repositories own implementation and verification.
- Slack owns requests, proposals, approvals, and results.
- Hermes connects sources but owns none of them.

Always include source URLs. Never copy status into Notion or decisions into Linear as a second source of truth.

## Scope

- Slack channel: `#heymoa-pm` (`C0BJWFVE06M`)
- Linear team: `App`; project: `HeyMoa MVP 개발`
- Notion meeting database: `3a4dba49-1af0-80a8-b9e6-ec950f41216a`
- Notion meeting data source: `73cdba49-1af0-8368-a147-8702de4cc84a`
- Never read or write Notion credentials page `9f8dba49-1af0-83a1-935b-01803045c5ec`.
- Repository changes, deletion, permission changes, workspace settings, and secrets are read-only or forbidden.

## Read

Read every source required by the request and answer with source URLs. Do not change external data. Unknown owner, date, or acceptance condition becomes a question.

## Proposal

Before a Notion or Linear write:

1. Read the current source and target.
2. Normalize the source URL, source last-edited time, target URL, and ordered Action text.
3. Set the Proposal ID to `P-` plus the first four uppercase hexadecimal characters of its SHA-256.
4. Reply with only this compact form and stop:

```text
P-83F1
A1. [target] [before → after] — [source URL]
A2. [target] [before → after] — [source URL]

승인 A1 / P-83F1
```

A general `승인` is not permission. Execute only Action IDs explicitly approved with the matching Proposal ID in the same Slack thread.

## Execute

1. Read the Slack thread and confirm the exact approval.
2. Re-read every approved target.
3. Recompute the Proposal ID. If it changed, stop and publish a new Proposal.
4. Execute approved Actions once, in order.
5. Report each Action as success or failure with its resulting URL.
6. Do not roll back successful Actions. A later request proposes only the missing link or failed change.

## Meeting to Linear

1. Read only `결정` and `다음 작업` from the meeting page.
2. Check for an existing `APP-번호` or Linear URL on the page.
3. If absent, search Linear by the Notion URL before using the title.
4. Update the existing issue when one match exists; ask when multiple candidates exist; create only when none exists.
5. Linear content uses `이유 / 범위 / 완료 조건 / 링크`. Linear fields hold assignee, due date, cycle, priority, and status.
6. After Linear succeeds, propose adding its URL to Notion `다음 작업`.

## Linear to Meeting

1. Read issue status, assignee, due date, comments, and linked implementation evidence.
2. Find today's page in the meeting database.
3. If no page exists, propose creating one from the existing default template.
4. Propose only changed work, conflicts, unresolved decisions, and next-action candidates under `핵심 내용`.
5. Never infer or overwrite a human decision.
6. Link the Linear issue under `다음 작업` without duplicating its status.

## Deduplication

- A matching Notion URL in Linear or Linear URL in Notion means the pair already exists.
- Do not create a duplicate from title similarity alone.
- On retry, report completed links and propose only missing Actions.

## Meeting Brief

Summarize only changed work, unresolved decisions, source conflicts, and proposed next actions. Do not run Cron; meeting preparation is manually requested until three successful runs are recorded.
```

- [ ] **Step 3: `pm/hermes/README.md`를 실제 연결 상태로 교정한다**

Apply these exact changes:

```markdown
- [Hermes PM 연동·동기화 설계](../designs/2026-07-22-hermes-pm-sync-workflow-design.md)
```

Replace the current status rows with:

```markdown
| Linear | OAuth MCP 연결·조회 검증 완료 |
| Notion | OAuth MCP 연결 완료, 20개 도구 조회 검증 완료 |
| Notion 회의록 | `❇️ 회의록` DB와 기본 템플릿 연결 확인 |
| Google Calendar | 현재 범위에서 제외 |
```

Replace the rollout checklist with:

```markdown
1. [x] `#heymoa-pm` 생성과 Hermes Bot 초대
2. [x] 팀원 3명·PM 채널 allowlist와 스레드 대화 적용
3. [x] Linear·Notion MCP 연결 검증
4. [ ] 왕복 동기화 규칙을 포함한 PM Skill 배포
5. [ ] 실제 회의록 한 건으로 수동 왕복 검증
6. [ ] 수동 실행 3회 성공 후 Cron 도입 여부 재검토
```

- [ ] **Step 4: 문서와 Skill을 검증한다**

Run:

```bash
rtk rg -n '73cdba49|Meeting to Linear|Linear to Meeting|SHA-256' pm/hermes/skills/heymoa-pm/SKILL.md
rtk rg -n 'Notion.*20개|Google Calendar.*제외|수동 왕복 검증' pm/hermes/README.md
rtk git diff --check -- pm
```

Expected: all searches return matches; `git diff --check` exits 0.

- [ ] **Step 5: 문서 변경을 커밋한다**

```bash
rtk git add pm/hermes/README.md pm/hermes/skills/heymoa-pm/SKILL.md pm/plans/2026-07-21-slack-hermes-operations-implementation.md
rtk git commit -m "[APP-93] docs: define executable PM sync workflow"
```

### Task 2: `soma` Hermes에 Skill 배포 및 연결 검증

**Files:**
- Source: `pm/hermes/skills/heymoa-pm/SKILL.md`
- Replace: `/home/soma/.hermes/skills/heymoa-pm/SKILL.md`

**Interfaces:**
- Consumes: Task 1의 canonical Skill
- Produces: Slack Gateway가 새 규칙을 사용하는 홈서버 배포본

- [ ] **Step 1: 배포 전 로컬·원격 checksum을 기록한다**

```bash
rtk shasum -a 256 pm/hermes/skills/heymoa-pm/SKILL.md
rtk ssh swmteam 'sha256sum /home/soma/.hermes/skills/heymoa-pm/SKILL.md'
```

Expected: Task 1 변경 후 두 checksum이 다르다.

- [ ] **Step 2: Skill 한 파일만 복사하고 권한을 고정한다**

```bash
rtk scp pm/hermes/skills/heymoa-pm/SKILL.md swmteam:/home/soma/.hermes/skills/heymoa-pm/SKILL.md
rtk ssh swmteam 'chmod 600 /home/soma/.hermes/skills/heymoa-pm/SKILL.md'
```

- [ ] **Step 3: MCP 연결과 Gateway를 검증한다**

```bash
rtk ssh swmteam '/home/soma/.local/bin/hermes mcp test linear'
rtk ssh swmteam '/home/soma/.local/bin/hermes mcp test notion'
rtk ssh swmteam 'systemctl --user restart hermes-gateway'
rtk ssh swmteam 'systemctl --user is-active hermes-gateway'
```

Expected: Linear과 Notion은 `Connected`, Gateway는 `active`.

- [ ] **Step 4: 배포 checksum과 금지 범위를 확인한다**

```bash
rtk shasum -a 256 pm/hermes/skills/heymoa-pm/SKILL.md
rtk ssh swmteam 'sha256sum /home/soma/.hermes/skills/heymoa-pm/SKILL.md; grep -n "9f8dba49\|C0BJWFVE06M\|73cdba49" /home/soma/.hermes/skills/heymoa-pm/SKILL.md'
```

Expected: checksum이 같고 채널·회의록 DB·금지 페이지 ID가 모두 출력된다.

### Task 3: Linear APP-93을 현재 승인 모델에 맞춘다

**Files:**
- External update: Linear `APP-93`

**Interfaces:**
- Consumes: 승인된 설계 commit `8a2df05`, Task 2의 연결 상태
- Produces: 실제 구현 범위와 일치하는 작업 원장

- [ ] **Step 1: APP-93의 현재 description, status와 updatedAt을 다시 읽는다**

Expected: description은 Linear 승인·Calendar·Cron을 포함하고 status는 `Backlog`다.

- [ ] **Step 2: APP-93 description을 다음 내용으로 교체하고 `In Progress`로 이동한다**

```markdown
## 목표

Slack `#heymoa-pm` 요청과 사람 승인을 통해 Notion 회의록과 Linear 이슈를 중복 없이 왕복 연결한다.

## 범위

- Hermes `default` 프로필이 Notion·Linear를 직접 조회한다.
- 조회는 즉시 응답하고 쓰기는 Action ID와 Proposal ID 승인 후 실행한다.
- 회의록의 작업 후보를 기존 Linear 이슈와 먼저 연결한다.
- Linear 변경·구현 근거를 Notion 회의 준비 초안으로 제안한다.
- 성공·실패 Action과 양쪽 URL을 같은 Slack 스레드에 반환한다.

## 제외

- Calendar, Gmail, Google Drive와 Cron
- 별도 Adapter, n8n, 큐와 상태 DB
- 삭제, 권한 변경, 비밀정보와 repo 쓰기

## 근거

- 설계 commit: `8a2df05`
- 문서: `pm/designs/2026-07-22-hermes-pm-sync-workflow-design.md`

## 완료 조건

- [ ] 조회 요청이 외부 데이터를 변경하지 않는다.
- [ ] 정확한 Action과 Proposal ID 승인만 쓰기를 실행한다.
- [ ] Notion 회의록과 Linear 이슈가 서로의 URL로 연결된다.
- [ ] 동일 요청을 반복해도 중복 항목이 생기지 않는다.
- [ ] 부분 실패가 성공·실패로 분리되어 Slack에 보고된다.
```

- [ ] **Step 3: APP-93을 다시 읽어 변경값을 검증한다**

Expected: status `In Progress`; description에 `#heymoa-pm`, `8a2df05`, Calendar 제외와 5개 완료 조건이 있다.

### Task 4: 실제 Slack 왕복 워크플로우 검증

**Files:**
- External read/write: Slack `#heymoa-pm`, Linear `APP-93`, Notion `7월 22일` 회의록 `3a4dba49-1af0-8068-8e1f-feba6c3f8c1d`

**Interfaces:**
- Consumes: Task 2의 Hermes 배포본, Task 3의 APP-93
- Produces: Slack thread URL, Notion↔Linear 상호 링크와 재실행 결과

- [ ] **Step 1: 쓰기 없는 조회를 사람이 Slack에서 시작한다**

Send as a human in `#heymoa-pm`:

```text
@Hermes APP-93의 현재 상태와 완료 조건을 원본 링크와 함께 알려줘. 변경하지 마.
```

Expected: Hermes가 같은 thread에서 Linear URL과 함께 답하고 APP-93의 `updatedAt`은 바뀌지 않는다.

- [ ] **Step 2: 다음 실제 회의록으로 연결 Proposal을 요청한다**

```text
@Hermes 이 회의록의 Hermes PM 연동 작업을 기존 APP-93과 연결해줘.
https://app.notion.com/p/3a4dba491af080688e1ffeba6c3f8c1d
```

Expected: Hermes가 기존 APP-93을 먼저 찾고, Linear의 Notion 링크와 Notion의 Linear 링크를 별도 Action으로 제시한 뒤 멈춘다.

- [ ] **Step 3: 사람이 한 Action만 먼저 승인한다**

```text
승인 A1 / P-XXXX
```

Use the exact Proposal ID shown by Hermes.

Expected: A1만 실행되고 A2는 변경되지 않는다. 결과에 Action ID와 대상 URL이 있다.

- [ ] **Step 4: 남은 링크를 새 Proposal로 승인한다**

Expected: APP-93과 Notion 회의록이 서로의 URL을 가진다.

- [ ] **Step 5: 같은 요청을 반복해 멱등성을 확인한다**

Expected: Hermes가 기존 연결을 보고하고 신규 이슈나 중복 링크를 만들지 않는다.

- [ ] **Step 6: APP-93 댓글에 검증 근거를 기록한다**

Create one comment with the Slack thread permalink returned by Slack and these fixed links:

```markdown
수동 왕복 검증 완료

- Slack thread: 실행한 `#heymoa-pm` 스레드 permalink
- Notion meeting: https://app.notion.com/p/3a4dba491af080688e1ffeba6c3f8c1d
- Linear issue: https://linear.app/minswon/issue/APP-93
- 조회 무변경: 확인
- 선택 Action 실행: 확인
- 재실행 중복 없음: 확인
- 알려진 제한: 사람의 정확한 Slack 승인 필요, Cron 미사용
```

Expected: APP-93 댓글 하나에 세 원본 링크와 검증 결과가 있다.

### Task 5: 최종 검증

**Files:**
- Verify: `pm/`
- Verify: `/home/soma/.hermes/skills/heymoa-pm/SKILL.md`
- Verify: Linear `APP-93`, Slack 검증 thread, Notion 회의록

**Interfaces:**
- Consumes: Tasks 1–4의 결과
- Produces: 구현 완료 여부와 남은 수동 승인 단계

- [ ] **Step 1: 저장소 변경을 검증한다**

```bash
rtk git status --short
rtk git diff --check -- pm
rtk git log -3 --oneline
```

Expected: 의도하지 않은 `pm/` 밖 변경이 없고 APP-93 문서 커밋이 보인다.

- [ ] **Step 2: 홈서버 상태를 검증한다**

```bash
rtk ssh swmteam 'systemctl --user is-active hermes-gateway; /home/soma/.local/bin/hermes mcp list; sha256sum /home/soma/.hermes/skills/heymoa-pm/SKILL.md'
```

Expected: Gateway `active`, Linear·Notion enabled, checksum이 canonical Skill과 같다.

- [ ] **Step 3: 완료 조건을 원본에서 확인한다**

- Slack 조회 thread가 외부 데이터를 변경하지 않았다.
- 정확한 Action/Proposal 승인 전 쓰기가 없었다.
- Notion과 APP-93이 서로의 URL을 가진다.
- 반복 요청 후 신규 이슈와 중복 링크가 없다.
- Slack 결과와 APP-93 댓글에 검증 URL이 남았다.

하나라도 확인되지 않으면 완료로 표시하지 않고 실패한 단계와 실제 원본 상태를 보고한다.
