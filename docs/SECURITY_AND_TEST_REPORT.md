# Jam Atlas — Güvenlik Taraması ve Test Raporu

Tarih: 2026-12-26

## 1. Doğrulama Komutları ve Kapsam

Bu rapor, monorepo (`apps/api`, `apps/web`, `apps/worker`, `packages/shared`) genelinde gerçekleştirilen teknik ve güvenlik kontrollerini özetler.

- **Tip Güvenliği (`pnpm typecheck`):** Tüm çalışma alanları (`shared`, `api`, `web`, `worker`) TypeScript sıkı tip kontrolünden geçirilir.
- **Derleme (`pnpm build`):** Üretim paketlerinin (`dist`) hatasız üretildiği doğrulanır.
- **Bağımlılık Güvenliği (`pnpm audit --prod`):** Üretim bağımlılıklarındaki bilinen güvenlik açıkları taranır.

## 2. Güvenlik Kontrolleri (Uygulama Katmanı)

- **Sunucu Tarafı RBAC (`assertCan` / `can`) ve IDOR Koruması:**
  - Faz 1–10 tüm uç noktalar `sessionMiddleware` üzerinden gelen `req.actor` kimliği ve `policy.service.ts` yetki matrisiyle korunur.
  - `GET /api/events/:eventId/journey/me` ve `GET /api/announcements/notifications/me` uç noktaları yalnızca oturum açmış `req.actor.userId` verilerini döndürür.
  - `POST /api/submissions/:submissionId/votes` her zaman `req.actor.userId` kimliğini kullanır; gövdeden `voterId` taklidine izin vermez.
- **Veritabanı Değişmezlik Koruması (Append-Only Trigger):**
  - `audit_logs`, `event_theme_snapshots` ve `InstructorPayoutLedger` tabloları PostgreSQL trigger'larıyla `UPDATE`/`DELETE` işlemlerine kapatılmıştır.
- **İstemci ve Origin İzolasyonu:**
  - `submissionsService` ana `APP_ORIGIN` adresinden HTML5 build eklenmesini reddeder; `sandboxFlags` içinde `allow-same-origin` bayrağını sunucu ve istemcide temizler; oyun paketlerini `S3_BUCKET_GAMES` / `GAMES_ORIGIN` üzerinden sunar.
- **Süre Kilitleri ve Sertifika İptali:**
  - Yarışma teması `jamThemeRevealAt` / `jamStartsAt` öncesi katılımcıya açılmaz; oyun teslimleri `jamEndsAt` sonrası kabul edilmez; `Certificate.revokedAt` doğrulamada `valid: false` (`REVOKED`) olarak döner ve PDF çıktısına yansır.
