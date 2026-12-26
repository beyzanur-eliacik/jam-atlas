-- CreateEnum
CREATE TYPE "HeartbeatHealth" AS ENUM ('ACTIVE', 'SLOW', 'SILENT');

-- AlterTable
ALTER TABLE "CreativeInput" ADD COLUMN     "colors" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "concepts" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "oneLiner" TEXT;

-- AlterTable
ALTER TABLE "Team" ADD COLUMN     "githubRepoUrl" TEXT,
ADD COLUMN     "heartbeatStale" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "heartbeatStatus" "HeartbeatHealth" NOT NULL DEFAULT 'SILENT',
ADD COLUMN     "heartbeatUpdatedAt" TIMESTAMP(3),
ADD COLUMN     "lastCommitAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "JamConfig" (
    "id" UUID NOT NULL,
    "eventId" UUID NOT NULL,
    "randomSeed" INTEGER NOT NULL DEFAULT 42,
    "weightTechOverlap" DOUBLE PRECISION NOT NULL DEFAULT 1.0,
    "enableTechOverlap" BOOLEAN NOT NULL DEFAULT true,
    "weightSkillBalance" DOUBLE PRECISION NOT NULL DEFAULT 1.0,
    "enableSkillBalance" BOOLEAN NOT NULL DEFAULT true,
    "weightColorHarmony" DOUBLE PRECISION NOT NULL DEFAULT 0.8,
    "enableColorHarmony" BOOLEAN NOT NULL DEFAULT true,
    "weightConceptMatch" DOUBLE PRECISION NOT NULL DEFAULT 0.8,
    "enableConceptMatch" BOOLEAN NOT NULL DEFAULT true,
    "weightDiversity" DOUBLE PRECISION NOT NULL DEFAULT 1.0,
    "enableDiversity" BOOLEAN NOT NULL DEFAULT true,
    "weightNewAcquaintance" DOUBLE PRECISION NOT NULL DEFAULT 1.2,
    "enableNewAcquaintance" BOOLEAN NOT NULL DEFAULT true,
    "activeThresholdHours" INTEGER NOT NULL DEFAULT 12,
    "slowThresholdHours" INTEGER NOT NULL DEFAULT 36,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "JamConfig_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "JamConfig_eventId_key" ON "JamConfig"("eventId");

-- AddForeignKey
ALTER TABLE "JamConfig" ADD CONSTRAINT "JamConfig_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "events"("id") ON DELETE CASCADE ON UPDATE CASCADE;
