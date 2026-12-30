# vxture-vxtpl

Vxtpl is a deployed Vxture product and a reference workspace for new products.
It uses Vxture Accounts, workspace entitlement and provisioning, Atlas inference,
and Runos capabilities. Emberstorm is an optional example module.

## Run locally

Use Node 24, the pnpm version in `package.json`, and a `NODE_AUTH_TOKEN`
with read access to the registries in `.npmrc`.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Local development supports offline fixtures. Use `.env.example` to configure
live integrations and `pnpm doctor` to check their configuration.

## Product surfaces

| Route | Purpose |
| --- | --- |
| `/`, `/gate`, `/home` | Product entry, access checks and workspace home |
| `/home/work`, `/assistant`, `/settings` | Work records, assistant and customer settings |
| `/play` | Emberstorm challenge |
| `/operations/integration` | Workforce integration status and acceptance |
| `/system/frameworks` | Development gallery for the shared layouts |
| `/api/health` | Service and release identity |

## Create a product

```sh
node scripts/init/create-product.mjs my-prod
```

The generator creates a sibling Git workspace. Use `--with-emberstorm` for the
example module. Follow the [product setup guide](docs/40-implementation/20-creating-a-product-from-vxtpl.md)
and the [deployment checklist](docs/50-deployment/00-index.md).

## Reference

- [Product definition](docs/20-specs/10-product-definition.md)
- [Architecture and layout](docs/30-design/10-template-foundation.md)
- [App workspace](docs/40-implementation/10-app-workspace.md)
- [Working agreement](CLAUDE.md)
