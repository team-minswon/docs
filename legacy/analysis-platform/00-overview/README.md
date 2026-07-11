# RealIllust Analysis Platform

이 문서 트리는 RealIllust의 analysis 플랫폼 계약을 고정한다. 기준 용어는 `analysis`, `analysisId`, `analysis_result.v1`이다.

## 읽는 순서

0. [Top-level PRD](../PRD.md)
1. [Terminology and safety policy](terminology-and-safety-policy.md)
2. [Current state and gap](current-state-and-gap.md)
3. [Public analysis API](../01-public-api/public-analysis-api.md)
4. [Artifact registry](../02-upload-and-artifacts/artifact-registry.md)
5. [Internal worker request](../03-worker-api/internal-worker-request.md)
6. [Internal worker result](../03-worker-api/internal-worker-result.md)
7. [Current worker flow](current-worker-flow.md)
8. [Fusion and evidence pack](../04-module-contracts/fusion-and-evidence-pack.md)

## Scope

- Public API, storage, worker, model output, training, serving, and operation contracts.
- Product-safe framing for operator review evidence.
- Target architecture plus the currently served worker contract. Current implementation gaps are documented separately.

## Source of truth

The top-level product contract is [PRD.md](../PRD.md). The worker repo mirrors only the implementation-facing subset under `realillust-worker/docs/analysis-v1/`.
