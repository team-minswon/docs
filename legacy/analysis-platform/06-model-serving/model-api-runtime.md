# Model API Runtime

The current worker exposes one detector facade around AniXplore:

```text
detect_image(image, topK) -> DetectorResult
```

## Runtime input

Inputs include decoded image data and module options. Inputs do not include customer API keys or storage credentials.

## Runtime output

Current output feeds the minimal worker result:

- `ai.status`
- `ai.modelId`
- `ai.probability`
- `mask`
- `topRegions`

## Failure behavior

Detector exceptions are soft failures represented as `ai.status="failed"`. Request validation, input fetch, decode, and artifact-write failures still return worker errors.

Future global/fusion adapters should be owned by the API Server or a later pipeline layer, not smuggled into the current result shape.
