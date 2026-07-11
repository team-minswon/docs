# Public Analysis API

Public API clients never send the image file to the analysis creation endpoint. They first upload to object storage with an API Server-issued URL, then create an analysis from the uploaded asset.

## Endpoints

```http
POST /v1/analysis-assets/upload-url
POST /v1/analyses
GET  /v1/analyses/{analysisId}
GET  /v1/analyses/{analysisId}/artifacts/{artifactId}/download-url
```

## Create upload URL

```json
{
  "fileName": "submission.png",
  "contentType": "image/png",
  "contentLength": 1234567,
  "sha256": "optional-hex"
}
```

Response:

```json
{
  "assetId": "uuid",
  "artifactId": "uuid",
  "uploadUrl": "https://storage.example/upload",
  "expiresAt": "2026-07-01T12:15:00Z"
}
```

## Create analysis

```json
{
  "assetId": "uuid",
  "options": {
    "topK": 3,
    "pipelineVersion": "analysis-v1"
  },
  "webhookUrl": "https://client.example/hooks/realillust"
}
```

Response:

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

## Get analysis

```json
{
  "analysisId": "uuid",
  "status": "succeeded",
  "result": {
    "schemaVersion": "realillust.analysis_result.v1",
    "analysisId": "uuid",
    "imageInfo": {
      "width": 1536,
      "height": 1536,
      "contentType": "image/png"
    },
    "metadata": {
      "tier": "UNKNOWN"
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
      "starts": [1024],
      "lengths": [12],
      "localPixelMapArtifactId": "uuid"
    },
    "topRegions": []
  },
  "artifacts": [
    {
      "artifactId": "uuid",
      "kind": "localPixelMap",
      "contentType": "application/octet-stream",
      "status": "completed"
    }
  ],
  "updatedAt": "2026-07-01T12:00:30Z"
}
```

The public response wrapper may include artifact registry rows, but the worker result itself does not contain an artifact catalog, presigned URLs, or policy decisions.

## Download URL

```json
{
  "artifactId": "uuid",
  "downloadUrl": "https://storage.example/download",
  "expiresAt": "2026-07-01T12:10:00Z"
}
```
