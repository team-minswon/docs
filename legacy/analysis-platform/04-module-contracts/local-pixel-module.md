# Local Pixel Module

The current worker detector facade produces pixel-level score probabilities and optional review region artifacts.

## Current worker output

```json
{
  "ai": {
    "status": "succeeded",
    "modelId": "anixplore:checkpoint-29.pth",
    "probability": 0.18
  },
  "mask": {
    "type": "thresholded_score_mask",
    "encoding": "rle",
    "width": 1536,
    "height": 1536,
    "threshold": 0.5,
    "starts": [1024, 2048],
    "lengths": [12, 9],
    "localPixelMapArtifactId": null
  },
  "topRegions": [
    {
      "regionId": "top_001",
      "box": {
        "x": 120,
        "y": 80,
        "width": 320,
        "height": 260
      },
      "score": 0.71,
      "cropArtifactId": "uuid"
    }
  ]
}
```

## Rules

- Pixel maps are review signals.
- JSON result stores thresholded RLE mask data.
- Dense probabilities are stored in the optional `localPixelMap` artifact only when requested.
- Top regions are review candidates.
- Heatmap and overlay are optional previews derived from the computed local signal; storing `localPixelMap` is not required.
- Detector exceptions are soft failures represented as `ai.status="failed"` with empty mask runs and no top regions.

## Preview display

Reference pattern: clients render compact thresholded RLE from the JSON result over the source image.

Viewer behavior:

- Load original image and result `mask`.
- Decode the RLE mask.
- Render a semi-transparent color layer client-side.
- Request `localPixelMap` only if continuous probability opacity or a threshold slider is needed.
- Cache heatmap or overlay only if repeated rendering cost becomes measurable.
