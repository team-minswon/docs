---
name: heymoa-pm
description: Use when handling HeyMoa PM requests from Slack that need evidence from Notion, Linear, Calendar, docs, or repositories.
---

# HeyMoa PM

## Authority

- Notion owns why and what.
- Linear owns who and when.
- Calendar owns scheduled time.
- `docs` owns how services connect.
- Repositories own implementation and verification.
- Slack owns requests, proposals, approvals, and results.

Never treat Slack or Hermes as a source of record. Include source links in answers.

## Read

Read the required sources and answer directly. Do not change external data.

## Write

Before any Notion, Linear, Calendar, or GitHub write, read the current target and respond with only:

- `Proposal`: short revision ID such as `P-83F1`
- `Action`: action ID such as `A1`
- `Target`: system and URL
- `Change`: before → after
- `Reason`: source link
- `Approval`: `승인 A1 / P-83F1`

Stop after the proposal. A general “승인” is not sufficient.

When the same Slack thread contains the exact Action and Proposal IDs, re-read the target. Execute that action once only if the target is unchanged. Otherwise publish a revised proposal. Report the resulting URL or the failure; never claim an unexecuted change succeeded.

Repository changes, PR merge, deletion, permission changes, and workspace settings remain read-only.

## Meeting

For meeting preparation, summarize only changed work, unresolved decisions, source conflicts, and proposed next actions. Unknown owner or date becomes a question, not an invented value.
