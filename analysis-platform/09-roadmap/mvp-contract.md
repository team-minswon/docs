# MVP Contract

MVP locks the contracts before full implementation.

## Required

- `/v1/analysis-assets/upload-url`
- `/v1/analyses`
- `/v1/analyses/{analysisId}`
- artifact download URL endpoint
- server-owned `analysis_jobs`
- internal `POST /analyses`
- internal worker callback
- `analysis_result.v1`
- artifact registry rows
- minimal worker result fields: `imageInfo`, `metadata`, `ai`, `mask`, and `topRegions`
- optional `localPixelMap` and crop artifact IDs referenced by id when declared

## Not required

- Long-running GPU queue
- Paid external analysis providers
- Automatic enforcement action
- Full reviewer workflow UI
- Global family classifier, fusion policy engine, and pipeline registry
