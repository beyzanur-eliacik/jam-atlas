-- ============================================================================
-- Migrasyon: 0004_faz3_applications_evaluation
-- Ilgili Faz / Madde: Faz 3 / PDF Madde 03, 04, 05, 24 & KT 01, 02, 03, 04, 06, 15, 19
-- Amac: Hesapsiz basvuru formu ayarlari, dinamik agirlikli secim kriterleri,
--       basvurular, bagimsiz organizator degerlendirmeleri ve GitHub profil
--       onbellegi tablolarini DB seviyesinde CHECK ve kismi UNIQUE kisitlarla ekler.
-- ============================================================================

CREATE TYPE "ApplicationTrack" AS ENUM ('programmer', 'designer');

CREATE TYPE "ApplicationStatus" AS ENUM (
  'submitted',
  'under_review',
  'accepted',
  'waitlisted',
  'waitlist_invited',
  'confirmed',
  'declined',
  'expired',
  'rejected'
);

CREATE TYPE "GithubCacheStatus" AS ENUM ('ok', 'not_found', 'unavailable');

-- Dinamik basvuru formu ve secim ayarlari (etkinlik basina tek kayit)
CREATE TABLE "application_form_settings" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "event_id" UUID NOT NULL,
  "allowed_email_domains" TEXT[] NOT NULL DEFAULT ARRAY['ogr.balikesir.edu.tr']::TEXT[],
  "field_rules" JSONB NOT NULL DEFAULT '{}'::jsonb,
  "require_transcript" BOOLEAN NOT NULL DEFAULT true,
  "decision_window_hours" INTEGER NOT NULL DEFAULT 72,
  "priority_year_bonus" INTEGER NOT NULL DEFAULT 10,
  "previous_rejected_bonus" INTEGER NOT NULL DEFAULT 15,
  "github_score_weight" INTEGER NOT NULL DEFAULT 20,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "application_form_settings_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "application_form_settings_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "events" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "chk_app_settings_window" CHECK ("decision_window_hours" >= 1 AND "decision_window_hours" <= 720),
  CONSTRAINT "chk_app_settings_bonuses" CHECK ("priority_year_bonus" >= 0 AND "previous_rejected_bonus" >= 0 AND "github_score_weight" >= 0),
  CONSTRAINT "chk_app_settings_domains_non_empty" CHECK (cardinality("allowed_email_domains") >= 1)
);

CREATE UNIQUE INDEX "application_form_settings_event_id_key" ON "application_form_settings" ("event_id");

-- Dinamik agirlikli degerlendirme kriterleri
CREATE TABLE "selection_criteria" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "event_id" UUID NOT NULL,
  "code" TEXT NOT NULL,
  "label" TEXT NOT NULL,
  "weight" INTEGER NOT NULL,
  "max_score" INTEGER NOT NULL DEFAULT 100,
  "sort_order" INTEGER NOT NULL DEFAULT 0,
  "is_active" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "selection_criteria_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "selection_criteria_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "events" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "chk_selection_criteria_positive" CHECK ("weight" > 0 AND "max_score" > 0)
);

CREATE UNIQUE INDEX "uq_selection_criteria_event_code" ON "selection_criteria" ("event_id", "code");
CREATE INDEX "idx_selection_criteria_event_sort" ON "selection_criteria" ("event_id", "sort_order");

-- Basvurular
CREATE TABLE "applications" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "event_id" UUID NOT NULL,
  "user_id" UUID,
  "transcript_file_id" UUID,
  "tracking_token_hash" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "full_name" TEXT NOT NULL,
  "student_number" TEXT,
  "department" TEXT,
  "study_year" INTEGER,
  "role_track" "ApplicationTrack" NOT NULL,
  "github_username" TEXT,
  "motivation" TEXT,
  "experience_summary" TEXT,
  "extra_answers" JSONB NOT NULL DEFAULT '{}'::jsonb,
  "status" "ApplicationStatus" NOT NULL DEFAULT 'submitted',
  "waitlist_rank" INTEGER,
  "total_score" DECIMAL(7, 2),
  "selection_score_breakdown" JSONB NOT NULL DEFAULT '{}'::jsonb,
  "invited_at" TIMESTAMPTZ(6),
  "decision_deadline_at" TIMESTAMPTZ(6),
  "responded_at" TIMESTAMPTZ(6),
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "applications_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "applications_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "events" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "applications_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "applications_transcript_file_id_fkey" FOREIGN KEY ("transcript_file_id") REFERENCES "stored_files" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "chk_applications_email_lowercase" CHECK ("email" = LOWER("email")),
  CONSTRAINT "chk_applications_study_year" CHECK ("study_year" IS NULL OR ("study_year" >= 1 AND "study_year" <= 6)),
  CONSTRAINT "chk_applications_waitlist_rank" CHECK ("waitlist_rank" IS NULL OR "waitlist_rank" >= 1)
);

