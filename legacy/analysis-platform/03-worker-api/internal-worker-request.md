# Internal Worker Request

API Server dispatches analysis jobs to Worker with `POST /analyses`.

```json
{
  "analysisId": "uuid",
  "organizationId": 1,
  "input": {
    "artifactId": "uuid",
    "readUrl": "https://storage.example/read",
    "contentType": "image/png"
  },
  "outputs": {
    "rawMetadata": {
      "artifactId": "uuid",
      "writeUrl": "https://storage.example/write/raw_metadata"
    },
    "workflowJson": {
      "artifactId": "uuid",
      "writeUrl": "https://storage.example/write/workflow"
    },
    "globalScores": {
      "artifactId": "uuid",
      "writeUrl": "https://storage.example/write/global_scores"
    },
    "localPixelMap": {
      "artifactId": "uuid",
      "writeUrl": "https://storage.example/write/local_pixel_map"
    },
    "heatmap": {
      "artifactId": "uuid",
      "writeUrl": "https://storage.example/write/heatmap"
    },
    "overlay": {
      "artifactId": "uuid",
      "writeUrl": "https://storage.example/write/overlay"
    },
    "crop": {
      "artifactId": "uuid",
      "writeUrl": "https://storage.example/write/crop"
    },
    "result": {
      "artifactId": "uuid",
      "writeUrl": "https://storage.example/write/result"
    }
  },
  "options": {
    "topK": 3,
    "pipelineVersion": "analysis-v1"
  }
}
```

## Rules

- Worker treats all URLs as secrets and never echoes them.
- Worker writes only to declared output slots.
- `outputs.result` is required.
- Missing optional artifact slots only skip that artifact side effect.
- `localPixelMap` is optional; overlay clients use result `mask` RLE by default.
- `requestPayload` envelope is not supported.
- `input.contentType` must be `image/png`, `image/jpeg`, or `image/webp`.
- `options.topK` defaults to `3` and must be from `1` to `10`.
