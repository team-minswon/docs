# Error Model

All public errors use one envelope.

```json
{
  "error": {
    "code": "analysis_not_found",
    "message": "Analysis was not found.",
    "retryable": false,
    "details": {}
  }
}
```

## Public codes

| Code | HTTP | Retryable |
| --- | --- | --- |
| `invalid_request` | 400 | false |
| `unsupported_content_type` | 415 | false |
| `payload_too_large` | 413 | false |
| `analysis_not_found` | 404 | false |
| `idempotency_conflict` | 409 | false |
| `rate_limited` | 429 | true |
| `quota_exceeded` | 402 | false |
| `worker_unavailable` | 503 | true |
| `analysis_failed` | 500 | depends on failure class |

## Safety rule

Error messages must describe system behavior only. They must not make final claims about image origin or creator conduct.
