-- Backfill existing references with the same expiry window as new uploads.
ALTER TABLE vxtpl_ai.attachment
  ADD COLUMN IF NOT EXISTS expires_at TIMESTAMPTZ NOT NULL DEFAULT (now() + interval '168 hours');

-- The runtime can reclaim expired content without a table DELETE grant.
CREATE OR REPLACE FUNCTION vxtpl_ai.prune_expired_attachments(attachment_owner text)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = pg_catalog
AS $$
  DELETE FROM vxtpl_ai.attachment
  WHERE owner_key = attachment_owner AND expires_at <= statement_timestamp();
$$;

REVOKE ALL ON FUNCTION vxtpl_ai.prune_expired_attachments(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION vxtpl_ai.prune_expired_attachments(text) TO vxtpl_svc;
