# Jam Atlas — BAÜN Oyun Geliştirme Kampı ve Game Jam Yönetim Platformu

Balıkesir Üniversitesi Bilgisayar Mühendisliği **İleri İnternet Programlama** dönem projesi.
Kaynak gereksinimler: [docs/gereksinimler.pdf](docs/gereksinimler.pdf).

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

4. Prisma istemcisini üretin ve migrasyonları uygulayın:

   ```powershell
   pnpm db:generate
   pnpm db:migrate:deploy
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

## Yerel Servis Adresleri

- Web Uygulaması: `http://localhost:5173` (Tipografi testi: `/tipografi-test`)
- API Sağlık Kontrolü: `http://localhost:4000/health`
- Mailpit (E-posta ön izleme): `http://localhost:8025`
- MinIO Konsolu: `http://localhost:9001` (`private`, `public`, `games` kovaları)
