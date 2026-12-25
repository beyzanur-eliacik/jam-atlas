# Sistem Mimarisi

> Durum: İskelet (Faz 0). Modüller eklendikçe güncellenecektir.

## Genel Bakış

Jam Atlas, `pnpm workspaces` altında dört ana parçadan oluşan modüler bir monolittir:

- `apps/web`: React + Vite + TypeScript istemci uygulaması
- `apps/api`: Express REST API (`route -> validate -> policy -> service -> repository`)
- `apps/worker`: `pg-boss` tabanlı arka plan işleri (e-posta, PDF, GitHub senkronizasyonu)
- `packages/shared`: Ortak Zod doğrulama şemaları ve TypeScript tipleri

## Dış Servis Adaptörleri

- **E-posta:** SMTP adaptörü (Dev: Mailpit, Prod: Brevo SMTP)
- **Nesne Depolama:** S3 uyumlu MinIO (`private`, `public`, `games`)
- **Harici API:** GitHub API adaptörü (önbellekli ve kesinti toleranslı)
