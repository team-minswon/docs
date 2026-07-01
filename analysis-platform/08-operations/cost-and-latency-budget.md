# Cost And Latency Budget

## MVP budget

| Step | Target |
| --- | --- |
| Upload URL issue | under 200 ms |
| Analysis create | under 300 ms before dispatch |
| Worker fast path | under 20 s |
| Download URL issue | under 200 ms |

## Cost controls

- Short input original retention.
- Artifact TTL by kind.
- Top-K crops default to 3.
- Global and local models can be skipped by pipeline fallback policy.
