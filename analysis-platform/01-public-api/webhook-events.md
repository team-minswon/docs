# Webhook Events

Webhooks are emitted by API Server, not Worker.

## Event types

| Event | When |
| --- | --- |
| `analysis.queued` | Analysis row created |
| `analysis.running` | Worker dispatch started |
| `analysis.succeeded` | Result artifact and envelope saved |
| `analysis.failed` | Final failure recorded |
| `analysis.cancelled` | User or system cancellation recorded |

## Payload shape

```json
{
  "eventId": "uuid",
  "eventType": "analysis.succeeded",
  "analysisId": "uuid",
  "organizationId": 1,
  "createdAt": "2026-07-01T12:00:30Z",
  "data": {
    "status": "succeeded",
    "resultSchemaVersion": "realillust.analysis_result.v1"
  }
}
```

## Delivery

- Sign each event body.
- Retry transient failures with backoff.
- Do not include presigned URLs in webhook payloads.
- Clients call the download URL endpoint when they need artifacts.
