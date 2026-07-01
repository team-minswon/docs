# Realillust Server Current ERD

Generated from the current Flyway schema under `src/main/resources/db/migration` as of 2026-07-01.

## Overview

```mermaid
erDiagram
    users {
        bigint id PK
        varchar name
        varchar email UK
        boolean email_verified
        varchar image
        timestamptz created_at
        timestamptz updated_at
    }

    accounts {
        bigint id PK
        bigint user_id FK
        varchar account_id
        varchar provider_id
        timestamptz created_at
        timestamptz updated_at
    }

    sessions {
        bigint id PK
        bigint user_id FK
        varchar token UK
        timestamptz expires_at
        timestamptz revoked_at
        varchar ip_address
        varchar user_agent
        timestamptz created_at
        timestamptz updated_at
    }

    onboarding_profiles {
        bigint id PK
        bigint user_id FK,UK
        varchar acquisition_source
        varchar user_type
        varchar primary_use_case
        timestamptz completed_at
        timestamptz created_at
        timestamptz updated_at
    }

    organizations {
        bigint id PK
        varchar public_id UK
        varchar name
        timestamptz created_at
        timestamptz updated_at
    }

    organization_members {
        bigint id PK
        bigint organization_id FK
        bigint user_id FK
        varchar role
        timestamptz joined_at
        timestamptz created_at
        timestamptz updated_at
    }

    organization_entitlements {
        bigint id PK
        bigint organization_id FK,UK
        varchar plan_code
        timestamptz created_at
        timestamptz updated_at
    }

    api_keys {
        bigint id PK
        varchar key_id UK
        bigint organization_id FK
        varchar name
        varchar secret_key_hash UK
        varchar secret_suffix
        timestamptz revoked_at
        timestamptz last_used_at
        bigint created_by_user_id FK
        timestamptz created_at
        timestamptz updated_at
    }

    analyses {
        bigint id PK
        uuid public_id UK
        bigint organization_id FK
        bigint api_key_id FK
        varchar source
        varchar status
        jsonb request_payload
        timestamptz created_at
        timestamptz updated_at
    }

    analysis_jobs {
        bigint id PK
        bigint analysis_id FK,UK
        varchar status
        integer attempts
        timestamptz available_at
        timestamptz locked_at
        varchar locked_by
        varchar last_error_code
        timestamptz created_at
        timestamptz updated_at
    }

    usage_periods {
        bigint id PK
        bigint organization_id FK
        timestamptz period_start
        timestamptz period_end
        integer limit_count
        integer used_count
        integer reserved_count
        timestamptz created_at
        timestamptz updated_at
    }

    analysis_usage_reservations {
        bigint id PK
        bigint analysis_id FK,UK
        bigint usage_period_id FK
        bigint organization_id FK
        integer units
        varchar status
        timestamptz reserved_at
        timestamptz committed_at
        timestamptz released_at
        timestamptz expires_at
        timestamptz created_at
        timestamptz updated_at
    }

    analysis_idempotency_keys {
        bigint id PK
        bigint organization_id FK
        bigint api_key_id FK
        varchar idempotency_key
        varchar request_hash
        varchar status
        bigint analysis_id FK
        integer response_status_code
        text response_payload
        timestamptz created_at
        timestamptz updated_at
    }

    webhook_endpoints {
        bigint id PK
        uuid public_id UK
        bigint organization_id FK
        varchar url
        varchar secret
        boolean enabled
        timestamptz created_at
        timestamptz updated_at
    }

    webhook_deliveries {
        bigint id PK
        uuid public_id UK
        bigint endpoint_id FK
        bigint analysis_id FK
        varchar event_type
        varchar status
        jsonb payload
        integer attempts
        timestamptz next_attempt_at
        timestamptz locked_at
        varchar locked_by
        integer last_status_code
        varchar last_error_message
        timestamptz created_at
        timestamptz updated_at
    }

    webhook_attempts {
        bigint id PK
        bigint webhook_delivery_id FK
        integer attempt_number
        integer response_status
        varchar error_type
        varchar response_body_excerpt
        integer latency_ms
        timestamptz created_at
    }

    users ||--o{ accounts : has
    users ||--o{ sessions : has
    users ||--o| onboarding_profiles : completes
    users ||--o{ organization_members : joins
    users ||--o{ api_keys : creates

    organizations ||--o{ organization_members : has
    organizations ||--o| organization_entitlements : has
    organizations ||--o{ api_keys : owns
    organizations ||--o{ analyses : owns
    organizations ||--o{ usage_periods : has
    organizations ||--o{ analysis_usage_reservations : records
    organizations ||--o{ analysis_idempotency_keys : scopes
    organizations ||--o{ webhook_endpoints : owns

    api_keys ||--o{ analyses : creates
    api_keys ||--o{ analysis_idempotency_keys : scopes

    analyses ||--o| analysis_jobs : has
    analyses ||--o| analysis_usage_reservations : reserves
    analyses ||--o{ analysis_idempotency_keys : completes
    analyses ||--o{ webhook_deliveries : emits

    usage_periods ||--o{ analysis_usage_reservations : contains

    webhook_endpoints ||--o{ webhook_deliveries : receives
    webhook_deliveries ||--o{ webhook_attempts : records
```

