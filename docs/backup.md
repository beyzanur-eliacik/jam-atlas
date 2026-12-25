# Yedekleme ve Geri Yükleme Planı

> Durum: İskelet (Faz 0). Üretim ortamı kurulduğunda otomasyon betikleri eklenecektir.

## Kapsam

1. **PostgreSQL:** `pg_dump -Fc` ile düzenli şifreli/sıkıştırılmış tam yedek ve `pg_restore` ile geri yükleme testi.
2. **MinIO (Nesne Depolama):** `private`, `public`, `games` kovalarının artımlı yedeği (`mc mirror`).
3. **Ortam Sırları:** `.env` dosyası güvenli kasada saklanır; asla Git deposuna konmaz.
