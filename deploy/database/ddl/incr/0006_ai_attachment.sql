-- Immutable, scope-owned UTF-8 reference text for the product assistant.
CREATE TABLE IF NOT EXISTS vxtpl_ai.attachment (
  id          UUID PRIMARY KEY,
  owner_key   VARCHAR(64) NOT NULL CHECK (owner_key ~ '^[a-f0-9]{64}$'),
  name        VARCHAR(255) NOT NULL,
  media_type  VARCHAR(64) NOT NULL CHECK (media_type IN ('text/plain', 'text/markdown')),
  bytes       INTEGER NOT NULL CHECK (bytes BETWEEN 1 AND 4096),
  content     TEXT NOT NULL CHECK (octet_length(content) = bytes)
);

CREATE INDEX IF NOT EXISTS idx_ai_attachment_owner ON vxtpl_ai.attachment (owner_key);
REVOKE ALL ON vxtpl_ai.attachment FROM PUBLIC, vxtpl_svc;
GRANT SELECT, INSERT ON vxtpl_ai.attachment TO vxtpl_svc;
