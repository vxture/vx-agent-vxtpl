#!/usr/bin/env bash
# db-init's remote half: runs ON THE DEPLOY HOST (db-init.yml rsyncs the
# pinned commit's database/ddl beside it and invokes it with the variables
# below), or locally against a URL for a rehearsal. Applies the DDL set to the
# environment's database, ONCE PER FILE, keeping the ledger (ADR-008;
# database/ddl/ledger.sql).
#
# Variables (all required on the host):
#   REPO_DIR       the directory holding database/ddl - the checkout's DDL,
#                  rsync'd by the workflow to <STACK_ROOT>/db-init/<sha>
#   ENV_FILE       the operator .env (<STACK_ROOT>/etc/.env)
#   ACTION         apply | verify
#   PRODUCT_CODE   vxtpl
#   PROJECT_NAME   compose project (containers are <PROJECT_NAME>-db / -app)
#   DB_ENV         prod | beta   (database is vxturebiz_<snake>_<DB_ENV>)
#   SNAKE          PRODUCT_CODE with - replaced by _
#   GIT_SHA        the commit being applied, recorded in the ledger
#   EXPECTED_INCR  how many increments the pinned commit carries - CI counted
#                  them, so "the glob matched nothing" cannot pass as success
#                  (the 2026-09-01 outage: a stale host copy applied zero)
#   BOOTSTRAP_THROUGH  optional, e.g. 0003: a database that predates the
#                  ledger is declared to be at this increment; the trio and
#                  every increment up to it are recorded, not run. Refused
#                  when the ledger already has rows.
# Rehearsal only:
#   DB_URL         a postgres URL; psql runs here instead of in the container,
#                  and the service-role password step is skipped.
set -euo pipefail
case "$ACTION" in
  apply|verify) ;;
  *) echo "[db-init] FATAL: action must be apply or verify" >&2; exit 1 ;;
esac
cd "$REPO_DIR"
DB="vxturebiz_${SNAKE}_${DB_ENV}"
CONT="${PROJECT_NAME}-db"
ENV_FILE="${ENV_FILE:-$(cd "$REPO_DIR/.." && pwd)/etc/.env}"
if [ -n "${DB_URL:-}" ]; then
  run() { psql "$DB_URL" -v ON_ERROR_STOP=1 "$@"; }
else
  run() { docker exec -i "$CONT" psql -U postgres -d "$DB" -v ON_ERROR_STOP=1 "$@"; }
fi
# The DDL carries vxtpl's real role name (vxtpl_svc) - it is applied verbatim,
# with no substitution layer between the file and the database.
apply_file() { run < "$1"; }
LEDGER="vxtpl_meta.applied_ddl"
q() { run -Atc "$1"; }
applied_entry() { q "SELECT 1 FROM ${LEDGER} WHERE name = '$1'"; }
record_statement() { printf "INSERT INTO %s (name, applied_by, git_sha) VALUES ('%s', '%s', '%s');\n" "$LEDGER" "$1" "$2" "${GIT_SHA:-}"; }
apply_and_record() {
  local name="$1"
  shift
  {
    printf 'BEGIN;\n'
    cat "$@" && printf '\n' && record_statement "$name" db-init && printf 'COMMIT;\n'
  } | run
}
list_tables() {
  run -c "SELECT table_schema||'.'||table_name FROM information_schema.tables WHERE table_schema IN ('vx_provision','local_authz','local_usage','vxtpl_ai','vxtpl_game') ORDER BY 1;"
}

check_legacy_0003() {
  local usage_column game_score
  usage_column="$(q "SELECT EXISTS (SELECT 1 FROM pg_attribute WHERE attrelid = to_regclass('local_usage.raw') AND attname = 'end_user_id' AND NOT attisdropped AND NOT attnotnull AND format_type(atttypid, atttypmod) = 'character varying(128)')")" || return
  if [ "$usage_column" != "t" ]; then
    echo "[db-init] 0003 fingerprint: usage attribution column missing or mismatched" >&2
    return 1
  fi
  if [ -f database/ddl/incr/0002_unbounded_score.sql ]; then
    game_score="$(q "SELECT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = to_regclass('${SNAKE}_game.run') AND conname = 'chk_run_score_ms' AND contype = 'c' AND convalidated AND regexp_replace(pg_get_expr(conbin, conrelid), '[[:space:]()]', '', 'g') = 'score_ms>=0ANDscore_ms<=600000')")" || return
    if [ "$game_score" != "t" ]; then
      echo "[db-init] 0003 fingerprint: challenge score constraint missing or mismatched" >&2
      return 1
    fi
  fi
  echo "[db-init] 0003 fingerprint: verified"
}

