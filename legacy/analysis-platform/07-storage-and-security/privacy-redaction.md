# Privacy Redaction

## Redaction targets

- API keys and tokens
- Usernames, account IDs, and local filesystem paths when exposed by metadata
- Prompt fields containing personal data
- GPS and exact capture location

## Contract

Raw metadata and workflow artifacts are redacted before storage. The worker result keeps only structured metadata summaries and optional artifact IDs needed by `mask` and `topRegions`.

## Audit

Parser changes must include redaction fixture checks before rollout.
