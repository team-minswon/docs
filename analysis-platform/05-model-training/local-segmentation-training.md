# Local Segmentation Training

## Manifest fields

| Field | Required |
| --- | --- |
| `originalImage` | yes |
| `mask` | yes |
| `editRegion` | yes |
| `generatorFamily` | yes |
| `maskSource` | yes |
| `licenseBucket` | yes |
| `splitGroupKey` | yes |

## Targets

- Binary mask
- Soft mask

## Output artifacts

- mask
- pixel probability map
- optional preview images
- crops

## Metrics

- Pixel IoU
- Pixel F1
- Region recall@K
- Overlay sanity check
