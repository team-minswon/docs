# Global Family Module

Global module is a future image-level generator family similarity and routing signal. Scores are not final claims.

The current worker does not run this model. When `globalScores` is declared, it writes a skipped artifact with the normalized global input shape and caveats.

## Future output

```json
{
  "status": "succeeded",
  "modelId": "global-generator-family-classifier",
  "modelVersion": "2026-07-01",
  "input": {
    "resizedWidth": 512,
    "resizedHeight": 512,
    "colorMode": "rgb"
  },
  "familyScores": [
    {
      "label": "flux_family",
      "score": 0.31,
      "rank": 1
    },
    {
      "label": "sdxl_family",
      "score": 0.27,
      "rank": 2
    },
    {
      "label": "sd15_family",
      "score": 0.14,
      "rank": 3
    }
  ],
  "topFamily": {
    "label": "flux_family",
    "score": 0.31,
    "confidenceBand": "low"
  },
  "caveatCodes": [
    "family_score_not_proof",
    "training_distribution_limited"
  ]
}
```

## Current skipped artifact

```json
{
  "status": "skipped",
  "input": {
    "resizedWidth": 512,
    "resizedHeight": 512,
    "colorMode": "rgb"
  },
  "familyScores": [],
  "topFamily": null,
  "caveatCodes": [
    "global_model_not_configured",
    "family_score_not_proof"
  ]
}
```

## Labels

- `flux_family`
- `sd1_family`
- `sd15_family`
- `sdxl_family`
- `pony_or_illustrious_family`
- `nai_family`
- `midjourney_family`
- `imagen_or_gemini_family`
- `dalle_or_openai_family`
- `unknown_or_human_reference`
