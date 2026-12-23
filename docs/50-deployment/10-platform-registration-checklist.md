# Platform-side registration checklist

Platform-line actions that must exist before a product repo can make a real call.
They are code-external: performed in the platform repo and platform consoles, not
here. Authority: `product_240_repo-template.md` section 2.8.

Two columns below: what is already true for **vxtpl**, and what a product copied
from vxtpl has to obtain for itself. Nothing here is optional - an unregistered
product gets a plausible-looking `400 invalid_client` or `400 invalid_target` and
no hint about which of these steps is missing.

## Directory and plan

- [x] **vxtpl** product row in the platform product directory (`product.products`,
      `product_code='vxtpl'`, `status='active'`). Other products can also target
      `audience=vxtpl` because of this row.
- [ ] Plan structure (subscription tiers) seeded for the product. **Not done for
      vxtpl**: the platform seed defines no vxtpl plans or `plan_components`, so
      the subscription leg of the S2S coverage gate cannot be satisfied. The
      workable leg today is provisioning (below).

## OIDC (customer realm)

- [x] **vxtpl** OIDC client registered, realm = customer, status active.
- [ ] `vxtpl-beta` client. **Deliberately not registered** - vxtpl is prod-only
      (ADR-002). A product that turns the beta tier on (ADR-007) registers
      `<code>-beta` before its first `beta-*` tag, since the double client is
      canonical (back-channel logout is a single-URI hard constraint).
- [x] `client_secret_hash` provisioned. **This same client_id/client_secret pair
      is also the S2S credential** (ADR-003) - there is no separate S2S secret to
      request, and asking for one is asking for something that does not exist.
- [x] The production customer client uses `https://vxtpl.ruyin.work` for
      `/auth/callback` and `/` after sign-out.
- [ ] Verify the production customer back-channel at `/auth/backchannel-logout`
      with a real central logout.
- [x] Opera shows the enabled production `vxtpl-operations` client in the
      `workforce` realm. The registration uses the product origin for
      `/operations/auth/callback`, `/operations`, and
      `/operations/auth/backchannel-logout`.
- [x] Stage the workforce registration in the protected host environment on
      worker02. Docker Compose configuration validates and the running app is
      healthy.
- [x] Enable the vxtpl operations entry in Opera with Super Admin as the
      effective owner. The production database has applied
      `0004_workforce_permission`. The operator has `integration.read` and
      `members.read` in the stable `vxtpl-production` deployment scope for
      diagnostics and member-directory acceptance.
- [ ] Deploy an image with the workforce startup and verify the employee login,
      authorization, and logout. Check the diagnostics page with the operator,
      and verify that a customer session cannot access the workforce plane.
- [x] Allowed scopes `openid profile email phone`. Nothing needs adding for S2S:
      the exchange grant never reads `allowed_scopes` and derives the minted
      scope from the audience alone.
- [x] **`oidc_clients.product_id` backfilled to the product row.** Easy to miss
      because it is separate from registering the client and registering the
      product, and it is what makes `act.sub` resolve. Without it every token
      exchange answers `400 invalid_client` even with a correct secret. Verify:
      `select p.product_code from appoidc.oidc_clients c join product.products p on p.id = c.product_id where c.client_id = 'vxtpl'`

## Framework identity cutover

For the Framework identity cutover, use `pnpm audit:identity --strict` from
the source checkout with the intended server process configuration supplied
through environment variables. The command checks the installed package cohort,
the two OIDC registrations, the selected customer mode and Redis URL syntax.
It emits statuses and uses exit 1 for pending prerequisites, including the
production bootstrap. Exit 2 indicates the preflight itself failed.

For the existing production stack, update the protected
`/srv/md0/vxtpl/etc/.env` through the deployment operator. Use the Opera
workforce template for the product ID, issuer, client ID and URLs, and supply
the issued `WORKFORCE_OIDC_CLIENT_SECRET` through the deployment secret
channel. The product also requires `VXTPL_DEPLOYMENT_ID` and a positive
`WORKFORCE_CONFIG_GENERATION`. `ENV_FILE_BASE64` only initializes an absent
host file. The running v0.4.15 image does not mount the workforce runtime;
its replacement requires a build containing the registered startup.

Keep the customer RP in `legacy` until the Framework bootstrap and the
registered customer and workforce paths have been verified. Use the separate
workforce registration to verify each plane's login, authenticated access
and revocation on the intended deployed environment.

## Workspace coverage for service tickets

- [ ] For a workspace-bound service ticket, confirm that the workspace has an
      active/trialing subscription or a provisioned state for the calling
      product. Without coverage, exchange returns `400 invalid_target`.
