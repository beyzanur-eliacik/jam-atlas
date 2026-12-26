# Jam Atlas — Güvenlik Taraması ve Test Raporu

Tarih: 2026-12-26

## 1. Doğrulama Komutları ve Kapsam
Bu rapor, monorepo (`apps/api`, `apps/web`, `apps/worker`, `packages/shared`) genelinde gerçekleştirilen teknik ve güvenlik kontrollerini özetler.

* **Tip Güvenliği (`pnpm typecheck`):** Tüm çalışma alanları (`shared`, `api`, `web`, `worker`) TypeScript sıkı tip kontrolünden geçirilir.
* **Derleme (`pnpm build`):** Üretim paketlerinin (`dist`) hatasız üretildiği doğrulanır.
* **Bağımlılık Güvenliği (`pnpm audit --prod`):** Üretim bağımlılıklarındaki bilinen güvenlik açıkları taranır.

## 2. Güvenlik Kontrolleri (Uygulama Katmanı)
* **IDOR (Yetkisiz Nesne Erişimi) Koruması:**
  * `GET /api/events/:eventId/journey/me` uç noktası yalnızca oturum açmış kullanıcının (`req.user.id`) verilerini döndürür.
  * `GET /api/notifications/me` ve `PATCH /api/notifications/:id/read` uç noktaları `userId` eşleşmesi zorunlu kılar.
* **İstemci İzolasyonu:**
  * `GamePlayerPage` dışarıdan sağlanan web oyun bağlantılarını izole `iframe` (`sandbox`) içinde çalıştırır.
* **Veri Bütünlüğü ve Sertifika İptali:**
  * `Certificate.revokedAt` alanı ile iptal edilmiş belgeler kişisel yolculuk zaman çizelgesinde ve sertifika listesinde **`İPTAL`** olarak işaretlenir.
