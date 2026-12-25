# Jam Atlas — Proje Kuralları (CLAUDE.md)

Bu dosya, Balıkesir Üniversitesi Bilgisayar Mühendisliği "İleri İnternet Programlama" dönem projesi olan **Jam Atlas** (Oyun Geliştirme Kampı ve Game Jam Yönetim Platformu) için bağlayıcı mühendislik kurallarını tanımlar. Kaynak gereksinimler: [docs/gereksinimler.pdf](docs/gereksinimler.pdf).

## 1. Mimari ve Yığın (docs/decisions/ADR-001.md)

- **Modüler Monolit (`pnpm workspaces`):**
  - `apps/web`: React + TypeScript + Vite + React Router
  - `apps/api`: Express + TypeScript (strict)
  - `apps/worker`: `pg-boss` (PostgreSQL tabanlı arka plan işçisi)
  - `packages/shared`: Ortak Zod şemaları ve TypeScript tipleri
- **Veritabanı:** PostgreSQL + Prisma. Prisma'nın ifade edemediği kısıtlar (kısmi `UNIQUE` indeks, `CHECK`, `append-only` trigger) elle yazılmış, yorumlu SQL migrasyonlarıyla eklenir; her iş kuralı veritabanı seviyesinde de korunur.
- **Katı API Akışı:** `route -> validate (Zod) -> policy (can) -> service -> repository`
  - Route'lar incedir; iş kuralı `service` katmanındadır; `repository` yalnızca veri erişimi yapar.
  - UI (`apps/web`) `service` veya `repository` kodunu doğrudan import edemez.
  - ESLint katman sınırları kuralı ihlalleri derhal hata olarak bildirir.
- **Kimlik ve Oturum:** Aynı alan adı altında `/api`, `HttpOnly + Secure + SameSite` cookie oturumu, Origin + token CSRF koruması, `argon2id` parola özeti, süreli tek kullanımlık tokenlar (yalnızca hash saklanır).
- **Dağıtım ve İzolasyon:** Docker Compose + Caddy, tek VPS, HTTPS. HTML5 oyunları ayrı origin altında (`iframe sandbox` + katı CSP) sunulur; ana sunucuda asla çalıştırılmaz.
- **Süre ve Dayanıklılık:** Süre kontrolleri (tema açıklama, teslim son tarihi, onay süresi) sorgu/servis içinde **sunucu saatiyle** yapılır; cron yalnızca bildirim içindir. Harici servisler (GitHub, e-posta, depolama) adaptör arkasındadır; kesintide sistem çalışmaya devam eder.

## 2. Değişmez Kurallar

1. **Sahte/Mock İşlev YASAK:** Bir özellik ya gerçekten çalışır ya da "yapılmadı" olarak raporlanır. Arka ucu olmayan arayüz bırakılmaz.
2. **Sunucu Tarafı Yetkilendirme:** `can(actor, action, resource, eventId)` tek giriş noktasıdır. Roller etkinlik bazlıdır; bir kişi birden fazla role sahip olabilir. Her kaynak erişiminde sahiplik/etkinlik kontrolü (IDOR/BOLA) yapılır.
3. **Dinamik Yapılandırma:** Kontenjan, eşik, ücret, kriter, tarih, renk, alan zorunluluğu, takım kuralı, devam eşiği ve izinli üniversite e-posta alan adları kodda sabitlenmez; veritabanından yapılandırılır.
4. **Geçmiş Değişmezliği:** Tema sürümleri snapshot, hakediş defteri append-only (düzeltmeler ayrı kayıt), teslim sürümleri korumalı, denetim logu append-only'dir.
5. **Eş Zamanlılık:** Kabul, oy, yoklama, teslim gibi kritik işlemler `transaction + FOR UPDATE / UNIQUE` ile korunur; mükerrer kayıtlar veritabanı seviyesinde engellenir.
6. **Güvenlik (OWASP ASVS):** Parametreli sorgular, Zod ile istemci+sunucu doğrulama, rate limit, helmet güvenlik başlıkları, merkezi `AppError` hiyerarşisi. Loglarda öğrenci no, token, parola veya transkript yolu bulunmaz; sırlar yalnızca `.env` üzerinden gelir.
7. **Dosya Güvenliği:** MIME + magic-byte + boyut kontrolü, rastgele adlandırma, `private` / `public` / `games` depolama ayrımı. Transkriptler yalnızca yetkili kullanıcıya kısa ömürlü imzalı URL ile sunulur.
8. **Sentetik Veri:** Geliştirme ve testlerde yalnızca sentetik veri kullanılır; gerçek öğrenci verisi asla kullanılmaz.
9. **BAÜN Doğrulama Kararı:** OBS entegrasyonu yoktur. Varsayılan izinli domain `@ogr.balikesir.edu.tr` (yapılandırılabilir) + yönetici onaylı öğrenci durumudur. Aday başvuruyu hesapsız yapar; kabul edilince otomatik hesap açılır ve tek kullanımlık geçici şifre ile ilk girişte zorunlu şifre değişimi uygulanır.
10. **Modül Tamamlanma Şartı:** Migrasyon, seed, birim + entegrasyon testi, ilgili kabul testleri, ADR (gerekirse) ve `docs/` güncellemesi.

## 3. Görsel Kimlik ("Harita Masası")

- Metafor adlandırmada ve görsellerde (etkinlik=bölge, arşiv=atlas, eğitim=rota, takım=keşif ekibi, Devlog=seyir defteri, sertifika=pasaport damgası, kalp atışı=fener); kritik işlem etiketleri düz Türkçe kalır.
- Tüm renk/tipografi/boşluk CSS token'larıyla yönetilir; etkinlik teması varsayılanları ezer.
- Self-host yazı tipleri: `Fraunces` (başlık), `IBM Plex Sans` (gövde), `JetBrains Mono` (kod). Açık/koyu tema, mobil öncelikli, klavye erişilebilir, WCAG AA.

## 4. Çalışma Biçimi

1. Kod yazmadan önce plan + etkilenen dosya ağacını sun; onay sonrası kodla.
2. Küçük, commit edilebilir adımlar ve conventional commit mesajları kullan.
3. Her adım sonunda ne yapıldı, nasıl doğrulanır, bilinen eksikler/sınırlılıklar bilgisini ver.
