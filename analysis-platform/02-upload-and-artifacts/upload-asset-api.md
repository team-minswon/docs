# Upload Asset API

## Contract

`POST /v1/analysis-assets/upload-url` creates an input artifact row and returns a short-lived upload URL.

Request:

```json
{
  "fileName": "submission.png",
  "contentType": "image/png",
  "contentLength": 1234567
}
```

Response:

```json
{
  "assetId": "uuid",
  "artifactId": "uuid",
  "uploadUrl": "https://storage.example/upload",
  "method": "PUT",
  "headers": {
    "Content-Type": "image/png"
  },
  "expiresAt": "2026-07-01T12:15:00Z"
}
```

## Validation

- Allowed content types: PNG, JPEG, WebP.
- Server validates declared size before issuing URL.
- Server validates completed object size and checksum when creating an analysis.
