# Evaluation Metrics

## Metadata parser

- Precision and recall by producer category
- False producer match rate
- Redaction regression pass rate

## Global family model

- Macro F1
- Per-family precision and recall
- Calibration for `unknown_or_human_reference`
- Generator-heldout split

## Local pixel model

- Pixel IoU
- Pixel F1
- Region recall@K
- Overlay sanity check

## Reporting rule

Evaluation summaries use caveats and distribution limits. They do not turn validation metrics into individual-image claims.
