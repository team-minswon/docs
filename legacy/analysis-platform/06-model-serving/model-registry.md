# Model Registry

## Future global manifest

```json
{
  "modelId": "global-generator-family-classifier",
  "modelVersion": "2026-07-01",
  "task": "global_family",
  "labels": ["flux_family", "sdxl_family"],
  "preprocess": {
    "imageSize": 512,
    "colorMode": "rgb"
  },
  "artifactKey": "models/global-generator-family-classifier/2026-07-01/model.bin",
  "metrics": {
    "macroF1": 0.0
  }
}
```

## Rules

- `modelId` is stable across versions.
- `modelVersion` changes when weights, labels, preprocessing, or metrics change.
- Metrics stay in registry records, not result envelope bodies.
- The current worker records only the detector `modelId` in `ai.modelId`.
