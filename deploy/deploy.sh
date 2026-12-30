#!/usr/bin/env bash
# On-host deployment lifecycle for one vxtpl stack. Invoked by CI
# (deploy.yml / rollback.yml) after the image build. TWO STACKS ON THE HOST
# (ADR-007) - production under /srv/md0, beta under /srv/md1 - told apart by
# PROJECT_NAME (CI passes it; <code> or <code>-beta), which prefixes every
# container and the network. worker02 is a data-array box, so a full-stack
# pull + up -d is fine.
#
#   bash deploy.sh all       # directories -> start -> verify -> prune
#   bash deploy.sh start     # pull the release image + up -d
#   bash deploy.sh verify    # health check
#   bash deploy.sh prune     # drop old release images for the current environment
#
# The image tag + registries come from the environment CI sets:
#   IMAGE_DIGEST / FALLBACK_IMAGE_DIGEST for a verified release,
#   IMAGE_REGISTRY / IMAGE_NAMESPACE / IMAGE_TAG for a legacy rollback,
#   FALLBACK_IMAGE_REGISTRY / FALLBACK_IMAGE_NAMESPACE (ACR),
#   DEPLOY_PREFERRED_REGISTRY (acr or ghcr) for verified releases.
set -euo pipefail

DEPLOY_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT="$(cd "$DEPLOY_DIR/.." && pwd)"     # /srv/md0/vxtpl or /srv/md1/vxtpl
ENV_FILE="$ROOT/etc/.env"
COMPOSE_FILE="$DEPLOY_DIR/docker-compose.yml"

# CI passes PRODUCT_CODE explicitly; the default keeps a bare on-host run working.
PRODUCT_CODE="${PRODUCT_CODE:-vxtpl}"
PRODUCT_CODE_SNAKE="${PRODUCT_CODE//-/_}"
IMAGE_NAME="${PRODUCT_CODE}-app"
PROJECT_NAME="${PROJECT_NAME:-$PRODUCT_CODE}"
# The port the app listens on INSIDE the container. A LITERAL, matching the
# registry allocation and every other product on this host (atlas 3100, runos
# 3120, arda 3230). `verify` reaches it with `docker exec`, so it is the
# container side that matters here, never the published one.
#
# This was briefly read from the environment, and that is exactly how the
# 2026-08-17 deploy came to report a health failure against a container Docker
# had already marked healthy: CI does not export APP_PUBLISH_PORT over SSH, so
# the shell fell back to the default while the container listened on the
# operator .env's value. A constant cannot drift out of step with itself.
APP_CONTAINER_PORT=4000

# The published side, for the log only. If it ever disagrees with what the edge
# proxies to, that is the whole failure mode - so print it rather than leave the
# operator to infer it. Digits only, so quoting, spaces, CRLF and trailing
# comments fall away; last assignment wins, as the file itself means.
published_port() {
  local line=""
  if [ -f "$ENV_FILE" ]; then
    line="$(grep -E '^[[:space:]]*APP_PUBLISH_PORT[[:space:]]*=' "$ENV_FILE" | tail -n 1)"
  fi
  # Digits only, so quoting, spaces, a CRLF ending and a trailing comment all
  # fall away. No sed backreference: this file is copied into other repos, and
  # a backslash escape that survives one editor and not the next is how a
  # working script becomes a silently empty one.
  local v="$(printf '%s' "$line" | grep -oE '[0-9]+' | head -n 1)"
  printf '%s' "${v:-${APP_PUBLISH_PORT:-4000}}"
}
APP_PUBLISHED_PORT="$(published_port)"
# Persistent data lives OUTSIDE the deploy dir (which is rsync --delete'd on every
# deploy) - container-written data is root-owned and would otherwise break the
# next deploy's rsync. Absolute path under the stack root.
DATA_DIR="${DATA_DIR:-$ROOT/data}"

log() { echo "[deploy] $*"; }

compose() {
  PRODUCT_CODE="$PRODUCT_CODE" \
  PRODUCT_CODE_SNAKE="$PRODUCT_CODE_SNAKE" \
  PROJECT_NAME="$PROJECT_NAME" \
  DATA_DIR="$DATA_DIR" \
  APP_ENV_FILE="$ENV_FILE" \
  IMAGE_REGISTRY="${IMAGE_REGISTRY:-ghcr.io}" \
  IMAGE_NAMESPACE="${IMAGE_NAMESPACE:-vxture}" \
  IMAGE_TAG="${IMAGE_TAG:-latest}" \
  IMAGE_REFERENCE="${IMAGE_REFERENCE:-}" \
  docker compose --project-name "$PROJECT_NAME" --env-file "$ENV_FILE" -f "$COMPOSE_FILE" "$@"
}

cmd_environment() {
  test -f "$ENV_FILE" || { log "missing $ENV_FILE"; exit 1; }
  test -f "$COMPOSE_FILE" || { log "missing $COMPOSE_FILE"; exit 1; }
  log "environment OK ($ROOT; container :${APP_CONTAINER_PORT}, published :${APP_PUBLISHED_PORT})"
}

cmd_directories() {
  mkdir -p "$DATA_DIR/redis" "$DATA_DIR/db"
  log "directories ready ($DATA_DIR)"
}

