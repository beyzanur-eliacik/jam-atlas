# Jam Atlas - Kurulum ve Canliya Alma Rehberi

## 1. Gereksinimler

- Node.js (v20+ onerilir)
- pnpm paket yoneticisi
- PostgreSQL 15+

## 2. Ortam Degiskenleri (.env)

Kok dizinde veya apps/api/.env icinde asagidaki temel degiskenler tanimlanmalidir:

- DATABASE_URL="postgresql://kullanici:sifre@localhost:5432/jam_atlas_dev?schema=public"
- PORT=3000
- NODE_ENV=production

## 3. Kurulum ve Veritabani Hazirligi

1. pnpm install
2. pnpm --filter @jam-atlas/api exec prisma migrate deploy
3. pnpm --filter @jam-atlas/api exec prisma generate
4. (Istege bagli) pnpm --filter @jam-atlas/api exec tsx prisma/seed-demo.ts

## 4. Derleme ve Calistirma

1. pnpm typecheck
2. pnpm build

Uretim ortaminda API (apps/api) ve Worker (apps/worker) servisleri derlenmis ciktilardan calistirilir; Web (apps/web) statik ciktisi bir reverse proxy (Nginx, Caddy vb.) veya CDN uzerinden sunulur.
