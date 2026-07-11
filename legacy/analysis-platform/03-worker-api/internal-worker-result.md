# Internal Worker Result

Worker returns the same full JSON object it writes as the `result` artifact.

```json
{
  "schemaVersion": "realillust.analysis_result.v1",
  "analysisId": "uuid",
  "imageInfo": {
    "width": 1536,
    "height": 1536,
    "contentType": "image/png"
  },
  "metadata": {
    "tier": "UNKNOWN",
    "workflow": {
      "tool": "unknown",
      "nodeCount": 0,
      "modelHints": [],
      "promptFieldsPresent": false
    },
    "camera": {
      "exifPresent": false
    },
    "software": [],
    "c2pa": {
      "status": "not_checked"
    }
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
    "starts": [1024, 2048],
    "lengths": [12, 9],
    "localPixelMapArtifactId": "uuid"
  },
  "topRegions": [
    {
      "regionId": "top_001",
      "box": {"x": 120, "y": 80, "width": 320, "height": 260},
      "score": 0.71,
      "cropArtifactId": "uuid"
    }
  ]
}
```

## Rules

- The top-level field set is minimal: `schemaVersion`, `analysisId`, `imageInfo`, `metadata`, `ai`, `mask`, and `topRegions`.
- Artifact IDs can appear only in fields such as `mask.localPixelMapArtifactId` and `topRegions[].cropArtifactId`; URLs never appear.
- `mask` stores compact RLE and is the default overlay transfer format.
- `localPixelMap` is an optional dense uint8 probability artifact at the original image size for clients that need continuous opacity or threshold controls.
- Detector failures are soft failures: `ai.status` becomes `failed`, probability is `0`, and `mask`/`topRegions` are empty.
- Request validation, input fetch, image decode, and artifact write failures return the worker error contract instead of a result.
- Worker response does not contain UI copy.
- API Server owns policy, fusion, public status wrappers, and final artifact catalog views.
