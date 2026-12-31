# Platform registration checklist

## Identity and access

- Register the product, origin, host port and designated acceptance workspace.
- Register the customer OIDC client with the product's callback, sign-out
  destination and back-channel logout URL. Use the registered confidential
  client for token exchange.
- Register the separate workforce client for `/operations` and its auth routes.
  Configure the deployment ID, registration generation and local operator
  grants in the target environment.
- Run `pnpm audit:identity --strict` with the intended server configuration.
  Confirm customer login, deep-link return, workspace switching and central
  logout. Confirm workforce login, local permissions and realm isolation.
- Verify the assigned product seat and workspace coverage separately. Confirm
  C2 behavior for admitted, unassigned and uncovered users.
- For launcher recommendations, grant `configuration.read` for resource
  `launcher` to authorized workforce viewers and `configuration.manage` on the
  same resource to authorized publishers. Apply DDL increment 0009 before
  deploying the configuration editor.

## Provisioning and providers

- Register the signed delivery endpoint `/api/webhooks/vxture`, usage metrics
  and the authenticated `POST /api/usage/flush` schedule. Verify delivery
  acknowledgement, reconciliation and replay under the original event key.
- Configure `ATLAS_API_URL` and a product route grant. Run both the route and
  direct-model samples in `/operations/integration/sample`. Keep the requested
  target, serving model, request ID and task ID.
- Configure `RUNOS_API_URL` and the designated read capability grant. Check
  discovery, invocation and outcome acknowledgement.
- Set `PLATFORM_DEMO_WORKSPACE_ID`, `PLATFORM_DEMO_SUBJECT` and
  `PLATFORM_DEMO_RUNOS_CAPABILITY_ID` for the live integration samples. Use the
  approved operator and customer workspace. Verify stored receipts after reload.
- Supply secret values through the protected deployment configuration. Use
  `.env.example` for the key list.

## Release identity

```sh
pnpm run doctor --stage production --url https://vxtpl.ruyin.work --expect-version <tag> --expect-sha <commit>
```

A matching health response confirms the deployed release. The access and
provider checks above confirm the platform integration.
