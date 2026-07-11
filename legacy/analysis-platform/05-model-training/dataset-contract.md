# Dataset Contract

Training data manifests are immutable records. Each row points to source data, labels, license bucket, and split grouping.

## Common fields

| Field | Required | Meaning |
| --- | --- | --- |
| `sampleId` | yes | Stable sample identifier |
| `image` | yes | Image artifact or path |
| `sourcePlatform` | yes | Source platform bucket |
| `licenseBucket` | yes | Use permission bucket |
| `splitGroupKey` | yes | Leakage-control group |
| `createdAt` | yes | Manifest row creation time |

## Split rule

All samples sharing `splitGroupKey` must remain in the same train, validation, or test split.
