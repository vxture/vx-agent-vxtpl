# 50-deployment - Infra, CI/CD, environments, bootstrap

Deployment and bootstrap material for this repo.

| File / dir | Purpose |
|------------|---------|
| `10-platform-registration-checklist.md` | platform-side registration a product needs before any real call succeeds |
| `20-github-bootstrap-checklist.md` | one-time GitHub bootstrap: create public repo, enable scanning, first-push main, run CI once, apply the ruleset (in that order) |
| `30-l1-integration-plan.md` | where vxtpl stands against Atlas and Runos, the version pins it is written against, and what is left |
| `rebuild/` | rebuild artifacts; holds `main-ruleset.json` (the branch-protection ruleset) |

## The deploy chain

A `vX.Y.Z` release tag on a tested main commit starts **build**. It checks the
main push CI and secret-scan jobs for that exact commit before it publishes
the production image to GHCR and Aliyun ACR, scans the exact digest, and saves
a release manifest and scan evidence with the build run and attempt.

After build succeeds, open **Actions → deploy → Run workflow** on main. Supply
the release tag, numeric build run ID, and successful attempt number. Actions
shows the tag in the run title and main in the Branch column. The equivalent
CLI command is:

```sh
gh workflow run deploy.yml --ref main -f release_tag=v0.4.36 -f build_run_id=123456789 -f build_attempt=1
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
Deployment succeeds only when health reports the selected production version
and commit. A retry
uses the same build run and attempt. The release artifact remains available for
30 days. `rollback.yml` retains the historical commit-based recovery path.
`db-init.yml` owns DB structure changes.

CI runs on main before tagging. The vxtpl build and deploy workflows target Prod.
