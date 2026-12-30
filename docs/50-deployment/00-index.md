# 50-deployment - Infra, CI/CD, environments, bootstrap

Deployment and bootstrap material for this repo.

| File / dir | Purpose |
|------------|---------|
| `10-platform-registration-checklist.md` | platform-side registration a product needs before any real call succeeds |
| `20-github-bootstrap-checklist.md` | one-time GitHub bootstrap: create public repo, enable scanning, first-push main, run CI once, apply the ruleset (in that order) |
| `30-l1-integration-plan.md` | Atlas and Runos request and receipt patterns |
| `rebuild/` | rebuild artifacts; holds `main-ruleset.json` (the branch-protection ruleset) |

## The deploy chain

A `vX.Y.Z` release tag on a tested main commit starts **build**. It checks the
main push CI and secret-scan jobs for that exact commit before it publishes
the production image to GHCR and Aliyun ACR, scans the exact digest, and saves
a release manifest and scan evidence with the build run and attempt.

The first successful build attempt from a tag push automatically prepares the
production approval for the current main commit. Actions shows the version in
the run title and main in the Branch column. For a build rerun or an explicit
release selection, open **Actions → deploy → Run workflow** on main and supply
the tag, run ID and attempt, or use:

```sh
gh workflow run deploy.yml --ref main -f release_tag="$release_tag" -f build_run_id="$build_run_id" -f build_attempt="$build_attempt"
```

The deploy workflow checks the requested tag against the selected build and
verifies the current tag, release archive and primary
registry digest before the production Environment offers **Review deployments**.
It rechecks the same commit's main CI and secret scan before and after approval.
After approval it checks both registries, delivers deployment files from the
manifest commit and starts the image by digest on worker02. Production tries ACR
first by default. The `DEPLOY_PREFERRED_REGISTRY` production Environment variable
can select `ghcr` instead. The host gives the first pull 90 seconds before trying
the other verified registry, with a five-minute timeout for the second pull.
Deployment verifies the selected production version and commit through
/api/health. It also waits for /api/ready, which checks PostgreSQL, Redis,
required schema columns and each enabled identity runtime. Run database
initialization first for releases that introduce required columns. Docker
liveness continues to use /api/health. A retry uses the same build run and
attempt.

## Production rollback

Select the Actions run ID of a known-good **production deployment**. Run
`deploy.yml` from main with only `rollback_run_id`. The workflow pulls the
original build and attempt from that run, verifies its release manifest and
both image digests, and opens the production approval. The verified version
and full commit appear in the job summary before approval.

```sh
gh workflow run deploy.yml --ref main -f rollback_run_id="$previous_deploy_run_id"
```

This restores the release's deployment files and app image. Verify database
compatibility before approval since `db-init.yml` owns DB structure changes.
Build artifacts are retained for 30 days. If a target predates the digest-based
workflow or its artifact has expired, `rollback.yml` remains the legacy
commit-based emergency path and also supports beta.

## Database initialization

Run `db-init.yml` with the target environment, `confirm=yes`, and the intended
source `expected_sha`. Use `action=verify` to inspect service-role and ledger
state, then `action=apply` to apply pending increments. For a database without
a ledger, set `bootstrap_through` only after verifying the last applied
increment. The deployment workflow does not change schema.
