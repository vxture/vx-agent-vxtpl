#!/usr/bin/env bash
set -euo pipefail

checkout="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
fixtures="$(mktemp -d)"
trap 'rm -rf -- "$fixtures"' EXIT
export GITHUB_REPOSITORY=example/product TRACE="$fixtures/trace"
export TEST_SHA=0123456789abcdef0123456789abcdef01234567

gh() {
  case "$*" in
    "api --method GET repos/example/product/actions/workflows/ci.yml/runs -f branch=main -f event=push -f head_sha=$TEST_SHA -f per_page=1")
      jq -n --arg sha "${FIXTURE_SHA:-$TEST_SHA}" --arg conclusion "${FIXTURE_RESULT:-success}" '
        {workflow_runs:[{path:".github/workflows/ci.yml",head_sha:$sha,head_branch:"main",event:"push",
          status:"completed",conclusion:$conclusion,id:10,run_attempt:2}]}' ;;
    "api --method GET repos/example/product/actions/workflows/secret-scan.yml/runs -f branch=main -f event=push -f head_sha=$TEST_SHA -f per_page=1")
      jq -n --arg sha "$TEST_SHA" '
        {workflow_runs:[{path:".github/workflows/secret-scan.yml",head_sha:$sha,head_branch:"main",event:"push",
          status:"completed",conclusion:"success",id:11,run_attempt:1}]}' ;;
    'api --paginate repos/example/product/actions/runs/10/jobs?filter=latest&per_page=100')
      jq -n --arg skipped "${FIXTURE_SKIPPED:-}" '
        {jobs:[("quality-gate","build","test-coverage","audit") | {name:.,status:"completed",
          conclusion:(if . == $skipped then "skipped" else "success" end)}]}' ;;
    'api --paginate repos/example/product/actions/runs/11/jobs?filter=latest&per_page=100')
      printf '%s\n' '{"jobs":[{"name":"gitleaks","status":"completed","conclusion":"success"}]}' ;;
    'api repos/example/product/actions/runs/20')
      jq -n --arg title "${ROLLBACK_TITLE:-Deploy Prod v0.4.42 from build 19 (attempt 2)}" '
        {id:20,path:".github/workflows/deploy.yml",repository:{full_name:"example/product"},
          head_repository:{full_name:"example/product"},head_branch:"main",status:"completed",
          conclusion:"success",run_attempt:1,display_title:$title}' ;;
    'api --paginate repos/example/product/actions/runs/20/jobs?filter=latest&per_page=100')
      jq -n --arg result "${ROLLBACK_RESULT:-success}" '
        {jobs:[{name:"Deploy to production",status:"completed",conclusion:$result}]}' ;;
    'api repos/example/product/actions/runs/20 --jq '*) printf '%s\n' "${ROLLBACK_ATTEMPT:-1}" ;;
    *) printf 'Unexpected GitHub request: %s\n' "$*" >&2; return 1 ;;
  esac
}

timeout() {
  printf '%s\n' "$2 $5" >> "$TRACE"
  shift 2
  "$@"
}

docker() {
  case "$1" in
    pull) [[ "${UNREACHABLE:-}" != all && "$2" != ${UNREACHABLE:-unused}* ]] ;;
    compose)
      if [[ " $* " == *' up '* ]]; then printf 'up %s\n' "$IMAGE_REFERENCE" >> "$TRACE"; fi ;;
    tag) printf 'tag %s %s\n' "$2" "$3" >> "$TRACE" ;;
    *) return 1 ;;
  esac
}
export -f gh timeout docker

verify=(bash "$checkout/.github/scripts/verify-main-ci.sh" "$TEST_SHA")
"${verify[@]}"
if FIXTURE_SHA=ffffffffffffffffffffffffffffffffffffffff "${verify[@]}"; then exit 1; fi
if FIXTURE_RESULT=failure "${verify[@]}"; then exit 1; fi
if FIXTURE_SKIPPED=audit "${verify[@]}"; then exit 1; fi

export GITHUB_OUTPUT="$fixtures/outputs"
rollback=(bash "$checkout/.github/scripts/resolve-production-rollback.sh" 20)
"${rollback[@]}"
diff -u <(printf 'release_tag=v0.4.42\nbuild_run_id=19\nbuild_attempt=2\n') "$GITHUB_OUTPUT"
: > "$GITHUB_OUTPUT"
if ROLLBACK_RESULT=skipped "${rollback[@]}"; then exit 1; fi
if ROLLBACK_ATTEMPT=2 "${rollback[@]}"; then exit 1; fi
if ROLLBACK_TITLE='Deploy Prod from build 19 (attempt 2)' "${rollback[@]}"; then exit 1; fi
[[ ! -s "$GITHUB_OUTPUT" ]]

mkdir -p "$fixtures/deploy" "$fixtures/etc"
printf 'APP_PUBLISH_PORT=4000\n' > "$fixtures/etc/.env"
cp "$checkout/deploy/deploy.sh" "$fixtures/deploy/"
start=(bash "$fixtures/deploy/deploy.sh" start)
export PRODUCT_CODE=sample
export IMAGE_REGISTRY=ghcr.io IMAGE_NAMESPACE=example FALLBACK_IMAGE_REGISTRY=acr.example.test FALLBACK_IMAGE_NAMESPACE=mirror
export IMAGE_DIGEST="sha256:$(printf '%064d' 1)" FALLBACK_IMAGE_DIGEST="sha256:$(printf '%064d' 2)"
ghcr="ghcr.io/example/sample-app@$IMAGE_DIGEST"
acr="acr.example.test/mirror/sample-app@$FALLBACK_IMAGE_DIGEST"

DEPLOY_PREFERRED_REGISTRY=acr "${start[@]}"
diff -u <(printf '90s %s\nup %s\n' "$acr" "$acr") "$TRACE"
: > "$TRACE"
DEPLOY_PREFERRED_REGISTRY=acr UNREACHABLE=acr.example.test "${start[@]}"
diff -u <(printf '90s %s\n5m %s\nup %s\n' "$acr" "$ghcr" "$ghcr") "$TRACE"
: > "$TRACE"
DEPLOY_PREFERRED_REGISTRY=ghcr UNREACHABLE=ghcr.io "${start[@]}"
diff -u <(printf '90s %s\n5m %s\nup %s\n' "$ghcr" "$acr" "$acr") "$TRACE"
: > "$TRACE"
if DEPLOY_PREFERRED_REGISTRY=acr UNREACHABLE=all "${start[@]}"; then exit 1; fi
diff -u <(printf '90s %s\n5m %s\n' "$acr" "$ghcr") "$TRACE"
: > "$TRACE"
if DEPLOY_PREFERRED_REGISTRY=other "${start[@]}"; then exit 1; fi
if FALLBACK_IMAGE_DIGEST= "${start[@]}"; then exit 1; fi
[[ ! -s "$TRACE" ]]

IMAGE_DIGEST= FALLBACK_IMAGE_DIGEST= UNREACHABLE=ghcr.io IMAGE_TAG=sha-1234567 "${start[@]}"
legacy_ghcr=ghcr.io/example/sample-app:sha-1234567
legacy_acr=acr.example.test/mirror/sample-app:sha-1234567
diff -u <(printf '15m %s\n15m %s\ntag %s %s\nup %s\n' \
  "$legacy_ghcr" "$legacy_acr" "$legacy_acr" "$legacy_ghcr" "$legacy_ghcr") "$TRACE"
