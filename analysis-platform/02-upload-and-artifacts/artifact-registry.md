# Artifact Registry

The current server needs a new artifact registry for analysis inputs and outputs.

## Tables

```text
analysis_assets
analysis_artifacts
analysis_results
```

## Minimum artifact fields

| Field | Meaning |
| --- | --- |
| `artifactId` | Stable artifact identifier |
| `analysisId` | Owning analysis, nullable for pending input asset |
| `organizationId` | Owner organization |
| `kind` | Artifact kind |
| `storageKey` | Object storage key |
| `contentType` | MIME type |
| `byteSize` | Stored object size |
| `sha256` | Content hash when available |
| `status` | `reserved`, `uploading`, `completed`, `failed`, `expired`, `deleted` |
| `expiresAt` | Cleanup eligibility time |
| `createdAt` | Registry row creation time |
| `completedAt` | Object completion time |

## Result references

The current worker result stores artifact IDs only where needed by the minimal schema, such as `mask.localPixelMapArtifactId` and `topRegions[].cropArtifactId`. It does not store an artifact catalog.

API Server registry rows store `artifactId`, `kind`, dimensions, status, and summary metadata. Neither worker results nor registry-derived public payloads store read, write, upload, or download URLs.
