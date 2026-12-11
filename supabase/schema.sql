-- FundTrace Demo Schema (Simulated Data Only)
-- Tables: accounts, transactions, decisions, clock
-- RPCs: transfer(from_id, to_id, amount, channel), reset_demo(), report_1930()

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS accounts (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  role TEXT NOT NULL,
  bank TEXT NOT NULL,
  balance INTEGER NOT NULL CHECK (balance >= 0),
  opening_balance INTEGER NOT NULL CHECK (opening_balance >= 0)
);

CREATE TABLE IF NOT EXISTS transactions (
  id TEXT PRIMARY KEY,
  ts INTEGER NOT NULL,
  from_id TEXT NOT NULL REFERENCES accounts(id),
  to_id TEXT NOT NULL REFERENCES accounts(id),
  amount INTEGER NOT NULL CHECK (amount > 0),
  channel TEXT NOT NULL CHECK (channel IN ('UPI', 'IMPS', 'NEFT'))
);

CREATE TABLE IF NOT EXISTS decisions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id TEXT NOT NULL REFERENCES accounts(id),
  hold INTEGER NOT NULL CHECK (hold >= 0),
  provable INTEGER NOT NULL CHECK (provable >= 0),
  contested INTEGER NOT NULL CHECK (contested >= 0),
  free INTEGER NOT NULL CHECK (free >= 0),
  reason TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS clock (
  id INTEGER PRIMARY KEY DEFAULT 1,
  sim_minutes INTEGER NOT NULL DEFAULT 0,
  reported_1930 BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE SEQUENCE IF NOT EXISTS tx_id_seq START 101;

-- Atomic single-transaction transfer function
CREATE OR REPLACE FUNCTION transfer(
  from_id TEXT,
  to_id TEXT,
  amount INTEGER,
  channel TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_from accounts%ROWTYPE;
  v_to accounts%ROWTYPE;
  v_first_id TEXT;
  v_second_id TEXT;
  v_ts INTEGER;
  v_tx_id TEXT;
  v_tx transactions%ROWTYPE;
BEGIN
  IF amount IS NULL OR amount <= 0 THEN
    RETURN jsonb_build_object('ok', false, 'tx', null, 'reason', 'Amount must be greater than zero.');
  END IF;

  IF channel IS NULL OR channel NOT IN ('UPI', 'IMPS', 'NEFT') THEN
    RETURN jsonb_build_object('ok', false, 'tx', null, 'reason', 'Channel must be UPI, IMPS, or NEFT.');
  END IF;

  IF from_id IS NULL OR to_id IS NULL OR from_id = to_id THEN
    RETURN jsonb_build_object('ok', false, 'tx', null, 'reason', 'Cannot transfer to the same account.');
  END IF;

  -- Lock accounts in deterministic order to avoid deadlocks
  IF from_id < to_id THEN
    v_first_id := from_id;
    v_second_id := to_id;
  ELSE
    v_first_id := to_id;
    v_second_id := from_id;
  END IF;

  PERFORM 1 FROM accounts WHERE id = v_first_id FOR UPDATE;
  PERFORM 1 FROM accounts WHERE id = v_second_id FOR UPDATE;

  SELECT * INTO v_from FROM accounts WHERE id = from_id;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'tx', null, 'reason', 'Sender account not found.');
  END IF;

  SELECT * INTO v_to FROM accounts WHERE id = to_id;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'tx', null, 'reason', 'Receiver account not found.');
  END IF;

  IF v_from.balance < amount THEN
    RETURN jsonb_build_object('ok', false, 'tx', null, 'reason', 'Insufficient balance (overdraft rejected).');
  END IF;

  UPDATE clock
  SET sim_minutes = sim_minutes + 5
  WHERE id = 1
  RETURNING sim_minutes INTO v_ts;

  IF v_ts IS NULL THEN
    INSERT INTO clock (id, sim_minutes, reported_1930)
    VALUES (1, 5, FALSE)
    RETURNING sim_minutes INTO v_ts;
  END IF;

  v_tx_id := 'T' || nextval('tx_id_seq');

  INSERT INTO transactions (id, ts, from_id, to_id, amount, channel)
  VALUES (v_tx_id, v_ts, from_id, to_id, amount, channel)
  RETURNING * INTO v_tx;

  UPDATE accounts SET balance = balance - amount WHERE id = from_id;
  UPDATE accounts SET balance = balance + amount WHERE id = to_id;

  RETURN jsonb_build_object(
    'ok', true,
    'tx', to_jsonb(v_tx),
    'reason', null
  );
