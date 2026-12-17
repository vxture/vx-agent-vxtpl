-- Product-owned durable state for the installed AI Framework Server.
CREATE SCHEMA IF NOT EXISTS vxtpl_ai;

CREATE TABLE IF NOT EXISTS vxtpl_ai.scope_state (
  scope_key VARCHAR(67) PRIMARY KEY CHECK (scope_key ~ '^ai:[a-f0-9]{64}$'),
  version   BIGINT NOT NULL CHECK (version BETWEEN 1 AND 9007199254740991),
  value     TEXT NOT NULL CHECK (char_length(value) BETWEEN 1 AND 16777216)
);

GRANT USAGE ON SCHEMA vxtpl_ai TO vxtpl_svc;
REVOKE ALL ON vxtpl_ai.scope_state FROM PUBLIC, vxtpl_svc;
GRANT SELECT, INSERT ON vxtpl_ai.scope_state TO vxtpl_svc;
GRANT UPDATE (version, value) ON vxtpl_ai.scope_state TO vxtpl_svc;
