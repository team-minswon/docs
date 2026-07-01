# Current Worker Flow

This page describes the worker currently served by `realillust-worker`. API Server, queues, registry rows, public endpoints, and policy/fusion remain platform-owned.

## Architecture

```mermaid
flowchart LR
  client["Client"] --> apiServer["API Server"]
  apiServer --> objectStorage["Object Storage"]
  apiServer --> worker["Worker POST /analyses"]
  worker --> objectStorage
  worker --> metadataParser["Metadata Parser"]
  worker --> detectorAdapter["Detector Adapter"]
  detectorAdapter --> aniXplore["AniXplore"]
  worker --> artifactWrites["Declared Artifact Writes"]
  worker --> resultJson["Result JSON"]
  artifactWrites --> objectStorage
  resultJson --> apiServer
```

## Dispatch Sequence

```mermaid
sequenceDiagram
  participant apiServer as API Server
  participant objectStorage as Object Storage
  participant worker as Worker
  apiServer->>objectStorage: Create scoped read/write URLs
  apiServer->>worker: POST /analyses
  worker->>objectStorage: Read input by readUrl
  worker->>worker: Decode image and extract metadata
  worker->>worker: Run detector facade
  worker->>objectStorage: Write declared artifacts
  worker->>objectStorage: Write result JSON
  worker-->>apiServer: Return minimal result JSON
```

## Data Flow

```mermaid
flowchart LR
  imageDecode["Image Decode"] --> metadataExtraction["Metadata Extraction"]
  metadataExtraction --> optionalMetadataArtifacts["Optional Metadata Artifacts"]
  imageDecode --> detectorFacade["Detector Facade"]
  detectorFacade --> scoreMap["Score Map"]
  scoreMap --> maskRle["Mask RLE"]
  scoreMap --> topRegions["Top Regions"]
  scoreMap --> optionalVisualArtifacts["Optional Visual Artifacts"]
  maskRle --> minimalResult["Minimal Result"]
  topRegions --> minimalResult
  metadataExtraction --> minimalResult
```

## Result Schema

```mermaid
erDiagram
  AnalysisRequest ||--|| InputArtifact : has
  AnalysisRequest ||--|| OutputSlots : declares
  OutputSlots ||--|| OutputSlot : result
  OutputSlots ||--o{ OutputSlot : optionalArtifacts
  AnalysisResult ||--|| Metadata : includes
  AnalysisResult ||--|| Ai : includes
  AnalysisResult ||--|| Mask : includes
  AnalysisResult ||--o{ TopRegion : includes
```

## Processing States

```mermaid
stateDiagram-v2
  [*] --> validateRequest
  validateRequest --> workerError: invalid request
  validateRequest --> fetchInput
  fetchInput --> workerError: fetch fails
  fetchInput --> decodeImage
  decodeImage --> workerError: decode fails
  decodeImage --> runDetector
  runDetector --> detectorFailedResult: detector soft fail
  runDetector --> writeArtifacts: detector succeeds
  detectorFailedResult --> writeArtifacts
  writeArtifacts --> workerError: artifact write fails
  writeArtifacts --> writeResult
  writeResult --> [*]
  workerError --> [*]
```

## Artifact Lifecycle

```mermaid
flowchart LR
  declaredSlots["Declared Output Slots"] --> writeOnlyDeclared["Write Only Declared Slots"]
  writeOnlyDeclared --> optionalArtifacts["Optional Artifact Side Effects"]
  writeOnlyDeclared --> resultArtifact["Required Result Artifact"]
  optionalArtifacts --> noCatalog["No Artifact Catalog In Result"]
  resultArtifact --> noUrls["No URLs In Result"]
  noCatalog --> apiServerRegistry["API Server Registry"]
  noUrls --> apiServerRegistry
```

## Security Boundary

```mermaid
flowchart LR
  apiServer["API Server Owns Credentials"] --> scopedUrls["Short-Lived URLs"]
  scopedUrls --> worker["Worker"]
  worker --> storage["Object Storage"]
  worker --> result["Result JSON"]
  result --> noSecrets["No URLs Or Secrets"]
  apiServer --> publicApi["Public API"]
  publicApi --> downloadUrls["Download URLs On Demand"]
```
