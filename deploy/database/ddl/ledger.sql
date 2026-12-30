-- The db-init ledger records the baseline and each applied increment.
CREATE SCHEMA IF NOT EXISTS vxtpl_meta;
CREATE TABLE IF NOT EXISTS vxtpl_meta.applied_ddl (
  name        TEXT PRIMARY KEY,
  applied_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  applied_by  TEXT NOT NULL DEFAULT 'db-init',
  git_sha     TEXT
);
