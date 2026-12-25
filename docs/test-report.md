# Test Raporu

> Güncelleme: Faz 2.

## Test Katmanları ve Kapsam

### Birim Testleri (`Vitest`)

- `packages/shared/tests/schemas.test.ts`: Ortak Zod şemaları.
- `apps/web/tests/theme.test.ts`: Harita Masası tema ve self-host font tokenları.
- `apps/api/tests/unit/env.test.ts`: Zod fail-fast ortam doğrulaması.
- `apps/api/tests/unit/errors.test.ts`: `AppError` üretimde stack gizleme ve `pino` maskeleme.
- `apps/api/tests/unit/password.test.ts`: `argon2id` özetleme/doğrulama ve geçici parola üretimi.
- `apps/api/tests/unit/tokens.test.ts`: Tek kullanımlık token, CSRF HMAC ve `AES-256-GCM` outbox şifreleme.
- `apps/api/tests/unit/policy.test.ts`: Tüm roller × tüm eylemler × global/etkinlik/sahiplik matrisi.
- `apps/api/tests/unit/file-validation.test.ts`: PNG/JPEG/WEBP magic-byte, MIME uyumu ve 5 MB sınırı (Kabul Testi 19).
- `apps/api/tests/unit/event-stage.test.ts`: Sunucu saatiyle aşama/geri sayım ve e-posta şablon değişkenleri.

### Entegrasyon Testleri (`Vitest` + PostgreSQL + Mailpit)

- `apps/api/tests/integration/health.test.ts`: `/health` canlı DB kontrolü.
- `apps/api/tests/integration/auth.test.ts`: Kabul Testi 05, hız sınırı, CSRF doğrulaması ve log güvenliği.
- `apps/api/tests/integration/rbac-idor.test.ts`: Etkinlik izolasyonu, IDOR ve pasifleştirme sonrası oturum iptali.
- `apps/api/tests/integration/audit-log.test.ts`: `audit_logs` `UPDATE/DELETE` DB trigger engeli.
- `apps/api/tests/integration/event-theme.test.ts`: Kabul Testi 20 (yeni tema eskiyi etkilemez, snapshot `UPDATE` trigger'ı reddeder, kopyalama ve ön izleme).
- `apps/api/tests/integration/announcement.test.ts`: Zamanlı duyuru görünürlüğü, bildirim okundu işaretleme ve özel e-posta şablonu.
- `apps/api/tests/integration/file-upload.test.ts`: Geçerli görsel yükleme ve zararlı dosya reddi (Kabul Testi 19).
- `apps/worker/tests/integration/sample-echo.test.ts`: `pg-boss` kuyruk tüketimi.
- `apps/worker/tests/integration/email-outbox.test.ts`: Outbox → Worker → Mailpit uçtan uca gönderim.