END;
$$;

-- Restore demo seed
CREATE OR REPLACE FUNCTION reset_demo()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  DELETE FROM decisions;
  DELETE FROM transactions;
  DELETE FROM accounts;
  DELETE FROM clock;

  PERFORM setval('tx_id_seq', 100, true);

  INSERT INTO clock (id, sim_minutes, reported_1930)
  VALUES (1, 0, FALSE);

  INSERT INTO accounts (id, name, role, bank, balance, opening_balance) VALUES
    ('victim', 'Aarav Sharma', 'Normal customer', 'Horizon Bank', 60000, 60000),
    ('fraudster', 'Vikram Rao', 'Fraud account', 'Metro Pay Bank', 2000, 2000),
    ('mule', 'Suresh Verma', 'Mule account', 'Apex Bank', 8000, 8000),
    ('ravi', 'Ravi''s Shop', 'Innocent merchant', 'Janata Coop Bank', 10000, 10000),
    ('judge', 'Honest Customer', 'Judge customer', 'Crest Bank', 30000, 30000),
    ('supplier', 'Ramesh Patel', 'Wholesale supplier', 'TradeLink Bank', 0, 0);

  RETURN jsonb_build_object('ok', true);
END;
$$;

-- Register a new beneficiary/payee from the Phone App
CREATE OR REPLACE FUNCTION add_payee(
  p_name TEXT,
  p_bank TEXT DEFAULT 'External Bank'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_id TEXT;
  v_acc accounts%ROWTYPE;
BEGIN
  IF p_name IS NULL OR length(trim(p_name)) = 0 THEN
    RETURN jsonb_build_object('ok', false, 'account', null, 'reason', 'Recipient name is required.');
  END IF;

  v_id := 'payee-' || substr(md5(random()::text || clock_timestamp()::text), 1, 8);

  INSERT INTO accounts (id, name, role, bank, balance, opening_balance)
  VALUES (
    v_id,
    trim(p_name),
    'External recipient',
    COALESCE(NULLIF(trim(p_bank), ''), 'External Bank'),
    0,
    0
  )
  RETURNING * INTO v_acc;

  RETURN jsonb_build_object('ok', true, 'account', to_jsonb(v_acc), 'reason', null);
END;
$$;

-- Mark Victim 1930 report active
CREATE OR REPLACE FUNCTION report_1930()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE clock SET reported_1930 = TRUE WHERE id = 1;
  RETURN jsonb_build_object('ok', true);
END;
$$;

-- Enable anonymous access for demo tables only
ALTER TABLE accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE decisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE clock ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS anon_accounts_all ON accounts;
CREATE POLICY anon_accounts_all ON accounts FOR ALL TO anon USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS anon_transactions_all ON transactions;
CREATE POLICY anon_transactions_all ON transactions FOR ALL TO anon USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS anon_decisions_all ON decisions;
CREATE POLICY anon_decisions_all ON decisions FOR ALL TO anon USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS anon_clock_all ON clock;
CREATE POLICY anon_clock_all ON clock FOR ALL TO anon USING (true) WITH CHECK (true);

GRANT USAGE ON SCHEMA public TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON accounts, transactions, decisions, clock TO anon;
GRANT EXECUTE ON FUNCTION transfer(TEXT, TEXT, INTEGER, TEXT) TO anon;
GRANT EXECUTE ON FUNCTION reset_demo() TO anon;
GRANT EXECUTE ON FUNCTION report_1930() TO anon;
GRANT EXECUTE ON FUNCTION add_payee(TEXT, TEXT) TO anon;

-- Enable Realtime
ALTER TABLE accounts REPLICA IDENTITY FULL;
ALTER TABLE transactions REPLICA IDENTITY FULL;
ALTER TABLE decisions REPLICA IDENTITY FULL;
ALTER TABLE clock REPLICA IDENTITY FULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'accounts'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE accounts;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'transactions'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE transactions;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'decisions'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE decisions;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'clock'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE clock;
  END IF;
END $$;

-- Initialize seed immediately
SELECT reset_demo();
