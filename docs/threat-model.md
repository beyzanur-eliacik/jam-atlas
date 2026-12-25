# Tehdit Analizi ve Güvenlik Önlemleri

> Güncelleme: Faz 1. Referanslar: OWASP ASVS v4 ve OWASP Cheat Sheet Series.

## Uygulanan Kontroller (Faz 1)

1. **Kimlik ve Parola Güvenliği:**
   - Parolalar `argon2id` (64 MiB bellek, 3 iterasyon) ile özetlenir.
   - Kullanıcı bulunamadığında bile sahte hash doğrulaması (`verifyPassword`) çalıştırılarak kullanıcı varlığı zamanlama farkı azaltılır; giriş ve şifre sıfırlama hataları kullanıcı varlığını sızdırmaz.
   - Geçici parolayla açılan hesaplarda `must_change_password` kapısı zorunlu şifre değişimi yaptırır.
2. **Oturum ve Tek Kullanımlık Token Güvenliği:**
   - Oturum ve tek kullanımlık tokenların yalnızca SHA-256 özeti saklanır.
   - `sessions` `HttpOnly + SameSite=Lax (+ prod Secure)` cookie taşır; parola değişiminde, şifre sıfırlamada ve hesap pasifleştirmede tüm oturumlar anında iptal edilir.
   - `one_time_tokens` kısmi `UNIQUE` indeks ve atomik `UPDATE ... WHERE used_at IS NULL AND expires_at > NOW()` ile tek kullanımlıktır.
3. **Yetkilendirme ve IDOR/BOLA:**
   - Tüm yetki kontrolleri service katmanı girişinde `can(actor, action, resource, eventId, context)` ile yapılır.
   - Varsayılan karar `DENY`; organizatörler yalnızca yetkili oldukları `eventId` üzerinde işlem yapabilir ve `system_admin` rolü atayamaz.
4. **CSRF, Hız Sınırı ve Denetim Logları:**
   - Yazma isteklerinde (`POST/PUT/PATCH/DELETE`) `Origin/Referer` doğrulaması ve HMAC imzalı `X-CSRF-Token` zorunludur.
   - Başarısız girişler `auth_rate_limits` tablosunda hesap + IP bazlı atomik olarak sınırlandırılır.
   - `audit_logs` PostgreSQL trigger'ı ile `append-only` korunur; `pino` ve `audit_logs` hassas alanları maskeler/reddeder.
   - `email_outbox` hassas token yükü `AES-256-GCM` ile şifrelenir ve gönderim sonrası temizlenir.
