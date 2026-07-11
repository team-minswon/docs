# Pipeline Registry

The current worker has a fixed `analysis-v1` implementation and no runtime pipeline registry in the result. Registry-controlled global/fusion routing is future work.

## Future manifest

```json
{
  "pipelineId": "analysis-v1",
  "pipelineVersion": "2026-07-01",
  "modules": [
    {"name": "metadata", "required": true},
    {"name": "global", "required": false},
    {"name": "local", "required": false},
    {"name": "fusion", "required": true}
  ],
  "fallbackPolicy": {
    "metadata": "partial_result",
    "global": "skip_module",
    "local": "skip_module"
  }
}
```

## Order

1. Preprocess
2. Metadata
3. Detector facade
4. Optional artifact writes
5. Result write

Future global/fusion stages belong behind an explicit registry and must not change the current result field set without a schema revision.
