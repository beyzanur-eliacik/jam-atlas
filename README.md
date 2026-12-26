# Jam Atlas — BAÜN Oyun Geliştirme Kampı ve Game Jam Yönetim Platformu

Balıkesir Üniversitesi Bilgisayar Mühendisliği **İleri İnternet Programlama** dönem projesi.

- **Canlı Demo (HTTPS):** https://jam-atlas.vercel.app _(Render ücretsiz katmanı 15 dakika hareketsizlikte uyuduğu için ilk API isteğinde ~45 sn uyanma süresi olabilir.)_

## Mimari Özeti

- **Monorepo (`pnpm workspaces`):**
  - `apps/web` — React + TypeScript + Vite ("Harita masası" CSS token teması, self-host fontlar)
  - `apps/api` — Express + TypeScript + Prisma + Zod + Pino (`route -> validate -> policy -> service -> repository`)
  - `apps/worker` — `pg-boss` PostgreSQL tabanlı arka plan işçisi
  - `packages/shared` — Ortak Zod şemaları ve TypeScript tipleri
- **Karar Kayıtları ve Belgeler:** [CLAUDE.md](CLAUDE.md), [ADR-001](docs/decisions/ADR-001.md)

## Gereksinimler

- Node.js `26.x` (bkz. `.nvmrc`)
- `pnpm` `12.x`
- Docker Desktop (PostgreSQL, MinIO, Mailpit için)

## Kurulum (Yerel Geliştirme)

1. Bağımlılıkları yükleyin:

   ```powershell
   pnpm install
   ```

2. Ortam değişkenlerini hazırlayın:

   ```powershell
   Copy-Item .env.example .env
   ```

3. Geliştirme servislerini başlatın (PostgreSQL `dev` + `test`, MinIO, Mailpit):

   ```powershell
   docker compose -f docker/compose.dev.yml up -d
   ```

4. Prisma istemcisini üretin, migrasyonları uygulayın ve (geliştirme/test için) örnek verileri yükleyin:

   ```powershell
   pnpm db:generate
   pnpm db:migrate:deploy
   pnpm db:seed
   ```

5. Paylaşılan paketi derleyin ve uygulamaları çalıştırın:
   ```powershell
   pnpm --filter @jam-atlas/shared build
   pnpm dev:api
   pnpm dev:worker
   pnpm dev:web
   ```

## Doğrulama Komutları

- Katman kuralları dahil lint: `pnpm lint`
- Tüm workspace'ler için typecheck: `pnpm typecheck`
- Birim ve entegrasyon testleri: `pnpm test`
- Tüm paketleri derleme: `pnpm build`

## Canlı Yayın ve Yerel Servis Adresleri

- **Canlı Web Uygulaması (HTTPS):** https://jam-atlas.vercel.app
- **Canlı API Sağlık Kontrolü (HTTPS):** https://jam-atlas-api.onrender.com/health
- **Yerel Web Uygulaması:** `http://localhost:5173` (Tipografi testi: `/tipografi-test`)
- **Yerel API Sağlık Kontrolü:** `http://localhost:4000/health`
- **Yerel Mailpit (E-posta ön izleme):** `http://localhost:8025`
- **Yerel MinIO Konsolu:** `http://localhost:9001` (`private`, `public`, `games` kovaları)

## Demo Hesapları

Canlı demo sitesinde (`https://jam-atlas.vercel.app/login`) veya yerelde `pnpm db:seed` çalıştırıldıktan sonra aşağıdaki sentetik hesaplarla giriş yapabilirsiniz. Tüm normal hesapların parolası `DemoJamAtlas2026!`, ilk girişte parola değiştirme akışını test eden hesabın parolası ise `TempJamAtlas2026!`'dir.

| Rol                                       | E-posta                                 | Kapsam                        | Parola              |
| ----------------------------------------- | --------------------------------------- | ----------------------------- | ------------------- |
| Sistem Yöneticisi (`system_admin`)        | `admin.demo@jamatlas.local`             | Global                        | `DemoJamAtlas2026!` |
| Organizatör (`organizer`)                 | `organizator.2026@ogr.balikesir.edu.tr` | `baun-jam-2026` (+ 2025 Jüri) | `DemoJamAtlas2026!` |
| Organizatör (`organizer`)                 | `organizator.2025@ogr.balikesir.edu.tr` | `baun-jam-2025`               | `DemoJamAtlas2026!` |
| Eğitmen (`instructor`)                    | `egitmen.demo@balikesir.edu.tr`         | `baun-jam-2026`               | `DemoJamAtlas2026!` |
| Yardımcı Eğitmen (`assistant_instructor`) | `yardimci.demo@ogr.balikesir.edu.tr`    | `baun-jam-2026`               | `DemoJamAtlas2026!` |
| Jüri (`jury`)                             | `juri.demo@jamatlas.local`              | `baun-jam-2026`               | `DemoJamAtlas2026!` |
| Katılımcı (`participant`)                 | `katilimci.demo@ogr.balikesir.edu.tr`   | `baun-jam-2026`               | `DemoJamAtlas2026!` |
| Başvuru Sahibi (`applicant`)              | `basvuru.demo@ogr.balikesir.edu.tr`     | Global                        | `DemoJamAtlas2026!` |
| İlk Giriş Testi (`mustChangePassword`)    | `ilk.giris.demo@ogr.balikesir.edu.tr`   | `baun-jam-2026`               | `TempJamAtlas2026!` |

> **Güvenlik Notu:** `pnpm db:seed` güvenlik gereği `NODE_ENV=production` ortamında çalışmaz; gerçek kullanıcıların bulunduğu canlı üretim ortamında demo hesaplar açık bırakılmamalıdır.
