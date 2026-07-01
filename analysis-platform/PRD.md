# RealIllust Analysis Platform PRD

## Product goal

RealIllust Analysis Platform is an image analysis evidence platform for operator review. It accepts customer-submitted image assets, runs server-owned asynchronous analysis jobs through the FastAPI AniXplore worker, stores structured artifacts, and returns review-safe evidence through the public API and webhooks.

The platform does not accuse an image, reject user content, or make a final AI-use determination. It produces model signals, metadata findings, local review regions, caveats, and artifact references that help a reviewer decide what to inspect.

## Users

| User | Need |
| --- | --- |
| API customer | Submit image assets, receive `analysisId`, poll status, receive webhooks, fetch artifacts through short-lived download URLs. |
| Platform operator | Observe queues, retries, model versions, cost, failures, retention, and webhook delivery. |
| Reviewer | Inspect evidence packs, local regions, metadata caveats, and source artifacts without finality language. |
| Internal ops | Debug failed jobs, replay safe callbacks, clean expired artifacts, and verify safety invariants. |

## Non-goals

- Automatic rejection or enforcement.
- Final AI accusation in API, report, webhook, or UI fields.
- Treating metadata absence as evidence.
- Paid external detector dependency for MVP.
- Worker-owned database state, quota state, webhook delivery, or cleanup lifecycle.
- Worker exposure of presigned URLs, upload URLs, tokens, or storage credentials.

## Source documents

This PRD is the top-level product contract. Detail documents below are subordinate contracts:

- [Terminology and safety policy](00-overview/terminology-and-safety-policy.md)
- [Public analysis API](01-public-api/public-analysis-api.md)
- [Upload asset API](02-upload-and-artifacts/upload-asset-api.md)
- [Artifact registry](02-upload-and-artifacts/artifact-registry.md)
- [Artifact kind catalog](02-upload-and-artifacts/artifact-kind-catalog.md)
- [Internal worker request](03-worker-api/internal-worker-request.md)
- [Internal worker result](03-worker-api/internal-worker-result.md)
- [Callback vs async dispatch](03-worker-api/callback-vs-sync-dispatch.md)
- [Fusion and evidence pack](04-module-contracts/fusion-and-evidence-pack.md)
- [Scheduler lifecycle](08-operations/scheduler-lifecycle.md)
- [Failure, retry, cleanup](08-operations/failure-retry-cleanup.md)
- [MVP contract](09-roadmap/mvp-contract.md)
- [Phase plan](09-roadmap/phase-plan.md)

The current async lifecycle reference is [developer API ordered flow](../architecture/개발자-API-순서별-흐름도.md).

## End-to-end lifecycle

1. Customer requests an upload URL from `POST /v1/analysis-assets/upload-url`.
2. API Server creates `analysis_assets` and an `inputOriginal` artifact reservation.
3. Customer uploads the image to object storage through the server-issued URL.
4. Customer creates an analysis with `POST /v1/analyses`.
5. API Server authenticates, checks idempotency, rate limit, and quota, then reserves quota.
6. API Server creates the `analyses` row and `analysis_jobs` row in one transaction.
7. API Server returns `202 Accepted` with `analysisId` without waiting for model inference.
8. Scheduler claims a pending `analysis_jobs` row and dispatches work to the FastAPI AniXplore worker.
9. Worker downloads input through scoped `readUrl`, runs the pipeline, and writes declared artifacts through scoped `writeUrl` values.
10. Worker callbacks API Server with `realillust.analysis_result.v1` or a structured failure.
11. API Server persists result state, commits or releases quota according to policy, and creates webhook events.
12. Webhook scheduler signs and delivers customer webhooks.
13. Public source of truth remains `GET /v1/analyses/{analysisId}`.

## Public API contract

### Create upload URL

```http
POST /v1/analysis-assets/upload-url
```

Creates a pending asset and returns a short-lived upload URL. Public clients upload image bytes to object storage, not to `POST /v1/analyses`.

