# Current Service ERD

This ERD is based on the Flyway migrations in `realillust-server/src/main/resources/db/migration`.

```mermaid
erDiagram
    USERS {
        BIGINT id PK
        VARCHAR name
        VARCHAR email UK
        BOOLEAN email_verified
        VARCHAR image
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }

    ACCOUNTS {
        BIGINT id PK
        BIGINT user_id FK
        VARCHAR account_id
        VARCHAR provider_id
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }

    SESSIONS {
        BIGINT id PK
        BIGINT user_id FK
        VARCHAR token UK
        TIMESTAMPTZ expires_at
        TIMESTAMPTZ revoked_at
        VARCHAR ip_address
        VARCHAR user_agent
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }

    ONBOARDING_PROFILES {
        BIGINT id PK
        BIGINT user_id FK
        VARCHAR acquisition_source
        VARCHAR user_type
        VARCHAR primary_use_case
        TIMESTAMPTZ completed_at
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }

    ORGANIZATIONS {
        BIGINT id PK
        VARCHAR public_id UK
        VARCHAR name
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }

    ORGANIZATION_MEMBERS {
        BIGINT id PK
        BIGINT organization_id FK
        BIGINT user_id FK
        VARCHAR role "OWNER | MEMBER"
        TIMESTAMPTZ joined_at
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }

    ORGANIZATION_ENTITLEMENTS {
        BIGINT id PK
        BIGINT organization_id FK
        VARCHAR plan_code "FREE"
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }

    API_KEYS {
        BIGINT id PK
        VARCHAR key_id UK
        BIGINT organization_id FK
        VARCHAR name
        VARCHAR secret_key_hash UK
        VARCHAR secret_suffix
        TIMESTAMPTZ revoked_at
        TIMESTAMPTZ last_used_at
        BIGINT created_by_user_id FK
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }

    USERS ||--o{ ACCOUNTS : "has"
    USERS ||--o{ SESSIONS : "has"
    USERS ||--o| ONBOARDING_PROFILES : "completes"
    USERS ||--o{ ORGANIZATION_MEMBERS : "joins"
    USERS ||--o{ API_KEYS : "creates"

    ORGANIZATIONS ||--o{ ORGANIZATION_MEMBERS : "has"
    ORGANIZATIONS ||--o| ORGANIZATION_ENTITLEMENTS : "has"
    ORGANIZATIONS ||--o{ API_KEYS : "owns"
```

## Constraints

- `users.email` is unique.
- `accounts` has a unique constraint on `(provider_id, account_id)`.
- `sessions.token` is unique.
- `onboarding_profiles.user_id` is unique, so each user can have at most one onboarding profile.
- `organizations.public_id` is unique.
- `organization_members` has a unique constraint on `(organization_id, user_id)`.
- `organization_entitlements.organization_id` is unique, so each organization can have at most one entitlement row.
- `api_keys.key_id` and `api_keys.secret_key_hash` are unique.
- `api_keys` has indexes on `(organization_id, revoked_at, created_at desc)` and `created_by_user_id`.
