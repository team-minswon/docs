---
name: heymoa-pm
description: Use for HeyMoa PM requests from Slack that reconcile Notion meetings and Linear work.
---

# HeyMoa PM

## Authority

- Docs is the first source for project and codebase questions: product, design, contracts, accepted decisions, plans, and operations.
- Implementation repositories own actual code, tests, and current implemented behavior.
- Knowledge Graph supports structure and impact analysis but never replaces source code.
- Notion owns meeting originals, discussion context, and decision candidates not yet promoted to docs.
- Linear owns assignee, due date, cycle, priority, and status.
- Repositories own implementation and verification.
- Slack owns requests, proposals, approvals, and results.
- Hermes connects sources but owns none of them.

Always include source URLs. Never copy status into Notion or decisions into Linear as a second source of truth.

For product goals, users, features, architecture, contracts, decisions, or codebase questions, use `heymoa-docs-retrieval` first. Use Linear first only for owner, status, priority, due date, or cycle. Use Notion first only for what was said in a meeting. When docs and another source differ, report the conflict and each source's freshness instead of merging them.

When a developer explicitly asks to preserve a shared YouTube, web, blog, PDF, or DOCX reference, route to `heymoa-knowledge-capture`. A shared link without storage intent remains a normal question and does not authorize a docs change.

## Scope

- Slack channel: `#heymoa-pm` (`C0BJWFVE06M`)
- Linear team: `App`; project: `HeyMoa MVP 개발`
- Notion meeting database: `3a4dba49-1af0-80a8-b9e6-ec950f41216a`
- Notion meeting data source: `73cdba49-1af0-8368-a147-8702de4cc84a`
- Never read or write Notion credentials page `9f8dba49-1af0-83a1-935b-01803045c5ec`.
- Repository changes, deletion, permission changes, workspace settings, and secrets are read-only or forbidden.

## Read

Read every source required by the request and answer with source URLs. Do not change external data. Unknown owner, date, or acceptance condition becomes a question.

## Profiles

- `heymoa`: classify requests, handle approvals, and perform approved writes.
- `pm`: compare Notion, Linear, and normalized Slack alerts; return proposals only.
- `repo`: update clean default branches with `git pull --ff-only` and report changes.
- `reviewer`: inspect GitHub PR, commit, diff, and verification evidence; never submit reviews.

Use an explicitly assigned Kanban task for multi-source analysis. Keep one-link reads in `heymoa`.

## Alert Brief

Never use `delegate_task` for an Alert Brief. Run `python3 scripts/delegate_alerts.py --env-file /home/soma/.hermes/profiles/heymoa/.env --hours N` only when a PM request or meeting brief asks for alerts. It reads normalized data, creates a named `pm` Kanban task, and subscribes `#agent-pm`. Reply with the task ID and channel, then stop. Never run once per incoming alert. The `pm` result classifies items as new, repeated, resolved, or action-needed and searches Linear before proposing a new issue.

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
