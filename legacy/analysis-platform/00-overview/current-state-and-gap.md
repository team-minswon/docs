# Current State And Gap

This page tracks the served worker implementation against the larger platform target.

## Current worker state

- The worker exposes `GET /health`, `GET /livez`, `GET /readyz`, and internal `POST /analyses`.
- `POST /analyses` accepts flat JSON with `analysisId`, `organizationId`, `input`, required `outputs.result`, optional output slots, and optional `options`.
- Input reads support `file://`, local paths, HTTP, and HTTPS. Output writes support `file://`, local paths, and HTTP(S) `PUT`.
- The result is `realillust.analysis_result.v1` with only `schemaVersion`, `analysisId`, `imageInfo`, `metadata`, `ai`, `mask`, and `topRegions`.
- Declared artifact slots are side effects. The result JSON does not include an artifact catalog and never stores read/write URLs.
- Metadata summaries run for every analysis. Optional `rawMetadata` and `workflowJson` artifacts are redacted before write.
- AniXplore local detection runs through the detector facade. Detector exceptions become `ai.status="failed"` with an empty mask and regions; request, fetch, decode, and artifact-write failures remain structured worker errors.
- `globalScores` can be written as a skipped artifact when declared. API-server policy, global family inference, fusion, queues, callbacks, registry rows, and public endpoints are outside the worker repo.

## Target state

- Public clients upload images through API Server-issued object storage URLs.
- New public API paths use `/v1/analyses`.
- API Server owns state, quota, registry rows, and presigned URL issuance.
- Worker receives only scoped read/write URLs through `POST /analyses`.
- Worker returns or writes `realillust.analysis_result.v1`; API Server persists and may later enrich public views.

## Gap list

| Area | Current | Target |
| --- | --- | --- |
| Public upload | not implemented in worker | upload URL, then create analysis |
| Artifact tracking | declared worker output slots only | API Server `analysis_artifacts` registry |
| Result schema | minimal `analysis_result.v1` | stable worker schema plus server-owned public status/artifact wrapper |
| Module split | metadata summary, skipped global artifact, local detector facade | API Server policy/fusion and optional future global classifier |
| Storage credential | short-lived URLs only | API Server only |
| Cleanup | not implemented in worker | scheduler keyed by `expiresAt` |
