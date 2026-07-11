# Worker Error Contract

Worker errors are mapped by API Server to public errors.

## Worker error response

```json
{
  "error": {
    "code": "image_decode_failed",
    "message": "Input image could not be decoded.",
    "retryable": false,
    "module": "preprocess",
    "details": {}
  }
}
```

## Codes

| Code | Retryable |
| --- | --- |
| `invalid_worker_request` | false |
| `input_fetch_failed` | true |
| `unsupported_content_type` | false |
| `image_decode_failed` | false |
| `artifact_write_failed` | true |

## Safety rule

Errors describe processing failures only. They do not assert image origin.

Detector exceptions are not worker errors in the current implementation. They are represented in a successful result as `ai.status="failed"` with empty mask data.
