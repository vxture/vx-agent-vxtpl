-- Product-owned workforce action grants. Empty resource_key denotes a global
-- action; the application directory validates which actions accept a target.
-- A revoke deletes the row. A new grant gets a new immutable id.
CREATE TABLE IF NOT EXISTS local_authz.workforce_grant (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id    UUID NOT NULL,
  deployment_id VARCHAR(128) NOT NULL,
  environment   VARCHAR(16) NOT NULL,
  sub           VARCHAR(128) NOT NULL,
  action        VARCHAR(128) NOT NULL,
  resource_key  VARCHAR(512) NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT chk_workforce_grant_environment CHECK (environment IN ('stable', 'beta')),
  CONSTRAINT chk_workforce_grant_sub CHECK (sub ~ '^opr_[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$'),
  CONSTRAINT chk_workforce_grant_action CHECK (action ~ '^[a-z][a-z0-9_.:-]{0,127}$')
);

CREATE UNIQUE INDEX IF NOT EXISTS uidx_workforce_grant_target
  ON local_authz.workforce_grant (product_id, deployment_id, environment, sub, action, resource_key);

-- Append-only decision evidence. The stage distinguishes the local check
-- from the Framework's final workforce permission decision.
CREATE TABLE IF NOT EXISTS local_authz.workforce_permission_audit (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id        UUID NOT NULL,
  deployment_id     VARCHAR(128) NOT NULL,
  environment       VARCHAR(16) NOT NULL,
  sub               VARCHAR(128) NOT NULL,
  action            VARCHAR(128) NOT NULL,
  resource_key      VARCHAR(512),
  stage             VARCHAR(16) NOT NULL,
  result            VARCHAR(16) NOT NULL,
  platform_revision VARCHAR(128) NOT NULL,
  permission_stamp  VARCHAR(64),
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT chk_workforce_permission_audit_environment CHECK (environment IN ('stable', 'beta')),
  CONSTRAINT chk_workforce_permission_audit_result CHECK (result IN ('allowed', 'denied', 'unavailable')),
  CONSTRAINT chk_workforce_permission_audit_stage CHECK (
    (stage = 'local' AND permission_stamp IS NOT NULL)
    OR (stage = 'workforce' AND permission_stamp IS NULL AND result IN ('allowed', 'denied'))
  )
);

CREATE INDEX IF NOT EXISTS idx_workforce_permission_audit_recent
  ON local_authz.workforce_permission_audit (product_id, deployment_id, environment, created_at DESC);

-- Runtime can consume grants and append evidence. Grant administration and
-- audit reading use separately governed paths.
REVOKE ALL ON local_authz.workforce_grant, local_authz.workforce_permission_audit FROM PUBLIC, vxtpl_svc;
GRANT SELECT ON local_authz.workforce_grant TO vxtpl_svc;
GRANT INSERT ON local_authz.workforce_permission_audit TO vxtpl_svc;
