# Access Control

## Public API

Access is scoped by organization membership or API key ownership.

## Artifact download

Clients request download URLs through API Server. API Server checks organization access before issuing each URL.

## Worker

Worker is internal-only. It trusts API Server dispatch identity, not public callers.
Worker request URLs are capabilities scoped to one input or output slot. Compromise impact is bounded by URL lifetime and slot scope, so URL values must be kept out of result JSON, public responses, logs, and webhooks.
