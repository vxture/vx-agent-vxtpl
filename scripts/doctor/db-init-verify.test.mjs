import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join, resolve } from "node:path";
import { test } from "node:test";

const root = resolve(import.meta.dirname, "../..");
const bash = process.env.BASH ?? "bash";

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
    return execFileSync(bash, ["deploy/db-init-remote.sh"], {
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

test("db-init checks the legacy catalog before writing and applies only later files", {
  skip: !existsSync(resolve(root, "deploy/database/ddl/incr/0002_unbounded_score.sql")),
}, t => {
  const directory = mkdtempSync(join(tmpdir(), "db-init-apply-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const transcriptPath = join(directory, "writes.sql");
  writeFileSync(transcriptPath, "");
  writeFileSync(join(directory, "psql"), `#!/usr/bin/env bash
set -eu
case "$*" in
  *"SELECT to_regclass('vxtpl_meta.applied_ddl')"*) echo f ;;
  *"SELECT to_regclass('local_authz.member')"*) echo t ;;
  *"FROM pg_attribute"*) echo t ;;
  *"FROM pg_constraint"*) echo "$LEGACY_SCORE" ;;
  *"SELECT 1 FROM"*"'baseline'"*|*"SELECT 1 FROM"*"'0001"*|*"SELECT 1 FROM"*"'0002"*|*"SELECT 1 FROM"*"'0003"*) echo 1 ;;
  *"SELECT 1 FROM"*|*"FROM information_schema.tables"*) ;;
  *"-c"*) echo "Unexpected psql argument" >&2; exit 90 ;;
  *) cat >> "$WRITES" ;;
esac
`, { mode: 0o755 });
  const fixture = {
    ...process.env,
    PATH: directory + delimiter + process.env.PATH,
    REPO_DIR: "deploy",
    ENV_FILE: "/no-product-fixture.env",
    ACTION: "apply",
    DB_URL: "fixture",
    DB_ENV: "prod",
    SNAKE: "vxtpl",
    PROJECT_NAME: "vxtpl",
    WRITES: transcriptPath,
  };
  const apply = (through, score) => spawnSync(bash, ["deploy/db-init-remote.sh"], {
    cwd: root,
    env: { ...fixture, BOOTSTRAP_THROUGH: through, LEGACY_SCORE: score },
    encoding: "utf8",
  });
  const mismatched = apply("0003", "f");
  assert.equal(mismatched.status, 1);
  assert.match(mismatched.stderr, /challenge score constraint missing or mismatched/);
  const absent = apply("9999", "t");
  assert.equal(absent.status, 1);
  assert.match(absent.stderr, /absent from the pinned DDL files/);
  assert.equal(readFileSync(transcriptPath, "utf8"), "");

  const applied = apply("0003", "t");
  assert.equal(applied.status, 0, applied.stderr);
  assert.match(applied.stdout, /0003 fingerprint: verified/);
  const increments = readdirSync(resolve(root, "deploy/database/ddl/incr"))
    .filter(file => /^\d{4}_.+\.sql$/.test(file))
    .sort();
  const pending = increments.filter(file => Number(file.slice(0, 4)) > 3).map(file => file.slice(0, -4));
  assert.ok(applied.stdout.includes(`increments: ${pending.length} applied, ${increments.length - pending.length} already recorded`));
  const writes = readFileSync(transcriptPath, "utf8");
  const recorded = Array.from(writes.matchAll(/^INSERT INTO vxtpl_meta\.applied_ddl \(name, applied_by, git_sha\) VALUES \('([^']+)', 'db-init',/gm),
    match => match[1]);
  assert.deepEqual(recorded, pending);
  assert.doesNotMatch(writes, /DROP CONSTRAINT|ADD COLUMN IF NOT EXISTS end_user_id/);
  assert.match(writes, /BEGIN;\nINSERT [\s\S]*?'0003_usage_end_user', 'bootstrap'[^\n]*\nCOMMIT;/);
  assert.match(writes, /BEGIN;\n[\s\S]*?CREATE TABLE IF NOT EXISTS vxtpl_ai\.attachment[\s\S]*?'0006_ai_attachment', 'db-init'[^\n]*\nCOMMIT;/);
});
