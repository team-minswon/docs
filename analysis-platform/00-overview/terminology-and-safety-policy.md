# Terminology And Safety Policy

## Canonical terms

| Term | Meaning |
| --- | --- |
| `analysis` | 이미지 1장에 대한 분석 작업 단위 |
| `analysisId` | API Server가 발급하고 전 구간에서 공유하는 analysis 식별자 |
| `analysis_result.v1` | Worker가 반환하고 Server가 저장하는 최소 결과 envelope |
| artifact | 원본, metadata dump, score JSON, pixel probability map, optional preview image, crop, result JSON |
| evidence pack | 운영자 검토를 돕는 구조화 evidence와 artifact 참조 |
| review band | 운영자가 우선순위를 정하기 위한 비확정 분류 |

Legacy endpoint names and old product labels appear only in historical gap notes.

## Allowed product framing

- `검토가 필요한 국소 신호`
- `운영자 검토용 evidence pack`
- `오탐 가능성`
- `불확실성`
- `caveat`

## Safety invariants

- API-server policy output must never set automatic rejection.
- Metadata absence is never evidence.
- Local regions and crops are review candidates, not proof.
- Worker results never store presigned URLs, tokens, API keys, or long-lived credentials.
- Reports and UI copy must avoid finality claims listed in the repository safety policy.

## Claim policy block

Future public policy/evidence-pack output can include:

```json
{
  "safety": {
    "autoReject": false,
    "claimPolicy": "operator_review_evidence_only",
    "metadataAbsenceIsEvidence": false,
    "localRegionIsProof": false
  }
}
```

The current worker result does not include this block; it returns only evidence fields.
