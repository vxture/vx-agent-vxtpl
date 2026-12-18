# GitHub bootstrap checklist

One-time GitHub setup for a Vxture product repo. Code-external, owner action.
Authority: `140-repo-governance-standard.md` section 1 / section 6 and
`product_240_repo-template.md` section 2.8.

For vxtpl the boxes below are already ticked; a product copied from vxtpl works
this list from the top.

## Repo and branch protection

- [ ] Create the repo PUBLIC (dev-phase repos are public; 140 section 2). A public
      repo defaults to all-rights-reserved - ship no LICENSE file and no `license`
      field (public != open source); clean any stray open-source marker.
- [ ] Enable GitHub secret scanning + push protection (repo Settings) - free and
      fully available on a public repo, and the primary defense now that there is
      no private fallback.
- [ ] ORDER MATTERS (empty repo): first-push `main` and let CI run once so the
      required checks are produced, THEN apply the ruleset. Applying a restrictive
      ruleset before the first import blocks that import.
  - [ ] `git push -u origin main` (establishes `main`, triggers first CI run).
  - [ ] Confirm the five checks appear and go green: `quality-gate` / `build` /
        `test-coverage` / `audit` / `gitleaks`.
  - [ ] Apply the ruleset:
        `gh api repos/vxture/<repo>/rulesets --method POST --input docs/50-deployment/rebuild/main-ruleset.json`
  - [ ] Verify: `gh api repos/vxture/<repo>/rulesets` shows a branch ruleset whose
        required checks include the five contexts.
- [ ] `NODE_AUTH_TOKEN` with read access to GitHub Packages, so CI can resolve
      `@vxture/*`. The `build` and `test-coverage` jobs both need it.
- [ ] `VXTURE_PACKAGES_READ_TOKEN` as a **Dependabot** secret (Settings ->
      Secrets and variables -> **Dependabot**, not Actions - they are separate
      namespaces and neither can see the other). A **classic** PAT with
      `read:packages` and nothing else; the GitHub Packages npm registry does
      not accept fine-grained tokens.

      Without it the entire npm half of Dependabot fails permanently and
      quietly: `pnpm update --lockfile-only` re-resolves `@vxture/*`, gets a
      401, and every dependency ends in
      `private_source_authentication_failure`. Nothing is reported as broken -
      the repo simply never receives an npm update PR again.

      **Verify rather than assume.** After adding it, run "Check for updates" on
      the npm entry (Insights -> Dependency graph -> Dependabot) and confirm the
      job log has no `ERR_PNPM_FETCH_401`. A repo where `github-actions`
      produces PRs and `npm` produces none is showing you this failure.

## Deployment - prod only on worker02

vxtpl deploys **production only** (ADR-002) on **worker02** (in the tailnet,
non-VPC, so GHCR primary + ACR fallback), stack root `/srv/md0/vxtpl` on the data
array. The workflows (`deploy` / `build` / `rollback` / `db-init` plus the
`tailnet-ssh-connect` action) are in the repo, and the product code is a literal
in them - there is no build-time substitution step and no `PRODUCT_CODE` repo
variable in the path any more.

### Configured for vxtpl

- [ ] `APP_PUBLISH_PORT` in the host `.env`, set to vxtpl's allocation from the
      port registry (the repo does not restate the number - see CLAUDE.md). It is
      one number: the app listens on it and is published on it. No workflow reads
      the repo variable. **Pending: the registry has reassigned vxtpl and the
      cutover is not executed** - the host `.env` and the edge vhost move in the
      same window, or the site 502s the way it did in liaison letter 50.
- [x] `production` GitHub Environment + required reviewer (deploy pauses until
      approved). No `beta` environment for vxtpl itself (ADR-002) - the ROUTE
      exists (ADR-007); see "Turning the beta tier on" below for a product.
- [x] Non-secret host secrets: `DEPLOY_HOST` = `vx-worker-02` (tailnet MagicDNS,
      IP `<worker-02-tailnet-ip>`), `DEPLOY_USER` = `stone`, `DEPLOY_PORT` = `22`.
- [x] Domain `vxtpl.vxture.com` created and resolving (shared edge -> worker02
      over the tailnet); vhost source in `configs/edge/`.
- [x] Org-level shared credentials available to the repo: `NODE_AUTH_TOKEN`,
      `ALIYUN_ACR_USERNAME/PASSWORD`, `TAILSCALE_OAUTH_*`; org vars
      `ALIYUN_ACR_REGISTRY/NAMESPACE`, `VXTURE_NPM_REGISTRY`,
      `TAILSCALE_OAUTH_CLIENT_TAG`.

### Still required from the owner (secret values an agent cannot obtain)

- [ ] `DEPLOY_SSH_KEY` - a private key authorized on `vx-worker-02` for `stone`
      (plus optional `DEPLOY_SSH_KEY_PASSPHRASE`).
