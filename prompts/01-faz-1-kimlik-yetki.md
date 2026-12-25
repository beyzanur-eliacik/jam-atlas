Faz 0 bitmeden bunu çalıştırmayın. Faz 1: Kimlik, oturum, roller, policy katmanı, denetim logu.
CLAUDE.md'deki kurallara ve ADR-001'e uy. Kapsam: PDF madde 01, 22 ve
23'ün ilgili kısımları.

Teslim edilecekler:
1. Veri modeli (Prisma + elle SQL migrasyon):
   - user (e-posta benzersiz, durum: active/inactive, must_change_password,
     parola özeti argon2id, profil alanları)
   - session (token YALNIZCA hash'li, son kullanma, iptal zamanı, IP/UA)
   - one_time_token (amaç: reset/activation, hash, son kullanma, kullanım
     zamanı; tek kullanımlık, kısmi unique indeks ile)
   - role_assignment (user, role, event_id NULL olabilir: global roller;
     UNIQUE + global roller için ayrı kısmi unique indeks)
   - audit_log (append-only: UPDATE/DELETE'i engelleyen trigger; actor,
     action, resource, event_id, sonuç, zaman; gizli veri içermez)
   Roller: system_admin, organizer, instructor, assistant_instructor, jury,
   participant, applicant (visitor oturumsuz). Rol listesi veri olarak
   genişletilebilir olsun.
2. Auth servisi: kayıt/giriş/çıkış, oturum iptali (tek oturum ve tümü),
   hesap pasifleştirilince tüm oturumlar iptal, şifre değiştirme (mevcut
   oturumlar iptal), süreli tek kullanımlık şifre sıfırlama ve etkinleştirme,
   geçici şifre + ilk girişte zorunlu değişiklik, başarısız girişe hız
   sınırı (hesap + IP bazlı), kullanıcı varlığını sızdırmayan hata mesajları,
   zamanlama farkını azaltan karşılaştırma.
3. Middleware: oturum çözümleme, CSRF (Origin kontrolü + token), rate limit,
   Zod validate, must_change_password olan kullanıcıyı yalnızca şifre
   değiştirme uçlarına yönlendiren kapı.
4. Policy katmanı: can(actor, action, resource, eventId) tek giriş noktası.
   Yetki matrisi kodda açık bir veri yapısı olarak (docs/permission-matrix.md
   ile eşleşecek şekilde); varsayılan DENY; etkinlik bazlı rol kontrolü;
   kaynak sahipliği kontrolü. Policy'yi route'a değil service girişine bağla.
5. Denetim logu servisi: kritik işlemler (giriş, başarısız giriş, rol
   ataması, şifre değişimi, hesap durumu değişimi) için yazım.
6. Etkinlik bazlı rol atama uçları (bir etkinliğe birden fazla organizatör),
   profil düzenleme, hesap etkinleştirme/pasifleştirme.
7. E-posta gönderimi bu fazda outbox tablosuna yazılır ve worker'dan
   mailpit'e gider (reset/aktivasyon mailleri uçtan uca çalışmalı).
8. Web: giriş, şifre sıfırlama, zorunlu şifre değiştirme, profil, rol/etkinlik
   bağlamı seçici, rol bazlı uygulama kabuğu. Jam Atlas görsel kimliği:
   tema token'ları (açık/koyu), Fraunces/IBM Plex Sans, boş/yükleniyor/hata
   durumları, klavye erişilebilirliği.
9. Seed: her rol için sentetik demo hesap (yalnızca dev/test; üretimde
   çalışmaz), en az iki etkinlik bağlamı.

Testler (otomatik):
- Birim: parola özeti, token üretimi/doğrulama, policy matrisi (her rol x
  eylem x kapsam tablosu).
- Entegrasyon: geçici şifre/aktivasyon/sıfırlama tokenı ikinci kez
  kullanılamaz ve süresi dolunca reddedilir (kabul 05); pasifleştirilen
  kullanıcının oturumu geçersiz; başarısız giriş hız sınırı; farklı
  etkinliğin organizatörü başka etkinliğe erişemez; IDOR: başka kullanıcının
  profilini/oturumunu okuma ve değiştirme reddedilir; CSRF tokensiz yazma
  reddedilir; audit_log UPDATE/DELETE denemesi DB'de hata verir; loglarda
  parola/token geçmez.

Önce plan, dosya ağacı ve ER ekini (Mermaid) ver, onayımdan sonra kodla.
Bitince: çalışanlar, nasıl doğrularım, bilinen eksikler, savunma için
anlatmam gereken 5 nokta.
