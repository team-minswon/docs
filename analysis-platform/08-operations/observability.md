# Observability

## Metrics

- Analysis count by status
- Worker dispatch latency
- Detector duration
- Artifact write failures
- Queue depth when async dispatch exists
- Result schema version counts
- `ai.status` counts

## Logs

Safe log identifiers:

- `analysisId`
- `artifactId`
- module name
- detector model ID
- error code
- duration

Do not log presigned URL query strings or raw metadata values.
