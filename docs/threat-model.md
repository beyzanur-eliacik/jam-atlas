# Tehdit Analizi ve Güvenlik Önlemleri

> Durum: İskelet (Faz 0). Referanslar: OWASP ASVS ve OWASP Cheat Sheet Series.

## Kapsanan Başlıca Tehdit Alanları (Fazlar İlerledikçe Genişletilecek)

1. **Kimlik ve Oturum:** `argon2id` parola özeti, hash'li DB oturumu, `HttpOnly/Secure/SameSite` cookie, hız sınırlama.
2. **Yetkilendirme (IDOR/BOLA):** Tüm işlemlerde sunucu tarafı `can(actor, action, resource, eventId)` ve kaynak sahipliği/etkinlik kontrolü.
3. **Web/API Güvenliği:** Parametreli sorgular (Prisma/SQL), Zod ile istemci+sunucu doğrulama, Origin+token CSRF, Helmet başlıkları, üretimde stack trace gizleme.
4. **Dosya ve HTML5 İzolasyonu:** Magic-byte + MIME + boyut kontrolü, imzalı geçici URL'ler (`private`), HTML5 oyunların ayrı origin + `iframe sandbox` + katı CSP ile izolasyonu.
5. **Kişisel Veri ve Log Güvenliği:** Pino `redact` ile parola, token, öğrenci numarası ve dosya yollarının loglardan maskelenmesi.