### Create analysis

```http
POST /v1/analyses
Idempotency-Key: <customer-key>
```

Returns:

```http
202 Accepted
```

```json
{
  "analysisId": "uuid",
  "status": "queued",
  "createdAt": "2026-07-01T12:00:05Z"
}
```

The response means the job was accepted and queued. It does not contain inference results.

### Get analysis

```http
GET /v1/analyses/{analysisId}
```

This is the public source of truth for status, result, and artifact references. It returns artifact IDs and metadata only; clients request short-lived download URLs separately.

### Webhooks

Webhook events are emitted by API Server only. Worker never sends customer webhooks.

Minimum events:

- `analysis.queued`
- `analysis.running`
- `analysis.succeeded`
- `analysis.failed`
- `analysis.cancelled`

Webhook payloads include status and schema metadata, not presigned URLs.

## Server-owned responsibilities

API Server owns:

- API key authentication.
- Idempotency response storage.
- Rate limit checks.
- Quota reservation, commit, and release.
- `analyses`, `analysis_jobs`, `analysis_assets`, `analysis_artifacts`, and `analysis_results` state.
- Scoped upload, read, write, and download URL issuance.
- Result persistence.
- Cleanup and retention.
- Webhook event and delivery lifecycle.

Worker owns only computation and declared artifact writes.

## Internal worker API

Scheduler dispatches a claimed job to Worker:

```http
POST /analyses
```

The request contains:

- `analysisId`
- organization context
- input `artifactId` and scoped `readUrl`
- declared output artifact slots with scoped `writeUrl`
- pipeline options such as `topK` and `pipelineVersion`

Rules:

- Worker treats URLs as secrets.
- Worker never echoes URLs in callback, result JSON, logs, webhooks, or reports.
- Worker writes only to declared artifact slots.
- Missing optional output slots only skip that artifact side effect.

## Worker callback contract

Worker callbacks API Server after completion:

```http
POST /internal/v1/analyses/{analysisId}/result
```

Success body:

```json
{
  "status": "succeeded",
  "result": {
    "schemaVersion": "realillust.analysis_result.v1",
    "analysisId": "uuid"
  }
}
```

Failure body:

```json
{
  "status": "failed",
  "error": {
    "code": "image_decode_failed",
    "message": "Input image could not be decoded.",
    "retryable": false,
    "module": "preprocess"
  }
}
```

API Server validates the callback, persists status and payload, updates job lifecycle, and emits webhook events.

## AniXplore worker pipeline

Current worker order:

1. Preprocess and decode image.
2. Extract metadata and workflow signals.
3. Optionally write redacted metadata artifacts.
4. Run the detector facade.
5. Optionally write local visual artifacts.
6. Write the required result artifact.
7. Return `realillust.analysis_result.v1`.

The local detector can write dense uint8 probabilities as the `localPixelMap` artifact when declared. The compact JSON result stores a thresholded RLE mask plus top region summaries so API responses stay small. Detector exceptions are soft failures represented by `ai.status="failed"` with empty mask data.

## Result envelope

The current worker result envelope is intentionally minimal:

- `imageInfo`
- `metadata`
- `ai`
- `mask`
- `topRegions`

RealIllust safety language remains review-only.

Minimum envelope:

```json
{
  "schemaVersion": "realillust.analysis_result.v1",
  "analysisId": "uuid",
  "imageInfo": {
    "width": 1536,
    "height": 1536,
    "contentType": "image/png"
  },
  "metadata": {
    "tier": "UNKNOWN",
    "workflow": {
      "tool": "unknown",
      "nodeCount": 0,
      "modelHints": [],
      "promptFieldsPresent": false
    },
    "camera": {
      "exifPresent": false
    },
    "software": [],
    "c2pa": {
      "status": "not_checked"
    }
  },
  "ai": {
    "status": "succeeded",
    "modelId": "anixplore:checkpoint-29.pth",
    "probability": 0.62
  },
  "mask": {
    "type": "thresholded_score_mask",
    "encoding": "rle",
    "width": 1536,
    "height": 1536,
    "threshold": 0.5,
    "starts": [1024, 2048],
    "lengths": [12, 9],
    "localPixelMapArtifactId": "uuid"
  },
  "topRegions": [
    {
      "regionId": "top_001",
      "box": {"x": 120, "y": 80, "width": 64, "height": 52},
      "score": 0.71,
      "cropArtifactId": "uuid"
    }
  ]
}
```

