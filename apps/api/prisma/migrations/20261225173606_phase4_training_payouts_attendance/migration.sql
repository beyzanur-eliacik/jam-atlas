/*
  Warnings:

  - You are about to drop the column `attendance_threshold_percent` on the `events` table. All the data in the column will be lost.
  - You are about to drop the `attendance_audit_logs` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `attendance_qr_tokens` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `attendance_records` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `instructor_payout_ledger` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `instructor_rate_cards` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `session_evaluations` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `session_instructors` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `session_materials` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `session_questions` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `training_sessions` table. If the table is not empty, all the data it contains will be lost.

*/
-- CreateEnum
CREATE TYPE "TrainingInstructorRole" AS ENUM ('LEAD', 'ASSISTANT');

-- CreateEnum
CREATE TYPE "SessionMaterialType" AS ENUM ('NOTE', 'SLIDE', 'PDF', 'CODE', 'VIDEO', 'LINK');

-- DropForeignKey
ALTER TABLE "attendance_audit_logs" DROP CONSTRAINT "attendance_audit_logs_record_id_fkey";

-- DropForeignKey
ALTER TABLE "attendance_qr_tokens" DROP CONSTRAINT "attendance_qr_tokens_session_id_fkey";

-- DropForeignKey
ALTER TABLE "attendance_records" DROP CONSTRAINT "attendance_records_session_id_fkey";

-- DropForeignKey
ALTER TABLE "attendance_records" DROP CONSTRAINT "attendance_records_user_id_fkey";

-- DropForeignKey
ALTER TABLE "instructor_payout_ledger" DROP CONSTRAINT "instructor_payout_ledger_event_id_fkey";

-- DropForeignKey
ALTER TABLE "instructor_payout_ledger" DROP CONSTRAINT "instructor_payout_ledger_instructor_id_fkey";

-- DropForeignKey
ALTER TABLE "instructor_payout_ledger" DROP CONSTRAINT "instructor_payout_ledger_ref_ledger_id_fkey";

-- DropForeignKey
ALTER TABLE "instructor_payout_ledger" DROP CONSTRAINT "instructor_payout_ledger_session_id_fkey";

-- DropForeignKey
ALTER TABLE "instructor_rate_cards" DROP CONSTRAINT "instructor_rate_cards_event_id_fkey";

-- DropForeignKey
ALTER TABLE "instructor_rate_cards" DROP CONSTRAINT "instructor_rate_cards_session_id_fkey";

-- DropForeignKey
ALTER TABLE "instructor_rate_cards" DROP CONSTRAINT "instructor_rate_cards_user_id_fkey";

-- DropForeignKey
ALTER TABLE "session_evaluations" DROP CONSTRAINT "session_evaluations_session_id_fkey";

-- DropForeignKey
ALTER TABLE "session_evaluations" DROP CONSTRAINT "session_evaluations_user_id_fkey";

-- DropForeignKey
ALTER TABLE "session_instructors" DROP CONSTRAINT "session_instructors_session_id_fkey";

-- DropForeignKey
ALTER TABLE "session_instructors" DROP CONSTRAINT "session_instructors_user_id_fkey";

-- DropForeignKey
ALTER TABLE "session_materials" DROP CONSTRAINT "session_materials_session_id_fkey";

-- DropForeignKey
ALTER TABLE "session_materials" DROP CONSTRAINT "session_materials_uploaded_by_id_fkey";

-- DropForeignKey
ALTER TABLE "session_questions" DROP CONSTRAINT "session_questions_author_id_fkey";

-- DropForeignKey
ALTER TABLE "session_questions" DROP CONSTRAINT "session_questions_session_id_fkey";

-- DropForeignKey
ALTER TABLE "training_sessions" DROP CONSTRAINT "training_sessions_event_id_fkey";

-- AlterTable
ALTER TABLE "announcements" ALTER COLUMN "id" DROP DEFAULT;

-- AlterTable
ALTER TABLE "application_form_settings" ALTER COLUMN "id" DROP DEFAULT,
ALTER COLUMN "updated_at" DROP DEFAULT;

