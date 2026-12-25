-- ============================================================================
-- Migrasyon: 0003_faz2_events_themes_announcements
-- Ilgili Faz / Madde: Faz 2 / PDF Madde 02, 14, 20, 24 & Kabul Testi 20
-- Amac: Etkinlik yapilandirma/asama alanlarini, degismez (append-only) gorsel
--       tema snapshot'larini, SSS/takvimi, zamanlanmis duyurulari, bildirimleri,
--       yonetilebilir e-posta sablonlarini ve dosya kayitlarini DB duzeyindeki
--       CHECK, kismi UNIQUE ve immutable trigger kisitlariyla ekler.
-- ============================================================================

CREATE TYPE "EventVisibility" AS ENUM ('public', 'unlisted', 'private');
CREATE TYPE "EventStage" AS ENUM ('application', 'training', 'jam', 'results');

-- Etkinlik tablosunun genisletilmesi
ALTER TABLE "events"
  ADD COLUMN "year" INTEGER NOT NULL DEFAULT 2026,
  ADD COLUMN "visibility" "EventVisibility" NOT NULL DEFAULT 'public',
  ADD COLUMN "description" TEXT,
  ADD COLUMN "location" TEXT,
  ADD COLUMN "contact_email" TEXT,
  ADD COLUMN "rules_markdown" TEXT,
  ADD COLUMN "programmer_quota" INTEGER NOT NULL DEFAULT 32,
  ADD COLUMN "designer_quota" INTEGER NOT NULL DEFAULT 16,
  ADD COLUMN "application_starts_at" TIMESTAMPTZ(6),
  ADD COLUMN "application_ends_at" TIMESTAMPTZ(6),
  ADD COLUMN "training_starts_at" TIMESTAMPTZ(6),
  ADD COLUMN "training_ends_at" TIMESTAMPTZ(6),
  ADD COLUMN "jam_starts_at" TIMESTAMPTZ(6),
  ADD COLUMN "jam_ends_at" TIMESTAMPTZ(6),
  ADD COLUMN "results_at" TIMESTAMPTZ(6),
  ADD COLUMN "active_theme_snapshot_id" UUID,
  ADD COLUMN "config" JSONB NOT NULL DEFAULT '{}'::jsonb;

CREATE INDEX "idx_events_year_status" ON "events" ("year", "status");

ALTER TABLE "events"
  ADD CONSTRAINT "chk_events_year_range" CHECK ("year" >= 2020 AND "year" <= 2100),
  ADD CONSTRAINT "chk_events_quotas_non_negative" CHECK ("programmer_quota" >= 0 AND "designer_quota" >= 0);

-- Degismez tema snapshot'lari (yeni tema eskisini degistirmez - Kabul Testi 20)
CREATE TABLE "event_theme_snapshots" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "event_id" UUID NOT NULL,
  "version" INTEGER NOT NULL,
  "primary_color" TEXT NOT NULL,
  "accent_color" TEXT NOT NULL,
  "surface_color" TEXT NOT NULL,
  "canvas_color" TEXT NOT NULL DEFAULT '#f6f1e6',
  "font_display" TEXT NOT NULL DEFAULT 'Fraunces',
  "font_sans" TEXT NOT NULL DEFAULT 'IBM Plex Sans',
  "layout_variant" TEXT NOT NULL DEFAULT 'atlas_classic',
  "logo_url" TEXT,
  "cover_url" TEXT,
  "background_url" TEXT,
  "sections_config" JSONB NOT NULL DEFAULT '{}'::jsonb,
  "created_by" UUID,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "event_theme_snapshots_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "event_theme_snapshots_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "events" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "event_theme_snapshots_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "uq_event_theme_snapshot_version" ON "event_theme_snapshots" ("event_id", "version");
CREATE INDEX "idx_event_theme_snapshots_event" ON "event_theme_snapshots" ("event_id", "created_at");

ALTER TABLE "events"
  ADD CONSTRAINT "events_active_theme_snapshot_id_fkey"
  FOREIGN KEY ("active_theme_snapshot_id") REFERENCES "event_theme_snapshots" ("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- ELLE SQL KISITI (Prisma ifade edemez):
-- Gecmis tema snapshot'larinin sonradan degistirilmesini engeller (etkinlik silinmesi haric UPDATE yasak).
CREATE OR REPLACE FUNCTION "prevent_theme_snapshot_update"()
RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'event_theme_snapshots gecmisi degismezdir; yeni surum olusturun.';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER "trg_event_theme_snapshots_no_update"
  BEFORE UPDATE ON "event_theme_snapshots"
  FOR EACH ROW
  EXECUTE FUNCTION "prevent_theme_snapshot_update"();

-- SSS
CREATE TABLE "event_faqs" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "event_id" UUID NOT NULL,
  "question" TEXT NOT NULL,
  "answer" TEXT NOT NULL,
  "sort_order" INTEGER NOT NULL DEFAULT 0,
  "is_visible" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "event_faqs_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "event_faqs_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "events" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "idx_event_faqs_event_sort" ON "event_faqs" ("event_id", "sort_order");

-- Takvim / Program ogeleri
CREATE TABLE "event_schedule_items" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "event_id" UUID NOT NULL,
  "stage" "EventStage" NOT NULL,
  "title" TEXT NOT NULL,
  "description" TEXT,
  "starts_at" TIMESTAMPTZ(6) NOT NULL,
  "ends_at" TIMESTAMPTZ(6) NOT NULL,
  "is_visible" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "event_schedule_items_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "event_schedule_items_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "events" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "chk_event_schedule_dates" CHECK ("ends_at" >= "starts_at")
);

