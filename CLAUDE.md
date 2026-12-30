# vxture-vxtpl Repository Standards

## What vxtpl is

Vxtpl is a deployed product and the reference workspace for new Vxture products.
Use pnpm and the pinned dependencies in the lockfile. The governing standards
are listed in [the platform standards index](docs/10-standards/00-index.md).
Resolve organization-wide standards gaps with the platform maintainers.

## Name cascade

The product code matches `^[a-z][a-z0-9_-]{0,31}$`. The generator
`scripts/init/create-product.mjs` applies the name cascade through the rename
script. Application code reads `BRAND.productCode` from
`portals/packages/shared/src/brand.ts`.

| Item | Vxtpl value |
| --- | --- |
| Product code and package scope | `vxtpl`, `@vxtpl/*` |
| Customer OIDC client IDs | `vxtpl`, `vxtpl-beta` for an optional beta stack |
| Compose project and containers | `vxtpl`, `vxtpl-app`, `vxtpl-db`, `vxtpl-redis` |
| Database and app role | `vxturebiz_vxtpl_prod`, `vxtpl_svc` |
| Image | `ghcr.io/vxture/vxtpl-app` and the ACR mirror |
| Stack root and origin | `/srv/md0/vxtpl`, `https://vxtpl.ruyin.work` |

Use the platform port registry for new allocations. Keep the Compose mapping,
application port and edge upstream consistent.

## GitHub and releases

- Branch from `origin/main`. Merge through a PR with passing checks and squash
  history. The [branch ruleset](docs/50-deployment/rebuild/main-ruleset.json)
  requires `quality-gate`, `build`, `test-coverage`, `audit`, and `gitleaks`.
  Keep those job names and the ruleset in sync.
- Tag a tested main commit as `vX.Y.Z`. The tag build verifies the matching main
  checks, publishes the image and release manifest, and queues the production
  approval. The [deployment guide](docs/50-deployment/00-index.md) covers retries
  and rollback.
- Use `db-init.yml` for schema changes. Keep SQL, Prisma models, column grants
  and the migration ledger consistent.
- Keep credentials in GitHub or host secret configuration. Enable push
  protection and run the local gitleaks hook with
  `git config core.hooksPath .husky`.
- Keep CI dependency audit, scheduled SCA monitoring and Dependabot enabled.
  Document any package-version exception in `.osv-scanner.toml`.
  Configure the npm registry credential in Dependabot separately from Actions.
- Keep the npm workspace private and the source repository visibility aligned
  with platform governance. Follow the platform rules for licensing.

## Rigid zone / exemplar zone

Reuse the governance checks, release flow, platform identity and entitlement
boundaries, signed provisioning, usage idempotency, database privileges and
documentation taxonomy. Consume the common layout and controls from Framework
and Design System packages.

Configure the product identity, routes, navigation, entitlement content, skills,
business tables and product pages in the copied workspace. Keep product data
outside `vx_provision`, `local_authz` and `local_usage`.

## Repository hygiene

Follow the [documentation map](docs/00-meta/00-index.md), keep ADR IDs stable,
and retain platform correspondence as an append-only record. Keep runtime
artifacts and credential files out of Git. Use ASCII for source, configuration
and root metadata.
