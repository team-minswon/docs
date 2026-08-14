# Spring Diarization and Neo4j Aura Design

## Goal

Rebuild `계획/` around three fixed decisions:

- use the managed pyannote.ai API rather than a self-hosted model;
- run diarization orchestration inside the existing `spring-api` ECS tasks;
- keep RDS as the product and revision source of truth while using Neo4j Aura as the required graph projection and graph-query store.

The rebuild also removes SQS where a durable RDS job claimed by the same Spring application is sufficient.

## Architecture decisions

### Runtime boundaries

- `spring-realtime` continues to own audio WebSocket connections, Soniox streaming, immutable S3 audio chunks, reconnect fencing, and SSE delivery.
- `spring-api` owns REST requests, RDS state transitions, final audio assembly, pyannote.ai submission, pyannote webhook handling, result alignment, review, confirmation, and Aura projection.
- AI orchestration remains a separate runtime because it owns long-running LLM work and streaming chat.
- There is no diarization worker service, Python runtime, pyannote container image, or pyannote deployment pipeline.

The same `spring-api` ECS tasks serve REST and background work. REST request threads never execute ffmpeg, poll pyannote, or wait for SQS. Background work uses a bounded executor with diarization concurrency `1` per task initially. The limit is a calibration knob and may increase only after API latency, task CPU/memory, temporary disk, and pyannote rate limits are measured.

### Diarization timing

Run diarization once after the meeting closes. Remove periodic in-meeting window diarization because its results are not shown during the meeting and the same API tasks must also protect REST latency.

`spring-realtime` uploads independently decodable immutable chunks. When both the STT terminal and audio terminal fences close, `spring-api` freezes the verified manifest and creates one RDS diarization job in the same transaction that advances the meeting to `FINAL_DIARIZATION`.

### RDS job queue

`spring-api` claims due jobs with `FOR UPDATE SKIP LOCKED`, a short lease, `attempt_count`, and `next_attempt_at`. The database row is both workflow state and durable work record; an additional SQS copy would add a second state machine without crossing a runtime boundary.

The job states are:

```text
PENDING -> ASSEMBLING -> SUBMITTING -> SUBMITTED -> SUCCEEDED
                                      |              |
                                      v              v
                                    RETRYABLE       FAILED
```

- The claimant assembles a single final audio object from the frozen manifest with bounded ffmpeg execution and uploads it to S3.
- It submits a short-lived presigned GET URL and a signed webhook URL containing an opaque local `runId` to pyannote.ai.
- It stores the returned `jobId`, then releases the lease. It does not hold a queue message or thread while pyannote runs.
- The webhook verifies `X-Signature`, `X-Request-Timestamp`, raw-body HMAC, and timestamp freshness before accepting the payload.
- A reconciler checks overdue `SUBMITTED` jobs through `GET /v1/jobs/{jobId}` because pyannote job results expire after 24 hours.
- `runId + manifestHash` is the local idempotency key. A late or duplicate result cannot replace a newer run or a reviewed revision.

pyannote.ai does not document a submission idempotency key. A timeout after the vendor accepted a request but before `jobId` was stored can therefore create a duplicate billable job. The webhook `runId` correlation and RDS state guard prevent duplicate product data, but cannot guarantee duplicate-charge elimination.

## SQS decision matrix

Keep SQS only where work crosses a runtime boundary and must survive producer, consumer, or downstream outages.

| Flow | Decision | Reason |
|---|---|---|
| `stt_final.ingest` | Keep `transcript-ingest.fifo` | `spring-realtime` hands durable ordered final tokens to `spring-api`; RDS/API outages must not lose accepted finals. |
| `diarization.final` | Remove SQS | Producer and consumer are both `spring-api`; the transactional RDS job is sufficient. |
| `diarization.window` | Remove flow | Periodic hidden-window work is removed. |
| `meeting.agent-tick` | Remove SQS | A tick is explicitly skippable. Use a bounded internal request to the AI orchestrator and discard stale results; durable queueing adds no product guarantee. |
| `analysis.finalize` | Keep SQS Standard + DLQ | Durable work crosses from `spring-api` to the AI orchestrator and may outlive a request. |
| `kb.publish` | Keep SQS for embedding/search work only | Durable projection crosses from `spring-api` to the AI orchestrator. Aura projection is not on this queue. |
| `graph.publish` / `aura.project` | Remove SQS | Aura projection is performed by `spring-api`; use a transactional RDS projection job. |
| pre-meeting draft and notification | Keep Scheduler -> SQS | EventBridge Scheduler needs a durable target and the AI orchestrator is a separate consumer. |
| attachment processing | Keep SQS when handled by AI | The producer and consumer are separate runtimes and burst isolation is useful. |
| future email | Keep only if introduced | Notification delivery would cross to a separate consumer/SES and requires retry. It is not in the current required path. |

## End-to-end flows

### Meeting close and diarization