CREATE INDEX "idx_event_schedule_event_start" ON "event_schedule_items" ("event_id", "starts_at");

-- Etkinlik ve rol bazli duyurular
CREATE TABLE "announcements" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "event_id" UUID NOT NULL,
  "title" TEXT NOT NULL,
  "body" TEXT NOT NULL,
  "target_roles" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "send_email" BOOLEAN NOT NULL DEFAULT false,
  "template_key" TEXT NOT NULL DEFAULT 'event_announcement',
  "scheduled_at" TIMESTAMPTZ(6),
  "dispatched_at" TIMESTAMPTZ(6),
  "created_by" UUID,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "announcements_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "announcements_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "events" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "announcements_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX "idx_announcements_event_sched" ON "announcements" ("event_id", "scheduled_at");

-- Uygulama ici bildirimler
CREATE TABLE "notifications" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "user_id" UUID NOT NULL,
  "event_id" UUID,
  "announcement_id" UUID,
  "title" TEXT NOT NULL,
  "body" TEXT NOT NULL,
  "read_at" TIMESTAMPTZ(6),
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "notifications_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "notifications_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "notifications_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "events" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "notifications_announcement_id_fkey" FOREIGN KEY ("announcement_id") REFERENCES "announcements" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "idx_notifications_user_read" ON "notifications" ("user_id", "read_at", "created_at");

-- ELLE SQL KISITI: Ayni duyuru icin ayni kullaniciya mukerrer bildirim engeli
CREATE UNIQUE INDEX "uq_notifications_announcement_user"
  ON "notifications" ("announcement_id", "user_id")
  WHERE "announcement_id" IS NOT NULL;

-- Yonetilebilir e-posta sablonlari (event_id NULL = global)
CREATE TABLE "email_templates" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "event_id" UUID,
  "template_key" TEXT NOT NULL,
  "subject_template" TEXT NOT NULL,
  "body_template" TEXT NOT NULL,
  "is_active" BOOLEAN NOT NULL DEFAULT true,
  "updated_by" UUID,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "email_templates_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "email_templates_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "events" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "email_templates_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "users" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX "idx_email_templates_key" ON "email_templates" ("template_key");

-- ELLE SQL KISITI: Global ve etkinlik bazli ayri kismi UNIQUE indeksler
CREATE UNIQUE INDEX "uq_email_templates_scoped"
  ON "email_templates" ("event_id", "template_key")
  WHERE "event_id" IS NOT NULL;

CREATE UNIQUE INDEX "uq_email_templates_global"
  ON "email_templates" ("template_key")
  WHERE "event_id" IS NULL;

-- Yuklenen dosyalar (MinIO metadata)
CREATE TABLE "stored_files" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "event_id" UUID,
  "bucket" TEXT NOT NULL,
  "object_key" TEXT NOT NULL,
  "original_name" TEXT NOT NULL,
  "mime_type" TEXT NOT NULL,
  "size_bytes" INTEGER NOT NULL,
  "sha256" TEXT NOT NULL,
  "uploaded_by" UUID,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "stored_files_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "stored_files_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "events" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "stored_files_uploaded_by_fkey" FOREIGN KEY ("uploaded_by") REFERENCES "users" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "chk_stored_files_positive_size" CHECK ("size_bytes" > 0)
);

CREATE UNIQUE INDEX "stored_files_object_key_key" ON "stored_files" ("object_key");
CREATE INDEX "idx_stored_files_event" ON "stored_files" ("event_id");

-- Varsayilan global e-posta sablonlari
INSERT INTO "email_templates" ("event_id", "template_key", "subject_template", "body_template") VALUES
  (NULL, 'event_announcement', '{{eventTitle}} — {{announcementTitle}}', 'Merhaba {{fullName}},\n\n{{announcementBody}}\n\nEtkinlik: {{eventTitle}}'),
  (NULL, 'event_reminder', '{{eventTitle}} Hatırlatma: {{announcementTitle}}', 'Merhaba {{fullName}},\n\nYaklaşan aşama hatırlatması:\n{{announcementBody}}\n\nEtkinlik: {{eventTitle}}');
