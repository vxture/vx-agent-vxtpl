# Create a product from Vxtpl

```sh
git clone https://github.com/vxture/vx-agent-vxtpl.git
cd vx-agent-vxtpl
node scripts/init/create-product.mjs my-prod
cd ../vx-agent-my-prod
pnpm install --frozen-lockfile
pnpm dev
```

Use a product code matching `^[a-z][a-z0-9_-]{0,31}$`. The generator copies the
managed files to a new sibling Git repository and applies the product name
cascade. Pass `--output` for a different new path, `--dry-run` to inspect the
selection or `--with-emberstorm` to include the challenge module.

The generated workspace uses the raw product code for the brand, app and
Compose identifiers. PostgreSQL identifiers use underscores and platform
secret names use uppercase. The generator excludes runtime data, local
credentials and the source product's planning and liaison records.

## Configure the product

1. Set the product identity in `portals/packages/shared/src/brand.ts`.
2. Configure the landing mode in `portals/app/product.config.json`. Choose
   `overview` for work home or `direct` for the configured product destination.
3. Register routes and navigation in `portals/app/app/framework/`. Use
   `/system/frameworks` in development to inspect the standard layouts.
4. Replace sample capabilities, role combinations and business content.
   Supply the domain work source through `framework/recent-work.server.ts`.
5. Follow the [platform registration checklist](../50-deployment/10-platform-registration-checklist.md)
   and the [GitHub bootstrap checklist](../50-deployment/20-github-bootstrap-checklist.md).
   Use the assigned origin, port, secrets and grants for the new product.

## Apply the Atlas and Runos patterns

Use the server-side examples in [Atlas and Runos integration](../50-deployment/30-l1-integration-plan.md).
Expose the appropriate product route and capability through the same-origin API.
Check the registered test workspace and collect provider receipts through product
operations before release.
