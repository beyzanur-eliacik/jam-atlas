# Test Raporu

> Güncelleme: Faz 1.

## Test Katmanları ve Kapsam

### Birim Testleri (`Vitest`)

- `packages/shared/tests/schemas.test.ts`: Ortak Zod şemaları.
- `apps/web/tests/theme.test.ts`: Harita Masası tema ve self-host font tokenları.
- `apps/api/tests/unit/env.test.ts`: Zod fail-fast ortam doğrulaması.
- `apps/api/tests/unit/errors.test.ts`: `AppError` üretimde stack gizleme ve `pino` maskeleme.
- `apps/api/tests/unit/password.test.ts`: `argon2id` özetleme/doğrulama ve geçici parola üretimi.
- `apps/api/tests/unit/tokens.test.ts`: Tek kullanımlık token, CSRF HMAC ve `AES-256-GCM` outbox şifreleme.
- `apps/api/tests/unit/policy.test.ts`: Tüm roller × tüm eylemler × global/etkinlik/sahiplik matrisi.

### Entegrasyon Testleri (`Vitest` + PostgreSQL + Mailpit)

- `apps/api/tests/integration/health.test.ts`: `/health` canlı DB kontrolü.
- `apps/api/tests/integration/auth.test.ts`: Kabul Testi 05 (geçici şifre, aktivasyon ve sıfırlama tokenlarının tek kullanımlık ve süreli olması), hız sınırı, kullanıcı varlığını sızdırmayan hatalar, CSRF doğrulaması ve log güvenliği.
- `apps/api/tests/integration/rbac-idor.test.ts`: Etkinlik bazlı organizatör izolasyonu, çoklu organizatör ataması, IDOR koruması ve pasifleştirme sonrası oturum iptali.
- `apps/api/tests/integration/audit-log.test.ts`: `audit_logs` `UPDATE/DELETE` DB trigger engeli ve gizli veri temizliği.
- `apps/worker/tests/integration/sample-echo.test.ts`: `pg-boss` kuyruk tüketimi.
- `apps/worker/tests/integration/email-outbox.test.ts`: Outbox → Worker → Mailpit uçtan uca gönderim ve şifreli yük temizliği.
