# GitHub bootstrap checklist

## Repository

1. Create the product repository under the owning organization and enable secret
   scanning and push protection according to platform governance.
2. Supply `NODE_AUTH_TOKEN` with GitHub Packages read access for CI and
   `VXTURE_PACKAGES_READ_TOKEN` as a separate Dependabot secret.
3. Push the initial `main` branch and confirm that `quality-gate`, `build`,
   `test-coverage`, `audit` and `gitleaks` run successfully.
4. Apply [the main ruleset](rebuild/main-ruleset.json), then verify required
   checks, squash-only PRs and the empty bypass list.

## Production

- Create the `production` GitHub Environment with a required reviewer. Configure
  `STACK_ROOT` and `PROJECT_NAME` for the target stack.
- Supply the deployment SSH and tailnet credentials and trusted known hosts.
  Scope shared package, registry and tailnet credentials to the product.
- Register and configure the public origin, edge upstream and allocated port
  together. Set the operator host environment from `.env.example`.
  `ENV_FILE_BASE64` initializes an absent host file. Apply live environment
  updates through the deployment operator.
- Configure the registry namespace and access. Worker-side ACR pull may use
  `ACR_PULL_REGISTRY` when the host has a dedicated registry endpoint.
- Follow [the deploy chain](00-index.md) for image publication, production
  approval, health checks and rollback. Use the separate database workflow
  for schema verification and application.

For a beta stack, configure separate stack variables, origin and Accounts
registration before using that environment's maintenance workflows.