`ai.probability` is a model signal for review priority. It is not a product accusation.

## Artifact model

Required worker artifact kind:

- `result`

Optional worker artifact kinds:

- `rawMetadata`
- `workflowJson`
- `globalScores` as skipped until a global model exists
- `localPixelMap`
- `heatmap`
- `overlay`
- `crop`

Platform/server artifact kinds:

- `inputOriginal`

`localPixelMap` stores dense local probabilities. JSON result fields reference artifact IDs, never URLs.

## Future policy and fusion

API Server may later derive a public evidence pack from the worker result, artifact registry, and policy modules:

```json
{
  "reviewBand": "review_suggested",
  "recommendedOperatorAction": "review_artifacts",
  "safety": {
    "autoReject": false,
    "claimPolicy": "operator_review_evidence_only",
    "metadataAbsenceIsEvidence": false,
    "localRegionIsProof": false
  }
}
```

This policy block is not current worker output.

## Safety and claim policy

API-server policy output includes:

```json
{
  "safety": {
    "autoReject": false,
    "claimPolicy": "operator_review_evidence_only",
    "metadataAbsenceIsEvidence": false,
    "localRegionIsProof": false
  }
}
```

Allowed framing:

- review signal
- evidence pack
- local review candidate
- caveat
- uncertainty
- operator action

Forbidden framing in result, report, webhook, and UI fields:

- automatic rejection
- final origin accusation
- metadata absence as proof
- local region as proof
- enforcement decision by Worker

## Failure, retry, timeout, cleanup

Retryable failures:

- input fetch timeout
- artifact write timeout
- Worker unavailable
- model temporarily unavailable
- webhook delivery transient failure

Non-retryable failures:

- unsupported content type
- image decode failure
- invalid worker request
- quota or authorization failure

Timeout policy:

- Scheduler may retry dispatch while job attempts remain.
- Worker timeout returns structured failure or lets scheduler reclaim the job after lease expiry.
- API Server is the only component that marks an analysis final.

Cleanup policy:

- Expired artifacts transition through cleanup states.
- Partial artifacts from failed jobs are retained or deleted by retention policy.
- Presigned URLs expire independently and are never persisted in result JSON.

## MVP acceptance criteria

- `POST /v1/analyses` returns `202 Accepted` with `analysisId` and does not wait for inference.
- API Server creates an `analysis_jobs` row for each accepted analysis.
- Worker callback can mark analysis `succeeded` or `failed`.
- Result validates as `realillust.analysis_result.v1`.
- RLE mask can round-trip to a binary mask with dimensions from `mask.width` and `mask.height`.
- `localPixelMap` artifact is referenced by `artifactId`, not URL.
- Worker result contains no enforcement decision.
- Metadata absence is never represented as evidence.
- Worker does not send customer webhooks.
- Result and webhook payloads contain no presigned URLs.
- Result and report fields avoid finality language.

## Phased roadmap

| Phase | Scope |
| --- | --- |
| 0 | Lock PRD, schema names, safety language, minimal worker result envelope, artifact kinds. |
| 1 | Implement upload URL flow and server artifact registry. |
| 2 | Implement server-owned `analysis_jobs`, scheduler dispatch, and worker callback. |
| 3 | Implement FastAPI AniXplore worker pipeline with scoped URL IO. |
| 4 | Implement public result views, global/fusion policy, and artifact download flow. |
| 5 | Implement webhook delivery, cleanup scheduler, observability, and rollout controls. |
