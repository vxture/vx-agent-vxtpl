import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join, resolve } from "node:path";
import { test } from "node:test";

const root = resolve(import.meta.dirname, "../..");

test("db-init verify never sends DDL and reports existing or absent migration history", t => {
  const directory = mkdtempSync(join(tmpdir(), "db-init-verify-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  writeFileSync(join(directory, "psql"), `#!/usr/bin/env bash
set -eu
case "$*" in
  *"SELECT to_regclass"*) printf '%s\\n' "$LEDGER_PRESENT" ;;
  *"SELECT count(*)"*) echo 4 ;;
  *"SELECT 1 FROM"*"'baseline'"*) echo 1 ;;
  *"SELECT 1 FROM"*) ;;
  *"FROM information_schema.tables"*"vxtpl_ai"*) echo vxtpl_ai.scope_state ;;
  *"SELECT rolname, rolcanlogin FROM pg_roles"*) echo "vxtpl_svc can login" ;;
  *"SELECT name, applied_at"*) ;;
  *) echo "Unexpected or mutating psql call" >&2; exit 90 ;;
esac
`, { mode: 0o755 });
  const fixture = {
    ...process.env,
    PATH: directory + delimiter + process.env.PATH,
    REPO_DIR: "deploy",
    ENV_FILE: "/no-product-fixture.env",
    ACTION: "verify",
    DB_URL: "fixture",
    DB_ENV: "prod",
    SNAKE: "vxtpl",
    PROJECT_NAME: "vxtpl",
  };
  function verify(present) {
    return execFileSync(process.env.BASH ?? "bash", ["deploy/db-init-remote.sh"], {
      cwd: root, env: { ...fixture, LEDGER_PRESENT: present }, encoding: "utf8",
    });
  }
  assert.match(verify("f"), /ledger: absent, migration history unverified/);
  const result = verify("t");
  assert.match(result, /vxtpl_ai\.scope_state/);
  assert.match(result, /vxtpl_svc can login/);
  assert.match(result, /pending: 0005_ai_scope_state/);
  assert.doesNotMatch(result, /pending: baseline/);
});
