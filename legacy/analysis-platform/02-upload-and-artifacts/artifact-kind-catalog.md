# Artifact Kind Catalog

| Kind | Content type | Produced by | TTL |
| --- | --- | --- | --- |
| `inputOriginal` | image/png, image/jpeg, image/webp | Client/API Server | 7 days |
| `rawMetadata` | application/json | Metadata module | 30 days |
| `workflowJson` | application/json | Metadata module | 30 days |
| `globalScores` | application/json | Worker, skipped until global model exists | 90 days |
| `localPixelMap` | application/octet-stream | Detector facade | 30 days |
| `heatmap` | image/png | Worker preview artifact | 30 days |
| `overlay` | image/png | Worker preview artifact | 30 days |
| `crop` | image/png | Worker preview artifact | 30 days |
| `result` | application/json | Worker | 90 days |

## Notes

- `localPixelMap` is an optional dense uint8 per-pixel probability map at the original image size.
- `heatmap` and `overlay` are optional visuals derived from the local signal.
- Viewers render semi-transparent previews from result `mask` RLE by default.
- `rawMetadata` and `workflowJson` must be redacted before storage.
- The worker writes only slots declared in `POST /analyses`.