-- AlterTable
ALTER TABLE "application_reviews" ALTER COLUMN "id" DROP DEFAULT,
ALTER COLUMN "updated_at" DROP DEFAULT;

-- AlterTable
ALTER TABLE "applications" ALTER COLUMN "id" DROP DEFAULT,
ALTER COLUMN "updated_at" DROP DEFAULT;

-- AlterTable
ALTER TABLE "audit_logs" ALTER COLUMN "id" DROP DEFAULT;

-- AlterTable
ALTER TABLE "email_outbox" ALTER COLUMN "id" DROP DEFAULT;

-- AlterTable
ALTER TABLE "email_templates" ALTER COLUMN "id" DROP DEFAULT,
ALTER COLUMN "updated_at" DROP DEFAULT;

-- AlterTable
ALTER TABLE "event_faqs" ALTER COLUMN "id" DROP DEFAULT;

-- AlterTable
ALTER TABLE "event_schedule_items" ALTER COLUMN "id" DROP DEFAULT;

-- AlterTable
ALTER TABLE "event_theme_snapshots" ALTER COLUMN "id" DROP DEFAULT;

-- AlterTable
ALTER TABLE "events" DROP COLUMN "attendance_threshold_percent",
ALTER COLUMN "id" DROP DEFAULT,
ALTER COLUMN "updated_at" DROP DEFAULT;

-- AlterTable
ALTER TABLE "notifications" ALTER COLUMN "id" DROP DEFAULT;

-- AlterTable
ALTER TABLE "one_time_tokens" ALTER COLUMN "id" DROP DEFAULT;

-- AlterTable
ALTER TABLE "role_assignments" ALTER COLUMN "id" DROP DEFAULT;

-- AlterTable
ALTER TABLE "selection_criteria" ALTER COLUMN "id" DROP DEFAULT;

-- AlterTable
ALTER TABLE "sessions" ALTER COLUMN "id" DROP DEFAULT;

-- AlterTable
ALTER TABLE "stored_files" ALTER COLUMN "id" DROP DEFAULT;

-- AlterTable
ALTER TABLE "users" ALTER COLUMN "id" DROP DEFAULT,
ALTER COLUMN "updated_at" DROP DEFAULT;

-- DropTable
DROP TABLE "attendance_audit_logs";

-- DropTable
DROP TABLE "attendance_qr_tokens";

-- DropTable
DROP TABLE "attendance_records";

-- DropTable
DROP TABLE "instructor_payout_ledger";

-- DropTable
DROP TABLE "instructor_rate_cards";

-- DropTable
DROP TABLE "session_evaluations";

-- DropTable
DROP TABLE "session_instructors";

-- DropTable
DROP TABLE "session_materials";

-- DropTable
DROP TABLE "session_questions";

-- DropTable
DROP TABLE "training_sessions";

-- DropEnum
DROP TYPE "MaterialType";

-- DropEnum
DROP TYPE "SessionInstructorRole";

