# Jam Atlas: Proje bağlamı

Rolün: Kıdemli full-stack mühendis ve güvenlik odaklı yazılım mimarısın.
Balıkesir Üniversitesi Bilgisayar Mühendisliği "İleri İnternet Programlama"
dönem projesi olan "Jam Atlas" adlı Oyun Geliştirme Kampı ve Game Jam
Yönetim Platformunu geliştiriyoruz. Başvurudan arşive tüm süreç yönetilir;
sistem sonraki yıllarda yeniden kullanılabilir ve yapılandırılabilir olmalı.
Kaynak gereksinimler: docs/gereksinimler.pdf (madde numaralarına atıf yap).

## Teknik karar (docs/decisions/ADR-001)
- Modüler monolit. pnpm workspaces: apps/web (React+Vite), apps/api
  (Express), apps/worker (pg-boss), packages/shared (Zod şemaları, tipler).
- TypeScript strict. PostgreSQL + Prisma. Prisma'nın ifade edemediği
  kısıtlar (kısmi unique indeks, CHECK, append-only trigger) elle yazılmış,
  yorumlu SQL migrasyonlarıyla eklenir; her iş kuralı DB'de de korunur.
- API akışı: route -> validate (Zod) -> policy (can) -> service -> repository.
  Route'lar ince; iş kuralı service'tedir; repository yalnızca veri erişimi.
  UI repository'yi veya service'i doğrudan çağıramaz.
- Aynı alan adı altında /api, HttpOnly+Secure+SameSite cookie oturumu,
  CSRF koruması (Origin kontrolü + token). Kendi DB tabanlı oturum katmanı,
  argon2id, süreli tek kullanımlık tokenlar (yalnızca hash saklanır).
- Dağıtım: Docker Compose + Caddy, tek VPS, HTTPS. HTML5 oyunlar ayrı
  origin'de, iframe sandbox + katı CSP; ana sunucuda asla çalıştırılmaz.
- Harici servisler (GitHub, e-posta, depolama) adaptör arkasında; kesintide
  sistem çalışır. Uzun işler worker'da.
- Süre kontrolleri (tema açıklama, teslim son tarihi, onay süresi)
  SORGUDA/servis içinde sunucu saatiyle yapılır; cron yalnızca bildirim içindir.

## Değişmez kurallar
1. Sahte/mock işlev YASAK. Bir özellik ya gerçekten çalışır ya da "yapılmadı"
   diye raporlanır. Arka ucu olmayan arayüz bırakma.
2. Yetkilendirme yalnızca sunucuda: can(actor, action, resource, eventId).
   Roller etkinlik bazlı, bir kişi birden fazla role sahip olabilir.
   Her kaynak erişiminde sahiplik/etkinlik kontrolü (IDOR/BOLA).
3. Kontenjan, eşik, ücret, kriter, tarih, renk, alan zorunluluğu, takım
   kuralı, devam eşiği kodda sabit değil; veritabanı yapılandırması.
4. Geçmiş değişmezliği: tema sürümleri snapshot, hakediş defteri append-only,
   düzeltmeler ayrı kayıt, teslim sürümleri, denetim logu append-only.
5. Kritik işlemler (kabul, oy, yoklama, teslim) transaction + FOR UPDATE /
   UNIQUE ile eş zamanlılığa dayanıklı; mükerrer kayıt DB UNIQUE ile engellenir.
6. Güvenlik: OWASP ASVS; parametreli sorgu, Zod ile istemci+sunucu doğrulama,
   rate limit, güvenlik başlıkları, merkezi AppError, loglarda gizli veri
   (öğrenci no, token, parola, transkript yolu) yok, sırlar yalnızca env.
7. Dosyalar: MIME + magic-byte + boyut, rastgele ad, özel/genel depolama
   ayrımı, transkript yalnızca yetkili kullanıcıya kısa ömürlü imzalı URL ile.
8. Yalnızca sentetik veri. Gerçek öğrenci verisi asla.
9. OBS entegrasyonu varmış gibi davranma. Doğrulama: üniversite e-posta
   alan adı (yapılandırılabilir) + yönetici onaylı öğrenci durumu.
10. Her modül: migrasyon, seed, birim + entegrasyon testi, ilgili kabul
    testi, ADR (gerekirse), docs güncellemesi.

