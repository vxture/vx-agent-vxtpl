ALTER TABLE local_usage.raw
  ADD COLUMN IF NOT EXISTS next_attempt_at TIMESTAMPTZ;

GRANT UPDATE (next_attempt_at) ON local_usage.raw TO vxtpl_svc;