cmd_start() {
  local reg="${IMAGE_REGISTRY:-ghcr.io}" ns="${IMAGE_NAMESPACE:-vxture}" tag="${IMAGE_TAG:-latest}"
  local primary="$reg/$ns/$IMAGE_NAME:$tag"
  local fallback="${FALLBACK_IMAGE_REGISTRY:-}/${FALLBACK_IMAGE_NAMESPACE:-}/$IMAGE_NAME:$tag"
  local primary_timeout=15m fallback_timeout=15m
  if [[ -n "${IMAGE_DIGEST:-}" || -n "${FALLBACK_IMAGE_DIGEST:-}" ]]; then
    [[ "${IMAGE_DIGEST:-}" =~ ^sha256:[0-9a-f]{64}$ && "${FALLBACK_IMAGE_DIGEST:-}" =~ ^sha256:[0-9a-f]{64}$ ]] ||
      { log "both verified image digests are required"; return 1; }
    [[ -n "${FALLBACK_IMAGE_REGISTRY:-}" && -n "${FALLBACK_IMAGE_NAMESPACE:-}" ]] ||
      { log "missing verified release mirror configuration"; return 1; }
    primary="$reg/$ns/$IMAGE_NAME@$IMAGE_DIGEST"
    fallback="${FALLBACK_IMAGE_REGISTRY:-}/${FALLBACK_IMAGE_NAMESPACE:-}/$IMAGE_NAME@$FALLBACK_IMAGE_DIGEST"
    case "${DEPLOY_PREFERRED_REGISTRY:-ghcr}" in
      ghcr) ;;
      acr)
        local ghcr="$primary"
        primary="$fallback"
        fallback="$ghcr"
        ;;
      *) log "DEPLOY_PREFERRED_REGISTRY must be acr or ghcr"; return 1 ;;
    esac
    primary_timeout=90s
    fallback_timeout=5m
  fi

  local image="$primary"
  log "pulling $primary (timeout $primary_timeout)"
  if ! timeout --kill-after=15s "$primary_timeout" docker pull "$primary"; then
    log "primary pull failed; trying fallback $fallback (timeout $fallback_timeout)"
    timeout --kill-after=15s "$fallback_timeout" docker pull "$fallback" || return 1
    image="$fallback"
    if [[ -z "${IMAGE_DIGEST:-}" ]]; then
      docker tag "$fallback" "$primary"
      image="$primary"
    fi
  fi
  compose pull redis db || true
  IMAGE_REFERENCE="$image" compose up -d --no-build --pull never
  log "started"
}

release_healthy() {
  if [[ -z "${EXPECTED_RELEASE_SHA:-}" && -z "${EXPECTED_RELEASE_TAG:-}" ]]; then
    docker exec "${PROJECT_NAME}-app" wget -qO- "http://127.0.0.1:${APP_CONTAINER_PORT}/api/health" >/dev/null 2>&1
    return
  fi
  docker exec "${PROJECT_NAME}-app" node -e '
    const [sha, version, port] = process.argv.slice(1);
    fetch("http://127.0.0.1:" + port + "/api/health", {signal: AbortSignal.timeout(4000)})
      .then(async response => {
        const health = await response.json();
        if (!response.ok || health.status !== "ok" || health.stage !== "production" ||
          health.version !== version || ![sha, sha.slice(0, 8)].includes(health.gitSha)) process.exitCode = 1;
      }).catch(() => { process.exitCode = 1; });
  ' "$EXPECTED_RELEASE_SHA" "$EXPECTED_RELEASE_TAG" "$APP_CONTAINER_PORT"
}

cmd_verify() {
  local tries=0
  until [ "$tries" -ge 20 ]; do
    if release_healthy; then
      log "verify OK (health 200 on container :${APP_CONTAINER_PORT}, published :${APP_PUBLISHED_PORT})"
      return 0
    fi
    tries=$((tries + 1))
    sleep 3
  done
  log "verify FAILED: running app did not report the expected health or release identity"
  compose ps
  exit 1
}

cmd_prune() {
  # In this environment, keep only the image the running app container uses (owner decision
  # 2026-09-01: release images are ~330MB each and accumulate one per tag).
  # Runs after verify in `all`, so a deploy that failed verification never
  # prunes. Rollback is unaffected: rollback.yml re-pulls any historical tag
  # from the registry with CI credentials. Matches both the GHCR primary and
  # the ACR fallback alias (same trailing /<product>-app name).
  local tag_pattern
  case "$PROJECT_NAME" in
    "$PRODUCT_CODE") tag_pattern='^sha-[0-9a-f]{7}$|^v[0-9]+\.[0-9]+\.[0-9]+$' ;;
    "$PRODUCT_CODE-beta") tag_pattern='^sha-[0-9a-f]{7}-beta$|^beta-' ;;
    *) log "prune skipped (unrecognized deployment project)"; return 0 ;;
  esac
  local keep_id
  keep_id="$(docker inspect --format '{{.Image}}' "${PROJECT_NAME}-app" 2>/dev/null || true)"
  if [ -z "$keep_id" ]; then
    log "prune skipped (no running app container)"
    return 0
  fi
  local pruned=0 ref id
  while IFS= read -r ref; do
    [[ "${ref%:*}" == */"$IMAGE_NAME" && "${ref##*:}" =~ $tag_pattern ]] || continue
    id="$(docker image inspect --format '{{.Id}}' "$ref" 2>/dev/null || true)"
    if [ -n "$id" ] && [ "$id" != "$keep_id" ]; then
      if docker rmi "$ref" >/dev/null 2>&1; then
        pruned=$((pruned + 1))
        log "pruned ${ref}"
      fi
    fi
  done < <(docker images --format '{{.Repository}}:{{.Tag}}')
  log "prune done (${pruned} old image(s) removed; kept the running one)"
}

cmd_all() {
  cmd_environment
  cmd_directories
  cmd_start
  cmd_verify
  cmd_prune
}

case "${1:-}" in
  all)         cmd_all ;;
  environment) cmd_environment ;;
  directories) cmd_directories ;;
  start)       cmd_start ;;
  verify)      cmd_verify ;;
  prune)       cmd_prune ;;
  *) echo "usage: bash deploy.sh {all|environment|directories|start|verify|prune}"; exit 1 ;;
esac
