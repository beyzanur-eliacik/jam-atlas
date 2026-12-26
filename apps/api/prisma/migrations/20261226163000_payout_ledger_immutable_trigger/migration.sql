-- InstructorPayoutLedger append-only trigger (Faz 4 hakedis defteri degismezligi; Kabul Testi 16)
CREATE OR REPLACE FUNCTION prevent_instructor_payout_ledger_mutation()
RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'InstructorPayoutLedger is append-only; UPDATE and DELETE are forbidden';
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_instructor_payout_ledger_immutable ON "InstructorPayoutLedger";
CREATE TRIGGER trg_instructor_payout_ledger_immutable
BEFORE UPDATE OR DELETE ON "InstructorPayoutLedger"
FOR EACH ROW
EXECUTE FUNCTION prevent_instructor_payout_ledger_mutation();
