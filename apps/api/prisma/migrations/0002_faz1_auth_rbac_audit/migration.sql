-- ============================================================================
-- Migrasyon: 0002_faz1_auth_rbac_audit
-- Ilgili Faz / Madde: Faz 1 / PDF Madde 01, 22, 23
-- Amac: Kimlik, oturum, tek kullanimlik token, etkinlik bazli rol atamalari,
--       append-only denetim logu, e-posta outbox ve hiz siniri tablolarini
--       veritabani duzeyindeki kismi UNIQUE, CHECK ve trigger kisitlariyla kurar.
-- ============================================================================

-- Enum turleri
CREATE TYPE "UserStatus" AS ENUM ('active', 'inactive');
CREATE TYPE "RoleScope" AS ENUM ('global', 'event');
CREATE TYPE "EventStatus" AS ENUM ('draft', 'published', 'archived');
CREATE TYPE "TokenPurpose" AS ENUM ('reset', 'activation');
CREATE TYPE "AuditOutcome" AS ENUM ('success', 'denied', 'failure');
CREATE TYPE "OutboxStatus" AS ENUM ('pending', 'processing', 'sent', 'failed');

-- Rol sozlugu (genisletilebilir veri yapisi)
CREATE TABLE "role_definitions" (
  "code" TEXT NOT NULL,
  "label" TEXT NOT NULL,
  "scope" "RoleScope" NOT NULL,
  "is_system" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "role_definitions_pkey" PRIMARY KEY ("code")
);

