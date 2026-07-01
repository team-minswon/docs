# S3 Presigned URL Flow

```mermaid
sequenceDiagram
  participant Client
  participant Api as API Server
  participant S3 as Object Storage
  participant Worker

  Client->>Api: POST /v1/analysis-assets/upload-url
  Api->>Api: create input artifact row
  Api-->>Client: uploadUrl
  Client->>S3: PUT original image
  Client->>Api: POST /v1/analyses
  Api->>Api: reserve output artifact rows
  Api->>Worker: POST /analyses with readUrl and writeUrls
  Worker->>S3: GET input readUrl
  Worker->>S3: PUT output writeUrls
  Worker-->>Api: analysis_result.v1 with artifactIds
  Api->>Api: mark artifacts completed
```

## Ownership

- API Server owns object storage credentials.
- Worker owns no storage credentials.
- Client and Worker receive only scoped URLs.
- URL TTL is short and tied to a single operation.
