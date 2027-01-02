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
3. Register customer pages in `portals/app/app/framework/customer-catalog.ts`. Use
   `/system/frameworks` in development to inspect the standard layouts.
4. Replace sample capabilities, role combinations and business content.
   Supply the domain work source through `framework/recent-work.server.ts`.
5. Follow the [platform registration checklist](../50-deployment/10-platform-registration-checklist.md)
   and the [GitHub bootstrap checklist](../50-deployment/20-github-bootstrap-checklist.md).
   Use the assigned origin, port, secrets and grants for the new product.

## Copy a product section

| Section | Page and layout | Product code to supply |
| --- | --- | --- |
| Work overview, list and detail | /home, /home/work, /home/work/[id] | Implement the work provider in framework/recent-work.server.ts. Return scoped records and pagination through WorkResult and WorkRecordResult. |
| Professional consultation | /consultation, ThreePaneWorkspace | Replace consultation/sample.ts and project data. The example uses browser memory for projects, conversations and drafts. Connect the authorized KARDA supply and Atlas routes through the consultation API. |
| Assistant | /assistant and the side panel | Supply product skills, operation policy and the assistant transport. Framework manages conversation controls and durable runs. |
| Customer settings | /settings and /settings/[section] | Register the groups in settings-catalog.ts and supply the detail rows. The catalog drives sidebar, overview cards and valid detail links. |
| Emberstorm | /play, optional | --with-emberstorm installs the challenge routes, data and presentation. The default generation uses an empty work provider and omits challenge settings and home metrics. |

Mark a customer page with loginReturn: true after the page implements its own
product entry check. A local right sidebar sets ownsRightPanel: true so the
global assistant opens as a drawer. Add the actual App Router page and its
server access check when registering a new route.

## Apply the Atlas and Runos patterns

Use the server-side examples in [Atlas and Runos integration](../50-deployment/30-l1-integration-plan.md).
Expose the appropriate product route and capability through the same-origin API.
Check the registered test workspace and collect provider receipts through product
operations before release.

CI builds the reference workspace and a newly generated product without
Emberstorm. The generated smoke check starts the standalone server and verifies
the common work, assistant, consultation, and settings pages. The challenge
entry and challenge settings must return 404 in that variant.
