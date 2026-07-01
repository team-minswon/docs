# Callback Vs Async Dispatch

## MVP

API Server creates `analysis_jobs` and returns `202 Accepted` to the public client before model inference starts.

```text
API Server -> analysis_jobs -> Scheduler -> POST /analyses -> Worker
Worker -> POST /internal/v1/analyses/{analysisId}/result -> API Server
```

This matches the public contract: `GET /v1/analyses/{analysisId}` is the source of truth, and webhooks are delivered by API Server after callback persistence.

## Contract stability

The worker request and result envelope stay stable if a bounded local deployment temporarily invokes the worker inline. Lifecycle ownership remains with API Server, not Worker.
