Faz 0: Altyapı. CLAUDE.md'deki kurallara ve docs/decisions/ADR-001'e uy.

Teslim edilecekler:
1. pnpm workspaces monorepo: apps/web, apps/api, apps/worker,
   packages/shared. Node LTS sürümü .nvmrc ve package.json "engines"
   alanında sabitlensin.
2. TypeScript strict, ortak tsconfig, ESLint + Prettier. ESLint ile katman
   kuralı: route -> service -> repository yönü dışındaki importlar hata
   versin (route repository'yi, UI service'i/repository'yi çağıramaz).
3. api: Express iskeleti, Zod ile env doğrulama (eksikse başlamasın),
   pino logger + gizli alan maskeleme, merkezi AppError hiyerarşisi ve
   hata middleware'i (üretimde stack trace sızdırmaz), helmet, /health.
4. Prisma kurulumu, boş ilk migrasyon, ayrı dev/test/prod veritabanı
   yapılandırması. Elle SQL migrasyon klasör düzeni ve yorum şablonu.
5. worker: pg-boss bağlantısı ve örnek bir iş (uçtan uca çalıştığı kanıtlı).
6. web: Vite + React + router. Jam Atlas tema token altyapısı (CSS
   değişkenleri, açık/koyu), Fraunces/IBM Plex Sans/JetBrains Mono
   self-host, Türkçe karakter (ğ ş ı İ) test sayfası.
7. docker/: compose.dev.yml (postgres, minio, mailpit) ve compose.prod.yml
   taslağı (caddy, web, api, worker, postgres), Caddyfile iskeleti.
8. Vitest kurulumu, test veritabanı yardımcıları (her test paketi için
   temiz şema), örnek birim + entegrasyon testi.
9. GitHub Actions: lint, typecheck, test.
10. .gitignore, .env.example (gerçek değer yok), README (kurulum),
    docs/ iskeleti (decisions, architecture, er-diagram, permission-matrix,
    threat-model, test-report, backup, limitations) ve docs/gereksinimler.pdf.

Önce plan ve dosya ağacını ver, onayımdan sonra kodla.
Bitince: ne çalışıyor, nasıl doğrularım, bilinen eksikler.