- [ ] `DEPLOY_KNOWN_HOSTS` - `ssh-keyscan -p 22 vx-worker-02` from a trusted
      network. Fail-closed; there is no TOFU fallback.
- [ ] `ENV_FILE_BASE64` - base64 of the host `.env`. Start from the committed
      `.env.example`, which is the authoritative key list. It is written to
      `/srv/md0/vxtpl/etc/.env` only when that file is ABSENT, so re-cutting this
      secret does not update a running host - drift is silent until a rebuild.
- [ ] SSH `vx-worker-02` once: create `/srv/md0/vxtpl`, confirm GHCR/ACR login.
- [ ] `OIDC_CLIENT_SECRET` in the host `.env`. This one credential unlocks both
      login and all S2S calls (ADR-003).
- [ ] `ATLAS_API_URL` and `RUNOS_API_URL` in the host `.env` - base URLs only,
      no tokens. Without them chat falls back to a mock (which a deployed stage
      refuses unless `ALLOW_MOCK_ON_DEPLOY=on`) and skills report unavailable.
- [ ] Release: `git tag vX.Y.Z && git push origin vX.Y.Z`, then approve the
      pending `production` deployment. DB structure changes go through
      `db-init.yml` (`confirm=yes` + `expected_sha`), never the deploy chain.
- [ ] After a commit that ADDS a `deploy/database/ddl/incr/` file, run
      `db-init.yml` (it does not wait for a release: the pinned commit's DDL is
      rsync'd to `<STACK_ROOT>/db-init/<sha>/`) and read the log: one
      `applying incr <file>` line per NEW increment, `N applied, M already
      recorded`, then the resulting table list. db-init keeps a ledger
      (ADR-008, `vxtpl_meta.applied_ddl`): each file applies once, the
      00 / 97 / 98 trio on a fresh database only. The counts are still checked
      on both sides, so a tree that arrives short fails - which the 2026-09-01
      run did not (it applied the host's stale copy, silently applied nothing,
      and left the challenge schema missing in production).
- [ ] ONCE, for a database that predates the ledger: db-init refuses to run
      until told where the database stands -
      `gh workflow run db-init.yml -f environment=production -f action=apply -f confirm=yes -f expected_sha=<sha> -f bootstrap_through=0003`
      checks the 0003 usage attribution column and, for the example, the 0002
      challenge constraint before recording baseline + 0001..0003. Each new
      increment and its ledger entry commit together. Passing bootstrap again
      once the ledger has rows is refused. Retry with the bootstrap input empty
      if the ledger was initialized and a later increment failed.
- [ ] Before changing a deployed database, run `action=verify` with the pinned
      source SHA and the target Environment. This reads the product and
      platform tables, service role state, and migration ledger without
      changing the database. Review missing ledger history and pending files
      before considering `apply`.

### Turning the beta tier on (ADR-007; a product's choice, off for vxtpl)

The workflows route `beta-*` -> the `beta` Environment; WHERE the stack lives
and what it is called are that Environment's own variables (ADR-007
amendment). What a product supplies:

- [ ] `beta` GitHub Environment (no reviewer): `gh api -X PUT repos/<org>/<repo>/environments/beta --input - <<< '{"wait_timer":0}'`.
- [ ] Environment variables on it: `STACK_ROOT` (e.g. `/srv/md1/<code>`, the
      second array) and `PROJECT_NAME` (`<code>-beta`); `gh variable set STACK_ROOT --env beta --body /srv/md1/<code>`.
      The deploy refuses to run without them. `production` carries its own
      (`/srv/md0/<code>`, `<code>`).
- [ ] Secrets on it: `DEPLOY_HOST`, `DEPLOY_USER`, `DEPLOY_PORT`, `DEPLOY_SSH_KEY`,
      `DEPLOY_KNOWN_HOSTS` (the same host as production, entered again - GitHub
      cannot share environment secrets) and `ENV_FILE_BASE64` for the BETA `.env`
      (`NEXT_PUBLIC_APP_ENV=beta`, the beta port from the registry,
      `POSTGRES_DB=vxturebiz_<snake>_beta`, `DATABASE_URL=...@<code>-beta-db:5432/vxturebiz_<snake>_beta`,
      `OIDC_CLIENT_ID=<code>-beta`, `NEXT_PUBLIC_APP_URL=https://beta-<code>.vxture.com`).
- [ ] The `<code>-beta` OIDC client registered (10-platform-registration-checklist).
- [ ] SSH the host once: create `/srv/md1/<code>` on the second array, writable by `DEPLOY_USER`.
- [ ] The `beta-<code>.vxture.com` vhost on the shared edge -> the beta port.
- [ ] First beta release: `git tag beta-YYYYMMDD.1 <sha> && git push origin beta-YYYYMMDD.1`
      (builds, deploys, no approval), then
      `gh workflow run db-init.yml -f environment=beta -f action=apply -f confirm=yes -f expected_sha=<sha>`.
      Deploy first (it creates the db container the DDL runs in), db-init second.