-- Temel etkinlik baglam tablosu (Faz 2'de genisletilecek)
CREATE TABLE "events" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "slug" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "status" "EventStatus" NOT NULL DEFAULT 'draft',
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "events_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "events_slug_key" ON "events" ("slug");

-- Kullanicilar
CREATE TABLE "users" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "email" TEXT NOT NULL,
  "full_name" TEXT NOT NULL,
  "phone" TEXT,
  "bio" TEXT,
  "status" "UserStatus" NOT NULL DEFAULT 'active',
  "must_change_password" BOOLEAN NOT NULL DEFAULT false,
  "password_hash" TEXT NOT NULL,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "users_email_key" ON "users" ("email");

-- E-posta degerinin her zaman kucuk harf saklanmasini DB seviyesinde zorunlu kilar
ALTER TABLE "users"
  ADD CONSTRAINT "chk_users_email_lowercase"
  CHECK ("email" = LOWER("email"));

-- Oturumlar (yalnizca SHA-256 token hash'i saklanir)
CREATE TABLE "sessions" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "user_id" UUID NOT NULL,
  "token_hash" TEXT NOT NULL,
  "ip_address" TEXT,
  "user_agent" TEXT,
  "expires_at" TIMESTAMPTZ(6) NOT NULL,
  "revoked_at" TIMESTAMPTZ(6),
  "last_seen_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "sessions_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "sessions_token_hash_key" ON "sessions" ("token_hash");
CREATE INDEX "idx_sessions_user_id" ON "sessions" ("user_id");

-- Tek kullanımlik tokenlar (reset / activation)
CREATE TABLE "one_time_tokens" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "user_id" UUID NOT NULL,
  "purpose" "TokenPurpose" NOT NULL,
  "token_hash" TEXT NOT NULL,
  "expires_at" TIMESTAMPTZ(6) NOT NULL,
  "used_at" TIMESTAMPTZ(6),
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "one_time_tokens_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "one_time_tokens_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "one_time_tokens_token_hash_key" ON "one_time_tokens" ("token_hash");
CREATE INDEX "idx_one_time_tokens_user_id" ON "one_time_tokens" ("user_id");

-- ELLE SQL KISITI 1 (Prisma ifade edemez):
-- Her kullanicinin ayni amac (reset/activation) icin ayni anda yalnizca 1 aktif
-- (used_at IS NULL) token'i olabilir; yeni token uretilirken eskisi gecersiz kilinir.
CREATE UNIQUE INDEX "uq_one_time_token_active_per_purpose"
  ON "one_time_tokens" ("user_id", "purpose")
  WHERE "used_at" IS NULL;

ALTER TABLE "one_time_tokens"
  ADD CONSTRAINT "chk_one_time_tokens_expiry_after_create"
  CHECK ("expires_at" > "created_at");

-- Etkinlik ve global rol atamalari
CREATE TABLE "role_assignments" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "user_id" UUID NOT NULL,
  "role_code" TEXT NOT NULL,
  "event_id" UUID,
  "assigned_by" UUID,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "role_assignments_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "role_assignments_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "role_assignments_role_code_fkey" FOREIGN KEY ("role_code") REFERENCES "role_definitions" ("code") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "role_assignments_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "events" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "role_assignments_assigned_by_fkey" FOREIGN KEY ("assigned_by") REFERENCES "users" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX "idx_role_assignments_user_id" ON "role_assignments" ("user_id");
CREATE INDEX "idx_role_assignments_event_id" ON "role_assignments" ("event_id");

-- ELLE SQL KISITI 2 (Prisma ifade edemez):
-- PostgreSQL'de NULL degerler standart UNIQUE indekslerde esit sayilmadigi icin
-- global roller (event_id IS NULL) mukerrer eklenebilirdi. Iki ayri kismi
-- UNIQUE indeks hem etkinlik bazli hem global rollerde mukerrerligi DB'de engeller.
CREATE UNIQUE INDEX "uq_role_assignment_scoped"
  ON "role_assignments" ("user_id", "role_code", "event_id")
  WHERE "event_id" IS NOT NULL;

CREATE UNIQUE INDEX "uq_role_assignment_global"
  ON "role_assignments" ("user_id", "role_code")
  WHERE "event_id" IS NULL;

-- Append-only denetim logu (gizli veri icermez)
CREATE TABLE "audit_logs" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "actor_user_id" UUID,
  "action" TEXT NOT NULL,
  "resource_type" TEXT NOT NULL,
  "resource_id" TEXT,
  "event_id" UUID,
  "outcome" "AuditOutcome" NOT NULL,
  "ip_address" TEXT,
  "metadata" JSONB NOT NULL DEFAULT '{}'::jsonb,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "audit_logs_actor_user_id_fkey" FOREIGN KEY ("actor_user_id") REFERENCES "users" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "audit_logs_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "events" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX "idx_audit_logs_actor_user_id" ON "audit_logs" ("actor_user_id");
CREATE INDEX "idx_audit_logs_event_id" ON "audit_logs" ("event_id");
CREATE INDEX "idx_audit_logs_created_at" ON "audit_logs" ("created_at");

-- ELLE SQL KISITI 3 (Prisma ifade edemez):
-- Denetim kayitlarinin gecmise donuk degistirilmesini veya silinmesini engeller.
CREATE OR REPLACE FUNCTION "prevent_audit_log_mutation"()
RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'audit_logs tablosu append-only dir; % islemi yasaktir.', TG_OP;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER "trg_audit_logs_immutable"
  BEFORE UPDATE OR DELETE ON "audit_logs"
  FOR EACH ROW
  EXECUTE FUNCTION "prevent_audit_log_mutation"();

-- E-posta outbox kuyrugu
CREATE TABLE "email_outbox" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "recipient_email" TEXT NOT NULL,
  "template_key" TEXT NOT NULL,
  "subject" TEXT NOT NULL,
  "encrypted_payload" TEXT,
  "status" "OutboxStatus" NOT NULL DEFAULT 'pending',
  "attempt_count" INTEGER NOT NULL DEFAULT 0,
  "last_error" TEXT,
  "next_retry_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "sent_at" TIMESTAMPTZ(6),
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "email_outbox_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "idx_email_outbox_status_retry" ON "email_outbox" ("status", "next_retry_at");

-- Hesap + IP bazli hiz siniri sayaclari
CREATE TABLE "auth_rate_limits" (
  "bucket_key" TEXT NOT NULL,
  "fail_count" INTEGER NOT NULL DEFAULT 0,
  "window_expires_at" TIMESTAMPTZ(6) NOT NULL,
  "blocked_until" TIMESTAMPTZ(6),
  CONSTRAINT "auth_rate_limits_pkey" PRIMARY KEY ("bucket_key")
);

-- Yerlesik sistem rolleri (veri olarak genisletilebilir)
INSERT INTO "role_definitions" ("code", "label", "scope", "is_system") VALUES
  ('system_admin', 'Sistem Yöneticisi', 'global', true),
  ('organizer', 'Organizatör', 'event', true),
  ('instructor', 'Eğitmen', 'event', true),
  ('assistant_instructor', 'Yardımcı Eğitmen', 'event', true),
  ('jury', 'Jüri', 'event', true),
  ('participant', 'Katılımcı', 'event', true),
  ('applicant', 'Başvuru Sahibi', 'global', true);