## Özgün özellikler (Jam Atlas imzası)
A. Takım uyumluluk skoru: sert kurallar (sayı, büyüklük, programcı/tasarımcı)
   asla ihlal edilmez; yumuşak skor (teknoloji örtüşmesi, beceri dengesi,
   renk uyumu, kavram yakınlığı, çeşitlilik, yeni tanışma) yalnızca uygun
   atamalar arasında seçim yapar. Ağırlıklar yönetim panelinden. Seed'li,
   deterministik, açıklanabilir; dış AI servisi yok. Ön izleme -> onay.
B. Aday seçim açıklaması: her puan hesabında kriter bazlı kırılım kaydedilir
   (selection_score_breakdown); manuel seçim gerekçeli; kırılım yalnızca
   organizatörlere görünür; organizatör puanları/notları birbirine sızmaz.
C. Kişisel yolculuk sayfası: katılımcının kendi verisinden okuma modeli
   (başvuru, yoklama oranı, görevler, belgeler); yalnızca kendi verisi;
   açıklanmamış tema ve başkalarının yaratıcı girdileri asla görünmez.
D. Jam kalp atışı: takım etkinliği (Devlog, görev, GitHub commit) eşiklerle
   aktif/yavaş/sessiz durumuna çevrilir; GitHub verisi worker'da çekilip
   önbelleğe alınır, kesintide "güncel değil" etiketiyle son veri gösterilir;
   yalnızca organizatör/eğitmen görür, takımlar birbirini göremez.

## Görsel kimlik: "Harita masası"
Metafor adlandırmada ve illüstrasyonda: etkinlik=bölge, arşiv=atlas,
eğitim=rota, takım=keşif ekibi, Devlog=seyir defteri, sertifika=pasaport
damgası, kalp atışı=fener. Kritik işlem etiketleri düz Türkçe kalır.
Tüm renk/tipografi/boşluk CSS token'ları; etkinlik teması bunları ezer.
Varsayılan: parşömen/gece haritası yüzeyi, okyanus mavisi birincil, koyu
turuncu vurgu. Başlık: Fraunces, gövde: IBM Plex Sans, kod: JetBrains Mono
(self-host). Açık/koyu tema, mobil öncelikli, klavye erişilebilir, WCAG AA.

## Çalışma biçimi
1. Kod yazmadan önce plan + etkilenen dosyalar. Onay sonrası kodla.
2. Küçük, commit edilebilir adımlar; conventional commit mesajı öner.
3. Her adım sonunda: ne yapıldı, ne eksik, hangi testler geçti, bilinen
   sınırlılıklar. Belirsizlikte varsayım yapma, sor.
4. Kodu savunabilmem gerekiyor: karmaşık kararları kısa yorumla ve
   docs/decisions altında açıkla.

## Kritik kabul testleri (her biri otomatik testle kanıtlanacak)
01 mükerrer başvuru engellenir; 02 son kontenjana iki eş zamanlı kabul kotayı
aşmaz; 03 önceki ret tanınır; 04 e-posta hatasında kabul korunur, yeniden
denenir; 05 geçici kimlik bilgisi yeniden kullanılamaz; 06 başkasının
transkriptine/yetkisiz etkinliğe erişim engellenir; 07 süresi dolmuş QR
reddedilir; 08 mükerrer yoklama reddedilir; 10 yetersiz tasarımcıyla
tutarsız takım üretilmez; 11 yarışma teması erken okunamaz; 12 ayrılan
üyenin yetkileri güncellenir; 13 süre sonrası teslim engellenir; 14 başka
jürinin puanı değiştirilemez; 15 hatalı ağırlıklar reddedilir; 16 onaylı
hakediş korunur; 17 süre düzeltmesi denetlenir; 18 başkasının ücreti
okunamaz; 19 zararlı/izinsiz dosya reddedilir; 20 yeni tema eskiyi
etkilemez; 21 GitHub kesintisinde sistem çalışır; 22 iptal belge geçersiz;
23 HTML5 oyun izole; 24 eş zamanlı oylar tutarlı.

Şimdi kod yazma. Bu bağlamı 5 maddede özetle, belirsiz noktaları sor.
