# ER Diyagramı

> Güncelleme: Faz 3 (`0004_faz3_applications_evaluation`)

## Diyagram

```mermaid
erDiagram
    role_definitions {
        text code PK
        text label
        text scope "global | event"
        boolean is_system
        timestamptz created_at
    }

    events {
        uuid id PK
        text slug UK
        text title
        text status "draft | published | archived"
        timestamptz created_at
        timestamptz updated_at
    }

    users {
        uuid id PK
        text email UK
        text full_name
        text phone
        text bio
        text status "active | inactive"
        boolean must_change_password
        text password_hash "argon2id"
        timestamptz created_at
        timestamptz updated_at
    }

    sessions {
        uuid id PK
        uuid user_id FK
        text token_hash UK
        text ip_address
        text user_agent
        timestamptz expires_at
        timestamptz revoked_at
        timestamptz last_seen_at
        timestamptz created_at
    }

    one_time_tokens {
        uuid id PK
        uuid user_id FK
        text purpose "reset | activation"
        text token_hash UK
        timestamptz expires_at
        timestamptz used_at
        timestamptz created_at
    }

    role_assignments {
        uuid id PK
        uuid user_id FK
        text role_code FK
        uuid event_id FK "NULL = global"
        uuid assigned_by FK
        timestamptz created_at
    }

    audit_logs {
        uuid id PK
        uuid actor_user_id FK
        text action
        text resource_type
        text resource_id
        uuid event_id FK
        text outcome "success | denied | failure"
        text ip_address
        jsonb metadata "gizli veri icermez"
        timestamptz created_at
    }

    email_outbox {
        uuid id PK
        text recipient_email
        text template_key
        text subject
        text encrypted_payload "AES-256-GCM; sent sonrasi silinir"
        text status "pending | processing | sent | failed"
        int attempt_count
        text last_error
        timestamptz next_retry_at
        timestamptz sent_at
        timestamptz created_at
    }

    auth_rate_limits {
        text bucket_key PK
        int fail_count
        timestamptz window_expires_at
        timestamptz blocked_until
    }

    users ||--o{ sessions : "oturumlar"
    users ||--o{ one_time_tokens : "tek kullanimlik token"
    users ||--o{ role_assignments : "roller"
    role_definitions ||--o{ role_assignments : "rol tanimi"
    events ||--o{ role_assignments : "etkinlik baglami"
    users ||--o{ audit_logs : "islem aktoru"
    events ||--o{ audit_logs : "etkinlik izi"
```

## Veritabanı Seviyesi Kısıtlar (Elle Yazılan SQL)

- `users`: `chk_users_email_lowercase` (`email = LOWER(email)`).
- `one_time_tokens`: `uq_one_time_token_active_per_purpose` kısmi `UNIQUE` indeksi (`used_at IS NULL`) + `chk_one_time_tokens_expiry_after_create`.
- `role_assignments`: `uq_role_assignment_scoped` (`event_id IS NOT NULL`) ve `uq_role_assignment_global` (`event_id IS NULL`) kısmi `UNIQUE` indeksleri.
- `audit_logs`: `trg_audit_logs_immutable` trigger'ı (`UPDATE` ve `DELETE` işlemlerini reddeder).
- `applications` (Faz 3): `uq_applications_event_email`, kısmi `uq_applications_event_student_no`, `chk_applications_email_lowercase`, `chk_applications_study_year (1..6)`.
- `selection_criteria` (Faz 3): `uq_selection_criteria_event_code`, `chk_selection_criteria_positive`.
- `application_reviews` (Faz 3): `uq_application_reviews_pair` (`application_id`, `reviewer_user_id`) + organizatör izolasyonu.
- `github_profile_caches` (Faz 3): `chk_github_cache_username_lowercase`, `chk_github_cache_score_range (0..100)`.
