# Idempotency, Rate Limit, Quota

## Idempotency

`POST /v1/analyses` accepts `Idempotency-Key`.

- Key scope: organization plus request route.
- Recommended TTL: 24 hours.
- Same key and same body returns the first `analysisId`.
- Same key with a materially different body returns `409 idempotency_conflict`.

## Rate limit

Rate limit applies before object storage work is scheduled.

```http
X-RateLimit-Limit: 60
X-RateLimit-Remaining: 42
X-RateLimit-Reset: 1782897600
```

## Quota

Quota is counted when an analysis is created. Failed analyses can be credited back by server policy, but the worker does not decide billing or quota.

Quota dimensions:

- analyses per month
- input bytes per month
- output artifact bytes retained
- concurrent running analyses

## Worker behavior

Worker receives only accepted analysis jobs. It does not enforce API key quota and does not know customer billing data.