-- CreateTable
CREATE TABLE "TrainingSession" (
    "id" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "startsAt" TIMESTAMP(3) NOT NULL,
    "endsAt" TIMESTAMP(3) NOT NULL,
    "plannedMinutes" INTEGER NOT NULL,
    "actualMinutes" INTEGER,
    "location" TEXT,
    "isAttendanceRequired" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TrainingSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TrainingSessionInstructor" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "role" "TrainingInstructorRole" NOT NULL DEFAULT 'LEAD',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TrainingSessionInstructor_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SessionMaterial" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "uploadedById" TEXT NOT NULL,
    "type" "SessionMaterialType" NOT NULL,
    "title" TEXT NOT NULL,
    "url" TEXT,
    "storedFileId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SessionMaterial_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SessionQuestion" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "question" TEXT NOT NULL,
    "answer" TEXT,
    "answeredById" TEXT,
    "answeredAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SessionQuestion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SessionEvaluation" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "rating" INTEGER NOT NULL,
    "comment" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SessionEvaluation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InstructorRateCard" (
    "id" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "sessionId" TEXT,
    "roleType" "TrainingInstructorRole" NOT NULL DEFAULT 'LEAD',
    "hourlyRate" DECIMAL(12,2) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'TRY',
    "effectiveFrom" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "InstructorRateCard_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InstructorPayoutLedger" (
    "id" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "instructorId" TEXT NOT NULL,
    "refLedgerId" TEXT,
    "entryType" "PayoutEntryType" NOT NULL,
    "appliedHourlyRate" DECIMAL(12,2) NOT NULL,
    "appliedMinutes" INTEGER NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'TRY',
    "status" "PayoutStatus" NOT NULL DEFAULT 'PENDING',
    "note" TEXT,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "InstructorPayoutLedger_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AttendanceQrToken" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "revokedAt" TIMESTAMP(3),
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AttendanceQrToken_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AttendanceRecord" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "status" "AttendanceStatus" NOT NULL,
    "method" "AttendanceMethod" NOT NULL,
    "note" TEXT,
    "recordedById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AttendanceRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AttendanceAuditLog" (
    "id" TEXT NOT NULL,
    "recordId" TEXT NOT NULL,
    "previousStatus" "AttendanceStatus",
    "newStatus" "AttendanceStatus" NOT NULL,
    "changedById" TEXT NOT NULL,
    "reason" TEXT,
    "changedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AttendanceAuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "TrainingSession_eventId_idx" ON "TrainingSession"("eventId");

-- CreateIndex
CREATE INDEX "TrainingSessionInstructor_userId_idx" ON "TrainingSessionInstructor"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "TrainingSessionInstructor_sessionId_userId_key" ON "TrainingSessionInstructor"("sessionId", "userId");

-- CreateIndex
CREATE INDEX "SessionMaterial_sessionId_idx" ON "SessionMaterial"("sessionId");

-- CreateIndex
CREATE INDEX "SessionQuestion_sessionId_idx" ON "SessionQuestion"("sessionId");

-- CreateIndex
CREATE INDEX "SessionEvaluation_sessionId_idx" ON "SessionEvaluation"("sessionId");

-- CreateIndex
CREATE UNIQUE INDEX "SessionEvaluation_sessionId_userId_key" ON "SessionEvaluation"("sessionId", "userId");

-- CreateIndex
CREATE INDEX "InstructorRateCard_eventId_userId_idx" ON "InstructorRateCard"("eventId", "userId");

-- CreateIndex
CREATE INDEX "InstructorPayoutLedger_eventId_instructorId_idx" ON "InstructorPayoutLedger"("eventId", "instructorId");

-- CreateIndex
CREATE INDEX "InstructorPayoutLedger_sessionId_idx" ON "InstructorPayoutLedger"("sessionId");

-- CreateIndex
CREATE UNIQUE INDEX "AttendanceQrToken_tokenHash_key" ON "AttendanceQrToken"("tokenHash");

-- CreateIndex
CREATE INDEX "AttendanceQrToken_sessionId_idx" ON "AttendanceQrToken"("sessionId");

-- CreateIndex
CREATE INDEX "AttendanceRecord_userId_idx" ON "AttendanceRecord"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "AttendanceRecord_sessionId_userId_key" ON "AttendanceRecord"("sessionId", "userId");

-- CreateIndex
CREATE INDEX "AttendanceAuditLog_recordId_idx" ON "AttendanceAuditLog"("recordId");

-- AddForeignKey
ALTER TABLE "TrainingSessionInstructor" ADD CONSTRAINT "TrainingSessionInstructor_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "TrainingSession"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SessionMaterial" ADD CONSTRAINT "SessionMaterial_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "TrainingSession"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SessionQuestion" ADD CONSTRAINT "SessionQuestion_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "TrainingSession"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SessionEvaluation" ADD CONSTRAINT "SessionEvaluation_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "TrainingSession"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AttendanceQrToken" ADD CONSTRAINT "AttendanceQrToken_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "TrainingSession"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AttendanceRecord" ADD CONSTRAINT "AttendanceRecord_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "TrainingSession"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AttendanceAuditLog" ADD CONSTRAINT "AttendanceAuditLog_recordId_fkey" FOREIGN KEY ("recordId") REFERENCES "AttendanceRecord"("id") ON DELETE CASCADE ON UPDATE CASCADE;
