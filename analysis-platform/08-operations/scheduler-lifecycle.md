# Scheduler Lifecycle

## Analysis lifecycle

```text
uploaded -> queued -> running -> succeeded
uploaded -> queued -> running -> failed
queued -> cancelled
running -> cancelled
```

## Cleanup lifecycle

```text
completed -> expired -> deleting -> deleted
completed -> expired -> deleting -> delete_failed
```

## Ownership

API Server owns lifecycle rows. Worker only returns results or structured failures.
