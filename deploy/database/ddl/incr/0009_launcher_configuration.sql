CREATE SCHEMA IF NOT EXISTS vxtpl_config;
CREATE TABLE IF NOT EXISTS vxtpl_config.config_profile (
 partition text NOT NULL, level text NOT NULL, scope text NOT NULL, revision bigint NOT NULL CHECK(revision>=1),
 values jsonb NOT NULL CHECK(jsonb_typeof(values)='object'), PRIMARY KEY(partition,level,scope)
);
CREATE TABLE IF NOT EXISTS vxtpl_config.config_version (
 partition text NOT NULL, level text NOT NULL, scope text NOT NULL, revision bigint NOT NULL CHECK(revision>=1),
 values jsonb NOT NULL CHECK(jsonb_typeof(values)='object'), schema_revision text NOT NULL,
 created_at timestamptz NOT NULL, created_by text NOT NULL, note text NOT NULL, restored_from bigint,
 request_id text NOT NULL, request_hash text NOT NULL, authority_stamp text NOT NULL,
 PRIMARY KEY(partition,level,scope,revision), UNIQUE(partition,created_by,request_id)
);
CREATE TABLE IF NOT EXISTS vxtpl_config.config_preview (
 partition text NOT NULL, level text NOT NULL, scope text NOT NULL, token uuid NOT NULL,
 fingerprint text NOT NULL, subject text NOT NULL, expires_at timestamptz NOT NULL,
 PRIMARY KEY(partition,token)
);
CREATE INDEX IF NOT EXISTS config_preview_expiry ON vxtpl_config.config_preview(expires_at);
CREATE TABLE IF NOT EXISTS vxtpl_config.config_audit_outbox (
 partition text NOT NULL, level text NOT NULL, scope text NOT NULL, revision bigint NOT NULL,
 subject text NOT NULL, request_id text NOT NULL, authority_stamp text NOT NULL, created_at timestamptz NOT NULL,
 plane text NOT NULL DEFAULT 'workforce' CHECK(plane IN ('customer','workforce')),
 PRIMARY KEY(partition,level,scope,revision)
);
ALTER TABLE vxtpl_config.config_audit_outbox ADD COLUMN IF NOT EXISTS plane text NOT NULL DEFAULT 'workforce' CHECK(plane IN ('customer','workforce'));

GRANT USAGE ON SCHEMA vxtpl_config TO vxtpl_svc;
REVOKE ALL ON ALL TABLES IN SCHEMA vxtpl_config FROM PUBLIC, vxtpl_svc;
GRANT SELECT, INSERT ON vxtpl_config.config_profile, vxtpl_config.config_version TO vxtpl_svc;
GRANT UPDATE (revision, values) ON vxtpl_config.config_profile TO vxtpl_svc;
GRANT SELECT, INSERT, DELETE ON vxtpl_config.config_preview TO vxtpl_svc;
GRANT INSERT ON vxtpl_config.config_audit_outbox TO vxtpl_svc;
