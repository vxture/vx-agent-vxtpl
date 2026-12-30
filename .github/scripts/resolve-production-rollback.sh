#!/usr/bin/env bash
# Recover the exact build selection from a successful production deployment.
set -euo pipefail

fail() { printf 'Rollback selection failed: %s\n' "$*" >&2; exit 1; }

run_id="${1:-}"
[[ "$run_id" =~ ^[1-9][0-9]{0,19}$ ]] || fail 'Supply a production deployment run ID'
endpoint="repos/$GITHUB_REPOSITORY/actions"
run="$(gh api "$endpoint/runs/$run_id")"
attempt="$(jq -er --arg id "$run_id" --arg repo "$GITHUB_REPOSITORY" '
  select((.id|tostring) == $id and .path == ".github/workflows/deploy.yml" and
    .repository.full_name == $repo and .head_repository.full_name == $repo and
    .head_branch == "main" and .status == "completed" and .conclusion == "success") |
  .run_attempt | tostring | select(test("^[1-9][0-9]*$"))
' <<< "$run")" || fail 'Target must be a successful deploy.yml run from main'

gh api --paginate "$endpoint/runs/$run_id/jobs?filter=latest&per_page=100" |
  jq -es '[.[].jobs[] | select(.name == "Deploy to production")] |
    length == 1 and .[0].status == "completed" and .[0].conclusion == "success"' >/dev/null ||
  fail 'Target did not deploy to production'

title="$(jq -er .display_title <<< "$run")"
pattern='^Deploy Prod (v[0-9]+\.[0-9]+\.[0-9]+) from build ([1-9][0-9]{0,19}) \(attempt ([1-9][0-9]{0,8})\)$'
[[ "$title" =~ $pattern ]] || fail 'Target run does not identify an exact release build'
selection=("${BASH_REMATCH[@]:1}")
# Re-read the attempt before accepting the result of the jobs query.
current="$(gh api "$endpoint/runs/$run_id" --jq 'select(.status == "completed" and .conclusion == "success") | .run_attempt')"
[[ "$current" == "$attempt" ]] || fail 'Target deployment changed during verification'
{
  printf 'release_tag=%s\nbuild_run_id=%s\nbuild_attempt=%s\n' "${selection[@]}"
} >> "$GITHUB_OUTPUT"
