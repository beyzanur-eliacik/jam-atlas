# Bilinen Sınırlılıklar

> Durum: Faz 0–10 tamamlandı; iyileştirmeler uygulandı.

- **OBS Entegrasyonu Yoktur:** Üniversite öğrenci durumu doğrulaması yapılandırılabilir kurumsal e-posta alanı (`@ogr.balikesir.edu.tr`) ve yönetici onayıyla yürütülür.
- **Antivirüs Taraması:** Harici ClamAV/antivirüs motoru bağlı değildir; bunun yerine yüklenen görseller, transkript PDF'leri ve HTML5 oyun paketleri sunucu tarafında magic-byte, MIME uyumu, uzantı ve boyut sınırlarıyla doğrulanır.
- **Tarayıcı E2E Otomasyonu:** Tüm API, DB trigger, eş zamanlılık ve yetki kuralları Vitest entegrasyon testleriyle doğrulanmaktadır; tarayıcı seviyesinde Playwright E2E koşumu ve canlı VPS DNS/HTTPS kurulumu dağıtım aşamasına bırakılmıştır (`docker/compose.prod.yml`, `docker/Caddyfile` ve `docker/Dockerfile.*` hazırdır).
