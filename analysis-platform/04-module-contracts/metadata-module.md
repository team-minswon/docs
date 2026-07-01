# Metadata Module

Metadata module is a provenance parser. It structures producer hints, workflows, generation parameter-like fields, camera signals, software traces, and C2PA placeholders.

## Current worker output

```json
{
  "tier": "CONFIRMED_AI_METADATA",
  "workflow": {
    "tool": "comfyui",
    "nodeCount": 42,
    "modelHints": ["sdxl"],
    "promptFieldsPresent": true
  },
  "camera": {
    "exifPresent": true,
    "cameraMake": "Canon",
    "cameraModel": "EOS R6",
    "captureTimestampPresent": true
  },
  "software": [
    {
      "name": "Adobe Photoshop",
      "source": "exif_software"
    }
  ],
  "c2pa": {
    "status": "not_checked"
  }
}
```

Optional `rawMetadata` and `workflowJson` artifacts are written only when their output slots are declared. They are redacted before write and are not referenced from the result body.

## Tiers

- `CONFIRMED_AI_METADATA`
- `CAMERA_ORIGIN_SIGNAL`
- `UNKNOWN`

## Rules

- Metadata absence maps to `UNKNOWN` with `absenceIsEvidence=false`.
- Raw metadata is stored only after redaction.
- ComfyUI matches require explicit `class_type` workflow nodes.
- API Server may later add richer producer evidence, but that is not current worker output.
