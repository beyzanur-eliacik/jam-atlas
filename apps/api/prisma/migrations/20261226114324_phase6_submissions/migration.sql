-- CreateEnum
CREATE TYPE "SubmissionStatus" AS ENUM ('DRAFT', 'SUBMITTED', 'PUBLISHED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "BuildPlatform" AS ENUM ('WEB', 'WINDOWS', 'MACOS', 'LINUX', 'ANDROID');

-- CreateTable
CREATE TABLE "GameSubmission" (
    "id" UUID NOT NULL,
    "eventId" UUID NOT NULL,
    "teamId" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "description" TEXT,
    "status" "SubmissionStatus" NOT NULL DEFAULT 'DRAFT',
    "coverUrl" TEXT,
    "repoUrl" TEXT,
    "videoUrl" TEXT,
    "submittedAt" TIMESTAMP(3),
    "publishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GameSubmission_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GameBuild" (
    "id" UUID NOT NULL,
    "submissionId" UUID NOT NULL,
    "platform" "BuildPlatform" NOT NULL DEFAULT 'WEB',
    "version" TEXT NOT NULL DEFAULT '1.0.0',
    "entryUrl" TEXT NOT NULL,
    "isPlayable" BOOLEAN NOT NULL DEFAULT true,
    "sandboxFlags" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "GameBuild_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "GameSubmission_eventId_status_idx" ON "GameSubmission"("eventId", "status");

-- CreateIndex
CREATE INDEX "GameSubmission_teamId_idx" ON "GameSubmission"("teamId");

-- CreateIndex
CREATE UNIQUE INDEX "GameSubmission_eventId_slug_key" ON "GameSubmission"("eventId", "slug");

-- CreateIndex
CREATE INDEX "GameBuild_submissionId_idx" ON "GameBuild"("submissionId");

-- AddForeignKey
ALTER TABLE "GameSubmission" ADD CONSTRAINT "GameSubmission_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "events"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GameSubmission" ADD CONSTRAINT "GameSubmission_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "Team"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GameBuild" ADD CONSTRAINT "GameBuild_submissionId_fkey" FOREIGN KEY ("submissionId") REFERENCES "GameSubmission"("id") ON DELETE CASCADE ON UPDATE CASCADE;
