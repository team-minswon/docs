# APP-288 Contract and Product Documentation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Mirror the generated APP-288 server contract and document one four-state lifecycle and time model for product, server, and web.

**Architecture:** The server-generated OpenAPI remains canonical. Docs preserve internal paths; the web derivative removes `/internal/**`. Product docs describe transcription start/stop as the only pause/resume commands and existing note-topic events as REST invalidation signals.

**Tech Stack:** Markdown, OpenAPI 3 YAML, AsyncAPI YAML.

## Global Constraints

- Do not edit historical APP-120/APP-218 decision records.
- Do not invent pause/resume REST paths or a `meeting.paused` event.
- Preserve the docs AsyncAPI SSE sections when syncing server STOMP sections.
- Keep READY-null and cumulative active-session time semantics explicit.

---

### Task 1: Mirror generated contracts

**Files:**
- Replace: `develop/MVP1/contracts/openapi3-server.yml`
- Update only missing current topic definitions: `develop/MVP1/contracts/asyncapi-web-server.yml`
- Modify: `develop/MVP1/contracts/README.md`, `develop/MVP1/contracts/INDEX.md`

- [ ] Generate server OpenAPI and compare operation/schema counts.
- [ ] Copy the generated server OpenAPI without manual schema edits.
- [ ] Preserve SSE while bringing the already-existing server note topic mirror current.
- [ ] Validate both YAML contracts.
- [ ] Commit `[APP-288] 회의 생명주기 계약 미러 갱신`.

### Task 2: Update product lifecycle and screens

**Files:**
- Modify: `pm/2-product/domain-model.md`
- Modify: `pm/2-product/functional-requirements.md`
- Modify: `pm/3-screens/workspace-shell.md`
- Modify: `pm/3-screens/note-detail.md`
- Modify: `pm/3-screens/user-flows.md`
- Modify: `pm/3-screens/chatbots.md`
- Modify: `pm/4-user-stories/e2-recording-transcription.md`
- Modify: `pm/4-user-stories/e3-summary-archive.md`
- Modify: `pm/4-user-stories/e4-shared-chatbot.md`

- [ ] Document create, direct end, pause/end, repeated resume/pause, and final end scenarios.
- [ ] Separate absolute first start from cumulative active recording time.
- [ ] Specify list/full/side labels and starter/viewer actions.
- [ ] Specify PAUSED chat history readable and composer locked.
- [ ] Commit `[APP-288] 회의 상태와 시간 제품 문서 정합화`.

### Task 3: Update interface ownership and registry

**Files:**
- Modify: `develop/MVP1/interfaces/server-web.md`
- Modify: `develop/MVP1/interfaces/api-registry.md`
- Modify: `develop/MVP1/contracts/agent-chat-flow.md`

- [ ] Record list/detail timing snapshots and server-authoritative status.
- [ ] Record existing recording events as invalidate-only signals.
- [ ] Update contract SHAs/counts after server and web contract commits exist.
- [ ] Run link/contract consistency checks used by this repository.
- [ ] Commit `[APP-288] server web 회의 상태 경계 확정`.
