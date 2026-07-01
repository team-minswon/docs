# Failure, Retry, Cleanup

## Retryable failures

- input fetch timeout
- artifact write timeout
- Worker unavailable
- scheduler or callback transient failure

## Non-retryable failures

- unsupported content type
- image decode failure
- invalid worker request
- quota or authorization failure

## Soft detector failure

The current worker treats detector exceptions as successful processing with `ai.status="failed"`, `ai.probability=0`, empty mask runs, and no top regions. API Server can persist that result and decide whether to redispatch under policy.

## Cleanup

Failed analyses keep structured failure records and delete partial artifacts according to retention policy.