CREATE UNIQUE INDEX "applications_transcript_file_id_key" ON "applications" ("transcript_file_id");
CREATE UNIQUE INDEX "applications_tracking_token_hash_key" ON "applications" ("tracking_token_hash");
CREATE UNIQUE INDEX "uq_applications_event_email" ON "applications" ("event_id", "email");

-- ELLE SQL KISITI (Prisma ifade edemez):
-- Ayni etkinlikte ayni ogrenci numarasi ile mukerrer basvuruyu engeller.
CREATE UNIQUE INDEX "uq_applications_event_student_no"
  ON "applications" ("event_id", "student_number")
  WHERE "student_number" IS NOT NULL AND length(btrim("student_number")) > 0;

CREATE INDEX "idx_applications_event_status_track" ON "applications" ("event_id", "status", "role_track");
CREATE INDEX "idx_applications_event_score" ON "applications" ("event_id", "total_score");
CREATE INDEX "idx_applications_user" ON "applications" ("user_id");

-- Organizator bagimsiz degerlendirme puan ve notlari
CREATE TABLE "application_reviews" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "application_id" UUID NOT NULL,
  "reviewer_user_id" UUID NOT NULL,
  "criterion_scores" JSONB NOT NULL DEFAULT '{}'::jsonb,
  "weighted_score" DECIMAL(7, 2) NOT NULL,
  "private_note" TEXT,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "application_reviews_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "application_reviews_application_id_fkey" FOREIGN KEY ("application_id") REFERENCES "applications" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "application_reviews_reviewer_user_id_fkey" FOREIGN KEY ("reviewer_user_id") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "chk_application_reviews_score_non_negative" CHECK ("weighted_score" >= 0)
);

CREATE UNIQUE INDEX "uq_application_reviews_pair" ON "application_reviews" ("application_id", "reviewer_user_id");
CREATE INDEX "idx_application_reviews_reviewer" ON "application_reviews" ("reviewer_user_id");

-- GitHub API onbellek tablosu (kesinti dayanikliligi - KT 15)
CREATE TABLE "github_profile_caches" (
  "username" TEXT NOT NULL,
  "status" "GithubCacheStatus" NOT NULL,
  "profile_data" JSONB NOT NULL DEFAULT '{}'::jsonb,
  "computed_score" INTEGER NOT NULL DEFAULT 0,
  "last_error" TEXT,
  "fetched_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "expires_at" TIMESTAMPTZ(6) NOT NULL,
  CONSTRAINT "github_profile_caches_pkey" PRIMARY KEY ("username"),
  CONSTRAINT "chk_github_cache_username_lowercase" CHECK ("username" = LOWER("username")),
  CONSTRAINT "chk_github_cache_score_range" CHECK ("computed_score" >= 0 AND "computed_score" <= 100)
);

-- Varsayilan global basvuru/kabul e-posta sablonlari
INSERT INTO "email_templates" ("event_id", "template_key", "subject_template", "body_template") VALUES
  (NULL, 'application_received', '{{eventTitle}} — Başvurunuz Alındı', 'Merhaba {{fullName}},\n\n{{eventTitle}} etkinliğine başvurunuz alınmıştır.\nBaşvuru takip bağlantınız (gizli tutunuz): {{trackingUrl}}\nBaşvuru süresi bitimine kadar bu bağlantıdan bilgilerinizi güncelleyebilirsiniz.'),
  (NULL, 'application_accepted', '{{eventTitle}} — Tebrikler, Kabul Edildiniz', 'Merhaba {{fullName}},\n\n{{eventTitle}} etkinliğine asil listeden kabul edildiniz.\nOnay/ret son tarihi: {{decisionDeadline}}\nGiriş: {{loginUrl}}\nTek kullanımlık geçici şifreniz: {{temporaryPassword}}'),
  (NULL, 'application_waitlist_invite', '{{eventTitle}} — Yedek Listeden Davet', 'Merhaba {{fullName}},\n\nAçılan kontenjan kapsamında {{eventTitle}} etkinliğine davet edildiniz.\nOnay/ret son tarihi: {{decisionDeadline}}\nGiriş: {{loginUrl}}\nTek kullanımlık geçici şifreniz: {{temporaryPassword}}'),
  (NULL, 'application_rejected', '{{eventTitle}} — Başvuru Sonucu', 'Merhaba {{fullName}},\n\n{{eventTitle}} başvurunuz değerlendirilmiş olup bu dönem kontenjana dahil edilememiştir.\nBir sonraki dönemde öncelikli değerlendirileceksiniz.');
