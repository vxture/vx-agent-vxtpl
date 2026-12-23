# 50-deployment - Infra, CI/CD, environments, bootstrap

Deployment and bootstrap material for this repo.

| File / dir | Purpose |
|------------|---------|
| `10-platform-registration-checklist.md` | platform-side registration a product needs before any real call succeeds |
| `20-github-bootstrap-checklist.md` | one-time GitHub bootstrap: create public repo, enable scanning, first-push main, run CI once, apply the ruleset (in that order) |
| `30-l1-integration-plan.md` | where vxtpl stands against Atlas and Runos, the version pins it is written against, and what is left |
| `rebuild/` | rebuild artifacts; holds `main-ruleset.json` (the branch-protection ruleset) |

## The deploy chain

A `vX.Y.Z` release tag on a tested main commit starts **build**. It publishes
the production image to GHCR and Aliyun ACR, scans the exact digest, and saves
a release manifest and scan evidence with the build run and attempt.

After build succeeds, open **Actions → deploy → Run workflow** on main. Supply
the numeric build run ID and the successful attempt number. The equivalent CLI
command is:

```sh
gh workflow run deploy.yml --ref main -f build_run_id=123456789 -f build_attempt=1
```

The deploy workflow verifies the build, current tag, release archive and primary
registry digest before the production Environment offers **Review deployments**.
After approval it checks both registries, delivers deployment files from the
manifest commit and starts the image by digest on worker02. Deployment succeeds
only when health reports the selected production version and commit. A retry
uses the same build run and attempt. The release artifact remains available for
30 days. `rollback.yml` retains the historical commit-based recovery path.
`db-init.yml` owns DB structure changes.

CI runs on main before tagging. The vxtpl build and deploy workflows target Prod.
