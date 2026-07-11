# Artifact TTL And Cleanup

## Default TTL

| Item | TTL |
| --- | --- |
| Upload URL | 15 minutes |
| Worker read/write URL | 30 minutes |
| Input original | 7 days |
| Result JSON, metadata summary, scores | 90 days |
| Pixel probability map, preview images, crops | 30 days |
| Raw metadata and workflow dump | 30 days after sensitive-value redaction |

## Cleanup contract

The cleanup scheduler selects artifact registry rows where `expiresAt` is in the past and status is `completed` or `failed`.

Actions:

1. Delete the object storage key.
2. Mark artifact row `deleted` or `delete_failed`.
3. Keep minimal audit data needed for operations.

## Worker contract

Worker does not delete artifacts. It only writes to URLs provided for one analysis.
