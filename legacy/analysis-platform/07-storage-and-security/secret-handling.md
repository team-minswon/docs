# Secret Handling

## Ownership

- API Server owns object storage credentials.
- Worker receives only short-lived read/write URLs.
- Web receives upload/download URLs only through API Server.
- Worker writes result JSON and optional artifacts as side effects, then omits every read/write URL from returned data.

## Prohibited storage

Do not store these in Worker result, artifact JSON, logs, or webhooks:

- presigned URLs
- API keys
- access tokens
- refresh tokens
- cloud credentials

## Logging

Logs may include `analysisId`, `artifactId`, status, duration, and error code. Logs must not include URL query strings.

## Trust boundary

The boundary is API Server to Worker. API Server authenticates customers and mints scoped URLs. Worker trusts only internal dispatch identity, validates request shape and content type, and never persists credentials or URL query secrets in result artifacts.
