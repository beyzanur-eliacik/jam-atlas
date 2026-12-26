-- Jam yarisma temasi ve sunucu saatiyle aciklanma kilidi (Kabul Testi 11)
ALTER TABLE "JamConfig"
  ADD COLUMN IF NOT EXISTS "jamThemeTitle" TEXT,
  ADD COLUMN IF NOT EXISTS "jamThemeDescription" TEXT,
  ADD COLUMN IF NOT EXISTS "jamThemeRevealAt" TIMESTAMP(3);
