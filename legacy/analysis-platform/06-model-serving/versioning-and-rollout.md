# Versioning And Rollout

## Version boundaries

| Version | Changes when |
| --- | --- |
| `schemaVersion` | Result JSON contract changes incompatibly |
| `pipelineVersion` | Module order, fallback, or default model choice changes |
| `modelVersion` | Weights, labels, preprocessing, or evaluation data changes |

## Rollout

- Default pipeline is configured server-side or worker-side by environment.
- Canary rollout pins selected organizations to a pipeline version.
- Current worker results record detector `modelId`; future schema versions may add explicit pipeline version records.

## Rollback

Rollback changes the default pipeline pointer when a registry exists. Existing current-worker results remain tied to their recorded detector `modelId`.
