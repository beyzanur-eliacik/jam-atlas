-- ============================================================================
-- Migrasyon: <XXXX_kisa_aciklama>
-- Ilgili Faz / Madde: <Faz X / PDF Madde YY>
-- Amac: <Bu kisitin Prisma ile neden ifade edilemedigini ve hangi is kuralini
--        veritabani seviyesinde korudugunu aciklayin>
-- ============================================================================

-- Ornek 1: Kismi UNIQUE indeks
-- CREATE UNIQUE INDEX IF NOT EXISTS "uq_example_active"
--   ON "example_table" ("user_id")
--   WHERE "revoked_at" IS NULL;

-- Ornek 2: CHECK kisiti
-- ALTER TABLE "example_table"
--   ADD CONSTRAINT "chk_example_positive_amount"
--   CHECK ("amount" >= 0);

-- Ornek 3: Append-only koruma trigger'i
-- CREATE OR REPLACE FUNCTION prevent_row_mutation()
-- RETURNS TRIGGER AS $$
-- BEGIN
--   RAISE EXCEPTION 'Bu tablo append-only dir; % islemi yasaktir.', TG_OP;
-- END;
-- $$ LANGUAGE plpgsql;
