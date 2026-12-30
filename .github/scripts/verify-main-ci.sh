#!/usr/bin/env bash
# A release needs checks on the exact commit pushed to main.
set -euo pipefail

sha="${1:-}"
[[ "$sha" =~ ^[0-9a-f]{40}$ ]] || { echo "Invalid release commit" >&2; exit 1; }

verify_workflow() {
  local workflow="$1" endpoint run run_id attempt
  shift
  endpoint="repos/$GITHUB_REPOSITORY/actions"
  run="$(gh api --method GET "$endpoint/workflows/$workflow/runs" \
    -f branch=main -f event=push -f head_sha="$sha" -f per_page=1 | \
    jq -ce --arg sha "$sha" --arg path ".github/workflows/$workflow" '
      .workflow_runs[0] | select(.path == $path and .head_sha == $sha and .head_branch == "main"
        and .event == "push" and .status == "completed" and .conclusion == "success")
    ')" || { echo "Latest main $workflow run for $sha must be successful" >&2; return 1; }
  run_id="$(jq -er '.id | tostring | select(test("^[1-9][0-9]*$"))' <<< "$run")"
  attempt="$(jq -er '.run_attempt | tostring | select(test("^[1-9][0-9]*$"))' <<< "$run")"

  # A successful partial rerun can reuse successful jobs from earlier attempts.
  gh api --paginate "$endpoint/runs/$run_id/jobs?filter=latest&per_page=100" | \
    jq -es --args '
      [.[].jobs[]] as $jobs |
      all($ARGS.positional[]; . as $name |
        [$jobs[] | select(.name == $name)] |
        length == 1 and .[0].status == "completed" and .[0].conclusion == "success")
    ' "$@" >/dev/null || { echo "Required jobs failed or are missing in $workflow run $run_id attempt $attempt" >&2; return 1; }
  printf 'Verified %s on main at %s (run %s, attempt %s)\n' "$workflow" "$sha" "$run_id" "$attempt"
}

verify_workflow ci.yml quality-gate build test-coverage audit
verify_workflow secret-scan.yml gitleaks
