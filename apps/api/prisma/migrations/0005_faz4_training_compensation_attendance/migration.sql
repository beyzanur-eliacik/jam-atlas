-- Faz 4: Eğitim kampı, eğitmen ücret/hakediş defteri (append-only) ve yoklama

CREATE TYPE "SessionInstructorRole" AS ENUM ('LEAD', 'ASSISTANT');
CREATE TYPE "MaterialType" AS ENUM ('NOTE', 'SLIDE', 'PDF', 'CODE', 'VIDEO', 'LINK');
CREATE TYPE "PayoutEntryType" AS ENUM ('ORIGINAL', 'ADJUSTMENT');
CREATE TYPE "PayoutStatus" AS ENUM ('PENDING', 'APPROVED', 'PAID');
CREATE TYPE "AttendanceStatus" AS ENUM ('PRESENT', 'LATE', 'EXCUSED', 'ABSENT');
CREATE TYPE "AttendanceMethod" AS ENUM ('MANUAL', 'QR');

CREATE TABLE "training_sessions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "event_id" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "starts_at" TIMESTAMP(3) NOT NULL,
    "ends_at" TIMESTAMP(3) NOT NULL,
    "planned_minutes" INTEGER NOT NULL,
    "actual_minutes" INTEGER,
    "location" TEXT,
    "is_attendance_required" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "training_sessions_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "training_sessions_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "events"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "training_sessions_event_id_starts_at_idx" ON "training_sessions"("event_id", "starts_at");

CREATE TABLE "session_instructors" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "session_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "role" "SessionInstructorRole" NOT NULL DEFAULT 'LEAD',
    "assigned_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "session_instructors_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "session_instructors_session_id_user_id_key" UNIQUE ("session_id", "user_id"),
    CONSTRAINT "session_instructors_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "training_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "session_instructors_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE "session_materials" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "session_id" UUID NOT NULL,
    "uploaded_by_id" UUID NOT NULL,
    "type" "MaterialType" NOT NULL,
    "title" TEXT NOT NULL,
    "url" TEXT,
    "stored_file_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "session_materials_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "session_materials_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "training_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "session_materials_uploaded_by_id_fkey" FOREIGN KEY ("uploaded_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE "session_questions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "session_id" UUID NOT NULL,
    "author_id" UUID NOT NULL,
    "question" TEXT NOT NULL,
    "answer" TEXT,
    "answered_by_id" UUID,
    "answered_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "session_questions_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "session_questions_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "training_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "session_questions_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE "session_evaluations" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "session_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "rating" INTEGER NOT NULL CHECK ("rating" >= 1 AND "rating" <= 5),
    "comment" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "session_evaluations_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "session_evaluations_session_id_user_id_key" UNIQUE ("session_id", "user_id"),
    CONSTRAINT "session_evaluations_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "training_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "session_evaluations_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE "instructor_rate_cards" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "event_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "session_id" UUID,
    "role_type" "SessionInstructorRole" NOT NULL DEFAULT 'LEAD',
    "hourly_rate" DECIMAL(10, 2) NOT NULL CHECK ("hourly_rate" >= 0),
    "currency" TEXT NOT NULL DEFAULT 'TRY',
    "effective_from" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_by_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "instructor_rate_cards_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "instructor_rate_cards_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "events"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "instructor_rate_cards_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "instructor_rate_cards_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "training_sessions"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX "instructor_rate_cards_event_user_idx" ON "instructor_rate_cards"("event_id", "user_id", "effective_from" DESC);

CREATE TABLE "instructor_payout_ledger" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "event_id" UUID NOT NULL,
    "session_id" UUID NOT NULL,
    "instructor_id" UUID NOT NULL,
    "ref_ledger_id" UUID,
    "entry_type" "PayoutEntryType" NOT NULL DEFAULT 'ORIGINAL',
    "applied_hourly_rate" DECIMAL(10, 2) NOT NULL,
    "applied_minutes" INTEGER NOT NULL,
    "amount" DECIMAL(10, 2) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'TRY',
    "status" "PayoutStatus" NOT NULL DEFAULT 'PENDING',
    "note" TEXT,
    "created_by_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "instructor_payout_ledger_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "instructor_payout_ledger_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "events"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "instructor_payout_ledger_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "training_sessions"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "instructor_payout_ledger_instructor_id_fkey" FOREIGN KEY ("instructor_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "instructor_payout_ledger_ref_ledger_id_fkey" FOREIGN KEY ("ref_ledger_id") REFERENCES "instructor_payout_ledger"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE INDEX "instructor_payout_ledger_event_instructor_idx" ON "instructor_payout_ledger"("event_id", "instructor_id");

CREATE OR REPLACE FUNCTION prevent_payout_ledger_mutation()
RETURNS TRIGGER AS $$
BEGIN
    RAISE EXCEPTION 'instructor_payout_ledger is append-only; UPDATE and DELETE are forbidden';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER "trg_instructor_payout_ledger_immutable"
BEFORE UPDATE OR DELETE ON "instructor_payout_ledger"
FOR EACH ROW EXECUTE FUNCTION prevent_payout_ledger_mutation();

CREATE TABLE "attendance_qr_tokens" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "session_id" UUID NOT NULL,
    "token_hash" TEXT NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "revoked_at" TIMESTAMP(3),
    "created_by_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "attendance_qr_tokens_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "attendance_qr_tokens_token_hash_key" UNIQUE ("token_hash"),
    CONSTRAINT "attendance_qr_tokens_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "training_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE "attendance_records" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "session_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "status" "AttendanceStatus" NOT NULL DEFAULT 'PRESENT',
    "method" "AttendanceMethod" NOT NULL DEFAULT 'MANUAL',
    "note" TEXT,
    "recorded_by_id" UUID,
    "recorded_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "attendance_records_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "attendance_records_session_id_user_id_key" UNIQUE ("session_id", "user_id"),
    CONSTRAINT "attendance_records_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "training_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "attendance_records_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE "attendance_audit_logs" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "record_id" UUID NOT NULL,
    "previous_status" "AttendanceStatus",
    "new_status" "AttendanceStatus" NOT NULL,
    "changed_by_id" UUID NOT NULL,
    "reason" TEXT,
    "changed_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "attendance_audit_logs_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "attendance_audit_logs_record_id_fkey" FOREIGN KEY ("record_id") REFERENCES "attendance_records"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

ALTER TABLE "events" ADD COLUMN IF NOT EXISTS "attendance_threshold_percent" INTEGER NOT NULL DEFAULT 75;
