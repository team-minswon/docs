# Metadata Training Data

Metadata parser development uses three corpora.

| Corpus | Purpose |
| --- | --- |
| Real metadata corpus | Field coverage and parser recall |
| Synthetic metadata fixtures | Controlled producer and conflict cases |
| Redaction fixtures | Secret and personal-data masking checks |

## Labels

- `producer`
- `workflowTool`
- `cameraSignal`
- `conflictType`

## Metrics

- Parser precision
- Parser recall
- False producer match rate
- Redaction coverage