## Domain Slices

### Auth and User

```mermaid
erDiagram
    users ||--o{ accounts : has
    users ||--o{ sessions : has
    users ||--o| onboarding_profiles : completes

    users {
        bigint id PK
        varchar email UK
    }
    accounts {
        bigint id PK
        bigint user_id FK
        varchar provider_id
        varchar account_id
    }
    sessions {
        bigint id PK
        bigint user_id FK
        varchar token UK
    }
    onboarding_profiles {
        bigint id PK
        bigint user_id FK,UK
    }
```

### Organization and API Keys

```mermaid
erDiagram
    users ||--o{ organization_members : member
    users ||--o{ api_keys : created_by
    organizations ||--o{ organization_members : has
    organizations ||--o| organization_entitlements : has
    organizations ||--o{ api_keys : owns

    users {
        bigint id PK
        varchar email UK
    }
    organizations {
        bigint id PK
        varchar public_id UK
    }
    organization_members {
        bigint id PK
        bigint organization_id FK
        bigint user_id FK
        varchar role
    }
    organization_entitlements {
        bigint id PK
        bigint organization_id FK,UK
        varchar plan_code
    }
    api_keys {
        bigint id PK
        varchar key_id UK
        bigint organization_id FK
        bigint created_by_user_id FK
        varchar secret_key_hash UK
    }
```

### Analysis Admission and Usage

```mermaid
erDiagram
    organizations ||--o{ analyses : owns
    organizations ||--o{ usage_periods : has
    organizations ||--o{ analysis_usage_reservations : records
    organizations ||--o{ analysis_idempotency_keys : scopes
    api_keys ||--o{ analyses : creates
    api_keys ||--o{ analysis_idempotency_keys : scopes
    analyses ||--o| analysis_jobs : has
    analyses ||--o| analysis_usage_reservations : reserves
    analyses ||--o{ analysis_idempotency_keys : completes
    usage_periods ||--o{ analysis_usage_reservations : contains

    organizations {
        bigint id PK
    }
    api_keys {
        bigint id PK
    }
    analyses {
        bigint id PK
        uuid public_id UK
        bigint organization_id FK
        bigint api_key_id FK
        jsonb request_payload
    }
    analysis_jobs {
        bigint id PK
        bigint analysis_id FK,UK
        varchar status
        integer attempts
    }
    usage_periods {
        bigint id PK
        bigint organization_id FK
        integer limit_count
        integer used_count
        integer reserved_count
    }
    analysis_usage_reservations {
        bigint id PK
        bigint analysis_id FK,UK
        bigint usage_period_id FK
        bigint organization_id FK
        varchar status
        integer units
    }
    analysis_idempotency_keys {
        bigint id PK
        bigint organization_id FK
        bigint api_key_id FK
        bigint analysis_id FK
        varchar idempotency_key
        varchar request_hash
        varchar status
    }
```

### Webhook Delivery

```mermaid
erDiagram
    organizations ||--o{ webhook_endpoints : owns
    webhook_endpoints ||--o{ webhook_deliveries : receives
    analyses ||--o{ webhook_deliveries : emits
    webhook_deliveries ||--o{ webhook_attempts : records

    organizations {
        bigint id PK
    }
    analyses {
        bigint id PK
        uuid public_id UK
    }
    webhook_endpoints {
        bigint id PK
        uuid public_id UK
        bigint organization_id FK
        varchar url
        boolean enabled
    }
    webhook_deliveries {
        bigint id PK
        uuid public_id UK
        bigint endpoint_id FK
        bigint analysis_id FK
        varchar event_type
        varchar status
        integer attempts
    }
    webhook_attempts {
        bigint id PK
        bigint webhook_delivery_id FK
        integer attempt_number
        integer response_status
    }
```

## Important Constraints

| Table | Constraint |
| --- | --- |
| `users` | `email` unique |
| `accounts` | `(provider_id, account_id)` unique |
| `sessions` | `token` unique |
| `onboarding_profiles` | `user_id` unique |
| `organizations` | `public_id` unique |
| `organization_members` | `(organization_id, user_id)` unique |
| `organization_entitlements` | `organization_id` unique |
| `api_keys` | `key_id` unique, `secret_key_hash` unique |
| `analyses` | `public_id` unique |
| `analysis_jobs` | `analysis_id` unique |
| `usage_periods` | `(organization_id, period_start, period_end)` unique |
| `analysis_usage_reservations` | `analysis_id` unique |
| `analysis_idempotency_keys` | `(organization_id, api_key_id, idempotency_key)` unique |
| `webhook_endpoints` | `public_id` unique |
| `webhook_deliveries` | `public_id` unique |

## Notes

- This document follows the database schema, not only JPA class references.
- `V5__create_inspections.sql` now contains the `analysis` schema despite the older migration filename.
- Most foreign keys from organization-owned data use `on delete cascade`; `api_keys.created_by_user_id` and several API-key/analysis references do not cascade in the current migrations.
