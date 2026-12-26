# Test Raporu

> Güncelleme: Faz 0–10 Tam Kapsam + İyileştirmeler.

## Test Katmanları ve Kapsam

### Birim Testleri (`Vitest`)

- `packages/shared/tests/schemas.test.ts`: Ortak Zod şemaları.
- `apps/web/tests/theme.test.ts`: Harita Masası tema ve self-host font tokenları.
- `apps/api/tests/unit/env.test.ts`: Zod fail-fast ortam doğrulaması.
- `apps/api/tests/unit/errors.test.ts`: `AppError` üretimde stack gizleme ve `pino` maskeleme.
- `apps/api/tests/unit/password.test.ts`: `argon2id` özetleme/doğrulama ve geçici parola üretimi.
- `apps/api/tests/unit/tokens.test.ts`: Tek kullanımlık token, CSRF HMAC ve `AES-256-GCM` outbox şifreleme.
- `apps/api/tests/unit/policy.test.ts`: Tüm roller × tüm eylemler × global/etkinlik/sahiplik matrisi (Faz 1–10 kapsamı dahil).
- `apps/api/tests/unit/file-validation.test.ts`: PNG/JPEG/WEBP magic-byte, MIME uyumu ve 5 MB sınırı (KT 19).
- `apps/api/tests/unit/event-stage.test.ts`: Sunucu saatiyle aşama/geri sayım ve e-posta şablon değişkenleri.
- `apps/api/tests/unit/transcript-validation.test.ts`: PDF magic-byte (`%PDF-`), MIME uyumu ve 10 MB sınırı (KT 02, 19).
- `apps/api/tests/unit/scoring.test.ts`: Dinamik kriter ağırlıkları, GitHub skoru, 2–3. sınıf ve önceki yıl reddedilen önceliği.
- `apps/api/tests/unit/github-adapter.test.ts`: GitHub adaptörü kesinti (`503`/timeout) dayanıklılığı (KT 21).
- `apps/api/tests/unit/attendance-rate.test.ts`: Devam eşiği ve yoklama oranı hesabı.
- `apps/api/tests/unit/payout-calc.test.ts`: Eğitmen saatlik hakediş hesabı.

### Entegrasyon Testleri (`Vitest` + PostgreSQL + Mailpit)

- `apps/api/tests/integration/health.test.ts`: `/health` canlı DB kontrolü.
- `apps/api/tests/integration/auth.test.ts`: Kabul Testi 05, hız sınırı, CSRF doğrulaması ve log güvenliği.
- `apps/api/tests/integration/rbac-idor.test.ts`: Etkinlik izolasyonu, IDOR ve pasifleştirme sonrası oturum iptali.
- `apps/api/tests/integration/audit-log.test.ts`: `audit_logs` `UPDATE/DELETE` DB trigger engeli.
- `apps/api/tests/integration/event-theme.test.ts`: Kabul Testi 20 (yeni tema eskiyi etkilemez, snapshot `UPDATE` trigger'ı reddeder, kopyalama ve ön izleme).
- `apps/api/tests/integration/announcement.test.ts`: Zamanlı duyuru görünürlüğü, bildirim okundu işaretleme ve özel e-posta şablonu.
- `apps/api/tests/integration/file-upload.test.ts`: Geçerli görsel yükleme ve zararlı dosya reddi (KT 19).
- `apps/worker/tests/integration/sample-echo.test.ts`: `pg-boss` kuyruk tüketimi.
- `apps/worker/tests/integration/email-outbox.test.ts`: Outbox → Worker → Mailpit uçtan uca gönderim (KT 04).
- `apps/api/tests/integration/applications.test.ts`: Hesapsız başvuru, izinli domain, PDF magic-byte + private kova + imzalı URL, token ile süre içinde güncelleme (KT 01, 02, 06, 19).
- `apps/api/tests/integration/evaluation-isolation.test.ts`: Organizatör bağımsız puan/not izolasyonu ve GitHub kesintisinde degrade (KT 03, 21).
- `apps/api/tests/integration/selection-concurrency.test.ts`: `FOR UPDATE` ile eş zamanlı kabul kota sınırı, otomatik hesap + `mustChangePassword` + outbox ve yedek daveti (KT 02, 04).
- `apps/api/tests/integration/phase4-training-payout-attendance.test.ts`: Süresi dolmuş QR reddi, mükerrer yoklama engeli, `InstructorPayoutLedger` append-only trigger, süre düzeltmesi ve ücret gizliliği (KT 07, 08, 16, 17, 18).
- `apps/api/tests/integration/phase5-jam-teams.test.ts`: Sert takım kuralı (yetersiz tasarımcı reddi), yarışma teması erken okuma engeli, ayrılan üyenin yetki düşümü ve hatalı ağırlık reddi (KT 10, 11, 12, 15).
- `apps/api/tests/integration/phase6-10-submission-voting-cert-report.test.ts`: Süre sonrası teslim engeli, HTML5 oyun origin/sandbox izolasyonu, jüri oy izolasyonu + eş zamanlı oy tutarlılığı, sertifika iptali/doğrulaması ve PDF çıktıları (KT 13, 14, 15, 22, 23, 24).