shopt -s nullglob
incr_files=(database/ddl/incr/*.sql)
if [ "${#incr_files[@]}" -ne "${EXPECTED_INCR:-${#incr_files[@]}}" ]; then
  echo "[db-init] FATAL: ${#incr_files[@]} increment file(s) arrived; the pinned commit carries ${EXPECTED_INCR}" >&2
  exit 1
fi

# Service-role password. The role is created LOGIN-only (no password) by
# 97_service_role.sql; the app connects as vxtpl_svc over TCP (scram), so the
# role needs a password matching the operator .env's DATABASE_URL
# (postgresql://<svc>:PASSWORD@host...). Parse it here - it lives only on the
# host and never transits CI. Empty if the URL carries no password.
svc_pw=""
if [ -f "$ENV_FILE" ]; then
  db_url="$(sed -n '/^DATABASE_URL=/{s/^DATABASE_URL=//;p;q;}' "$ENV_FILE")"
  db_url="${db_url%\"}"; db_url="${db_url#\"}"
  creds="${db_url#*://}"; creds="${creds%%@*}"
  case "$creds" in *:*) svc_pw="${creds#*:}" ;; esac
fi

if [ "$ACTION" = "verify" ]; then
  echo "[db-init] contract + domain schema tables:"
  list_tables
  echo "[db-init] service role state:"
  # pg_roles masks rolpassword for every role. Report only observable facts.
  run -c "SELECT rolname, rolcanlogin FROM pg_roles WHERE rolname = '${SNAKE}_svc';"
  if [ -n "$svc_pw" ]; then echo "[db-init] .env DATABASE_URL carries a svc password: yes"; else echo "[db-init] .env DATABASE_URL carries a svc password: no"; fi
  ledger_present="$(q "SELECT to_regclass('${LEDGER}') IS NOT NULL")"
  if [ "$ledger_present" = "t" ]; then
    recorded="$(q "SELECT count(*) FROM ${LEDGER}")"
    echo "[db-init] ledger: $recorded file(s) recorded; latest:"
    run -c "SELECT name, applied_at, applied_by, git_sha FROM ${LEDGER} ORDER BY applied_at DESC, name DESC LIMIT 5;"
    for file in baseline "${incr_files[@]}"; do
      name="$(basename "$file" .sql)"
      applied="$(applied_entry "$name")"
      if [ "$applied" != "1" ]; then echo "[db-init] pending: $name"; fi
    done
  else
    echo "[db-init] ledger: absent, migration history unverified"
  fi
  exit 0
fi

# A DATABASE THAT PREDATES THE LEDGER. Nothing recorded, yet the baseline is
# there: the files have been applied, just never written down. Re-running
# them is exactly what this ledger exists to stop, so the operator says where
# the database stands and that much is recorded as applied. Once.
recorded=0
ledger_present="$(q "SELECT to_regclass('${LEDGER}') IS NOT NULL")"
if [ "$ledger_present" = "t" ]; then recorded="$(q "SELECT count(*) FROM ${LEDGER}")"; fi
has_baseline="$(q "SELECT to_regclass('local_authz.member') IS NOT NULL")"
bootstrap_entries=()
if [ "$recorded" = "0" ] && [ "$has_baseline" = "t" ]; then
  if [ -z "${BOOTSTRAP_THROUGH:-}" ]; then
    echo "::error::this database predates the ledger and is not empty - pass bootstrap_through=NNNN (the last increment it already has) to record where it stands" >&2
    exit 1
  fi
  if ! [[ "$BOOTSTRAP_THROUGH" =~ ^[0-9]{4}$ ]]; then
    echo "::error::bootstrap_through must be a four-digit increment number" >&2
    exit 1
  fi
  through_exists=false
  if [ "$BOOTSTRAP_THROUGH" = "0000" ]; then through_exists=true; fi
  for f in "${incr_files[@]}"; do
    name="$(basename "$f" .sql)"
    num="${name%%_*}"
    if [ "$num" = "$BOOTSTRAP_THROUGH" ]; then through_exists=true; fi
    if [ "$((10#$num))" -le "$((10#$BOOTSTRAP_THROUGH))" ]; then bootstrap_entries+=("$name"); fi
  done
  if [ "$through_exists" = "false" ]; then
    echo "::error::bootstrap_through is absent from the pinned DDL files" >&2
    exit 1
  fi
  if [ "$BOOTSTRAP_THROUGH" = "0003" ]; then check_legacy_0003; fi
elif [ -n "${BOOTSTRAP_THROUGH:-}" ]; then
  echo "::error::bootstrap_through given but the ledger already has $recorded row(s) (or the database is empty) - refusing to guess" >&2
  exit 1
fi

apply_file database/ddl/ledger.sql
if [ -n "${BOOTSTRAP_THROUGH:-}" ]; then
  {
    printf 'BEGIN;\n'
    for name in baseline "${bootstrap_entries[@]}"; do record_statement "$name" bootstrap; done
    printf 'COMMIT;\n'
  } | run
  echo "[db-init] ledger bootstrapped: baseline + ${#bootstrap_entries[@]} increment(s) through $BOOTSTRAP_THROUGH recorded as already applied"
fi

# THE TRIO, on a fresh database only.
baseline_entry="$(applied_entry baseline)"
if [ "$baseline_entry" = "1" ]; then
  echo "[db-init] baseline trio already applied; skipping 00 / 97 / 98"
else
  echo "[db-init] applying baseline trio"
  apply_and_record baseline database/ddl/00_baseline.sql database/ddl/97_service_role.sql database/ddl/98_column_locks.sql
fi

# EVERY INCREMENT NOT YET RECORDED, in order.
applied=0; skipped=0
for f in "${incr_files[@]}"; do
  name="$(basename "$f" .sql)"
  entry="$(applied_entry "$name")"
  if [ "$entry" = "1" ]; then skipped=$((skipped + 1)); continue; fi
  echo "[db-init] applying incr $name"
  apply_and_record "$name" "$f"
  applied=$((applied + 1))
done
echo "[db-init] increments: $applied applied, $skipped already recorded"

if [ -n "${DB_URL:-}" ]; then
  echo "[db-init] rehearsal: service-role password step skipped"
  echo "[db-init] resulting contract + domain schema tables:"
  list_tables
  echo "[db-init] done."
  exit 0
fi

# Give the service role its password so the app can authenticate. Source of
# truth is the operator .env's DATABASE_URL. If it has none yet, generate one,
# patch DATABASE_URL in place (600 file, host-only), and bounce the app so it
# reconnects with the new URL - keeping runtime and DB in agreement without a
# full .env re-bootstrap.
if [ -z "$svc_pw" ]; then
  svc_pw="$(openssl rand -hex 24 2>/dev/null || head -c 18 /dev/urandom | od -An -tx1 | tr -d ' \n')"
  if [ ! -f "$ENV_FILE" ]; then
    echo "[db-init] ERROR: $ENV_FILE not found; cannot persist svc password" >&2
    exit 1
  fi
  sed -i -E "s#(^DATABASE_URL=\"?postgresql://${SNAKE}_svc:)[^@]*@#\1${svc_pw}@#" "$ENV_FILE"
  echo "[db-init] no svc password in .env; generated one and patched DATABASE_URL"
  docker restart "${PROJECT_NAME}-app" >/dev/null 2>&1 || true
fi
# Pipe the ALTER over stdin (never argv) so the password stays out of ps.
esc="$(printf '%s' "$svc_pw" | sed "s/'/''/g")"
printf "ALTER ROLE %s_svc PASSWORD '%s';\n" "$SNAKE" "$esc" | run
echo "[db-init] service-role password set"
# Every apply ends by SHOWING what the database now has. A structure change
# that reports only "done" is a change nobody checked.
echo "[db-init] resulting contract + domain schema tables:"
list_tables
echo "[db-init] done."
