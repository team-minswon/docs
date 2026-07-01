# Global Family Training

## Manifest fields

| Field | Required |
| --- | --- |
| `image` | yes |
| `generatorFamily` | yes |
| `sourcePlatform` | yes |
| `licenseBucket` | yes |
| `splitGroupKey` | yes |

## Metrics

- Macro F1
- Per-family precision and recall
- Unknown calibration
- Generator-heldout split performance

## Output

Training publishes a model artifact and model manifest with labels, preprocessing, metrics, and rollout notes.
