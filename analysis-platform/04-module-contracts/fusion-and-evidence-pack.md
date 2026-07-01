# Fusion And Evidence Pack

Fusion is API-server policy work, not current worker output. It combines metadata, global, and local outputs without issuing a final claim.

## Future output

```json
{
  "status": "succeeded",
  "reviewBand": "review_suggested",
  "evidenceItems": [
    {
      "sourceModule": "local",
      "type": "region_review_signal",
      "artifactId": "uuid",
      "regionId": "top_001",
      "strength": "weak_to_moderate",
      "caveatCodes": [
        "pixel_score_not_proof"
      ]
    }
  ],
  "caveatCodes": [
    "operator_review_only",
    "metadata_absence_not_evidence"
  ],
  "recommendedOperatorAction": "review_artifacts",
  "autoReject": false
}
```

## Review bands

- `low_priority`
- `review_suggested`
- `review_required`
- `inconclusive`

## Rules

- `autoReject` remains `false`.
- Fusion may raise review priority but does not produce enforcement decisions.
- Evidence items cite module outputs and artifact IDs.
- The current worker returns no `fusion`, `summary`, recommended action, or enforcement field.