```mermaid
flowchart TD
    RT["spring-realtime"] -->|"immutable chunks"| S3[("S3")]
    RT -->|"STT terminal via ingest FIFO"| API["spring-api"]
    RT -->|"audio terminal"| API
    API -->|"freeze manifest + create job"| RDS[("RDS")]
    RDS -->|"SKIP LOCKED claim"| API
    API -->|"assemble final audio"| S3
    API -->|"presigned URL + webhook + runId"| PYA["pyannote.ai"]
    PYA -->|"signed terminal webhook"| API
    API -->|"align turns + idempotent result"| RDS
    RDS --> Review["REVIEW_READY"]
```

If final-token ordinals or audio chunks are missing, the meeting closes as incomplete and preserves explicit gaps. The plan does not claim that SQS can recover a Soniox final lost before the realtime process successfully enqueues it. S3 audio remains the recovery source; an automatic STT recovery job is outside this rebuild unless a concrete STT replay provider is selected.

### Confirmation and Aura projection

```mermaid
flowchart LR
    Confirm["user CONFIRMED"] -->|"snapshot + projection job transaction"| RDS[("RDS source of truth")]
    RDS -->|"SKIP LOCKED claim"| API["spring-api"]
    API -->|"revision-scoped MERGE"| Aura[("Neo4j Aura")]
    Aura -->|"activate revision"| API
    API -->|"projection READY"| RDS
```

Aura stores canonical node IDs, relation types, evidence IDs, and published revision IDs. It does not become the owner of meeting lifecycle or editable review data. The projector builds a complete revision-scoped subgraph before switching the active revision. Canonical IDs have uniqueness constraints, and every write is safe to repeat.

Aura is required for graph features, not for preserving confirmed product data. During an Aura outage, confirmation remains durable in RDS, graph status is `PENDING` or `FAILED`, graph queries report temporary unavailability, and the RDS job retries. There is no fallback graph query against RDS because Aura is now the selected graph database.

Neo4j managed transaction callbacks may be retried. They contain Cypher only and never call S3, pyannote, an LLM, or another external service.

## Failure handling

| Failure | Result | Recovery |
|---|---|---|
| API task dies while assembling audio | Leased RDS job expires | Another API task reclaims the job; S3 output key and manifest hash are idempotent. |
| pyannote submission returns an error | Job stays retryable | Respect `Retry-After`, apply bounded backoff, and surface terminal failure. |
| API dies after vendor acceptance | Local state may remain `SUBMITTING` | Webhook `runId` can correlate the result; reconciler handles stored `jobId`; an ambiguous timeout may cause duplicate vendor work. |
| webhook is forged or replayed | No state change | Reject invalid HMAC or stale timestamp; terminal-state guard makes duplicates no-op. |
| webhook is missing | Job remains `SUBMITTED` | Reconciler retrieves status before the 24-hour result expiry. |
| ffmpeg exhausts CPU, memory, disk, or time | REST must remain healthy | Bounded executor, concurrency `1`, process timeout, temporary-disk ceiling, and task metrics. |
| Aura is unavailable | Confirmed data remains in RDS; graph unavailable | RDS projection job retries; graph status exposes `PENDING`/`FAILED`. |
| Aura write is retried | No duplicate graph | Uniqueness constraints, revision-scoped `MERGE`, and active-revision switch. |

## Documentation rebuild scope

Update the canonical plan, README, interactive explanation data, generated Draw.io SVGs, pipeline/observability labels, and plan contract checks so they consistently express:

- no separate diarization service or Python deployment;
- final-only pyannote.ai orchestration in `spring-api`;
- RDS jobs instead of SQS for same-application diarization and Aura projection;
- a reduced, explicitly justified SQS inventory;
- Neo4j Aura as the required confirmed graph projection and graph query store;
- RDS as the source of truth and no RDS graph-query fallback;
- webhook verification, reconciliation, rate limiting, resource isolation, and the known ambiguous-submission cost risk.

Remove the completed one-off `계획/오디오-저장-pyannote-재구성-계획.md` if its old worker/window instructions would otherwise remain a competing source of truth. Keep `계획/01-중간-단계-아키텍처.md` as the canonical architecture document.

## Validation

- Contract assertions reject `diarization-worker`, Python/pyannote images, periodic diarization windows, optional/future Aura, diarization SQS, and Aura SQS.
- Contract assertions require Spring-owned RDS jobs, final-only pyannote submission, signed webhook handling, reconciliation, required Aura projection, and the retained SQS flows with reasons.
- Generated SVGs retain valid embedded draw.io XML and match the revised component and deployment boundaries.
- Docusaurus build and existing plan visual checks pass.
- Repository search finds no stale architectural claim in `계획/` or copied `site/static/계획/`.

## References

- [pyannote.ai diarization workflow](https://docs.pyannote.ai/tutorials/how-to-diarize-audio)
- [pyannote.ai webhook verification](https://docs.pyannote.ai/webhooks/verifying-webhooks)
- [pyannote.ai rate limits](https://docs.pyannote.ai/ratelimits)
- [Neo4j Java driver transactions](https://neo4j.com/docs/java-manual/current/transactions/)