- [ ] For interactive C2, verify that Accounts issues an OBO ticket bound to
      the signed-in user, organization and workspace. An empty entitlement
      can be returned for a workspace without subscription coverage.

## Provisioning webhook (C3)

- [x] **vxtpl** registered in `product_webhooks` with its tailnet delivery
      address (`VXTPL_WEBHOOK_BASE_URL`).
- [x] `VXTPL_PROVISION_WEBHOOK_SECRET` live on the platform side and transported
      to the deploy host (liaison letter 90).
- [ ] Confirm delivery to `/api/webhooks/vxture`, the current workspace's
      acknowledgement and a reconciliation pass.
- [ ] Confirm the registry entries for `vxtpl.chat.messages` and
      `vxtpl.game.runs`, the scheduler for `POST /api/usage/flush`, and the
      original platform event ID returned on replay.

## Provider grants

- [ ] **Atlas route inference.** Set `ATLAS_API_URL` and use Opera to grant the product
  an active chat route. The product reads `GET /v1/model-routes` with the workspace
  OBO ticket and applies the current product tier. Run the sample in
  `/operations/integration/sample` and record the selected route, model, request ID and task ID.
  Atlas owns inference metering.
- [ ] **Atlas direct model inference.** In the same workspace, use the designated
  operator to load an Atlas catalog that supplies `modelType` and select a chat model reachable through
  a product route grant or covered by a matching tenant model grant. Run
  the model action in `/operations/integration/sample` and record the requested model,
  serving model, request ID and task ID. Atlas authorizes the call.
- [ ] Reload `/operations/integration/sample` in the same UTC day and run preflight as the
  same designated operator. Confirm both successful receipts return and
  that used probes are disabled.
- [ ] **Runos capability.** Set `RUNOS_API_URL` and set
  `PLATFORM_DEMO_RUNOS_CAPABILITY_ID=markitdown.document-to-markdown` for the
  designated operator and workspace. Confirm the caller can discover the
  connector and resolve its `convert_to_markdown` read operation. The sample
  sends a fixed inline HTML document and verifies Markdown output and the
  outcome acknowledgement. Record the capability, call ID, task ID and
  acknowledgement. Platform operators manage the grant in the target environment.

## Secrets transport

- [ ] All secret values are owner-transported - never committed, never sent over
      insecure channels. Org-level shared credentials (ACR, tailscale, npm token)
      are configured once at the org and shared to the repo, not duplicated.

## Candidate acceptance

Check the deployed environment and version using `pnpm run doctor --stage production --url
https://vxtpl.ruyin.work --expect-version <version> --expect-sha <commit>`.
For beta acceptance, supply the beta origin and `--stage beta`. The doctor
compares the Git SHA at the precision published by the build health endpoint.
Verify Atlas and Runos URL
presence, an active authorized Atlas chat route eligible at the product tier, and the approved read-only Runos
capability in the designated workspace. The product needs
`PLATFORM_DEMO_WORKSPACE_ID`, `PLATFORM_DEMO_SUBJECT`, and
`PLATFORM_DEMO_RUNOS_CAPABILITY_ID` for the metered demonstration.

Sign in to product operations with the read and execute grants. In the same
browser, use a separate tab to sign in as the designated customer user. Verify
the assigned seat, C2
read, provisioning ACK and missed-delivery recovery, then retain the C3 event
ID, both Atlas request IDs, and Runos call ID and outcome acknowledgement. Finish
with logout from another product in the same central session and check the
Vxtpl gate transition.


| Evidence | Validation in Vxtpl | Complete when |
| --- | --- | --- |
| C1 provider, session and OBO | \`/operations/integration/sample\` preflight and a live login | Discovery, selected workspace, proper audience and successful return to the requested product route |
| C1 central logout | Sign out in a second product in the same central session | Vxtpl returns to the gate and the session read shows the session is gone |
| C2 admission and entitlement | Check an assigned member, an unassigned member and test subscription states | Admission and denial are distinct from expired subscriptions and unavailable responses |
| C3 delivery and reconciliation | Verify provisioning state, platform delivery ACK, duplicate event and missed-delivery recovery | Compare platform acknowledgement with local state at the same event sequence |
| C3 usage and replay | Run the explicit usage probe and read the platform receipt and quota | The original event ID is returned on replay and workspace quota reflects the real event |
| Atlas route | Authorized route check and inference by `endpointCode` | Nonempty response, requested route, serving model and correlated request ID |
| Atlas model | Live catalog and inference by `modelCode` | Nonempty response, requested and serving models, and correlated request ID |
| Runos | Entitled discovery and explicit read probe | Matching capability and call ID plus acknowledged outcome |
