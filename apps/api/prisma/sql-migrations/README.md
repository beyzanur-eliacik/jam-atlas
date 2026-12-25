# Elle Yazilan SQL Migrasyon Kurallari

Prisma sema dilinin dogrudan ifade edemedigi PostgreSQL kisitlari bu klasordeki sablon kullanilarak Prisma migrasyon dosyalarina (`prisma/migrations/<timestamp>_<ad>/migration.sql`) eklenir:

1. **Kismi `UNIQUE` indeksler:** Ornegin `role_assignment` icinde `event_id IS NULL` olan global roller veya `one_time_token` icinde `used_at IS NULL` olan aktif tokenlar.
2. **`CHECK` kisitlari:** Ornegin oranlarin `[0, 100]` araliginda olmasi, negatif olmayan sure/ucret alanlari.
3. **`append-only` Trigger'lar:** `audit_log` ve hakedis defteri tablolarinda `UPDATE` ve `DELETE` islemlerini veritabani seviyesinde engelleyen trigger fonksiyonlari.

Her elle yazilan SQL blogunun basinda **neden gerekli oldugu** ve **hangi is kuralini korudugu** acikca yorumlanmalidir.
Ornek sablon: `_template.sql`.
