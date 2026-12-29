# The app workspace

Vxtpl pins the four Framework App and AI packages and Design System in
`portals/app/package.json` and `pnpm-lock.yaml`. Verify the installed production
cohort with `pnpm audit:cohort --strict --stable`.

Next instrumentation mounts registered identity only in the Node runtime.
The customer plane opts in through `VXTPL_IDENTITY_RUNTIME=registered`.
Workforce requires its own registration and uses the product's PostgreSQL
grants and audit store. Apply the reviewed workforce migration through the
existing db-init process before enabling the operator plane in a deployment.
The product-owned Redis connection must pass its startup check before either
selected plane is mounted. Customer entitlement cache invalidation covers
the application and registered Framework caches. Workforce history projection
and resource metric inventories remain outside this identity adoption batch.

The identity preflight checks installed packages and local configuration.
A running server and real platform verification supply separate deployment
evidence.

## Layout

A pnpm workspace with two packages under `portals/`, per the governance
source-directory slots:

```
portals/
  app/                  @vxtpl/app     - the Next.js 15 application (App Router)
  packages/shared/      @vxtpl/shared  - product identity constants
```

`@vxtpl/shared` exists to hold exactly one thing well: `BRAND`, the single source
of product identity. Everything that names the product - the health payload, C2
entitlement lookups, the C3 webhook's wrong-product check - reads
`BRAND.productCode` from there. Never derive the product code from
`OIDC_CLIENT_ID`: the beta client is `vxtpl-beta` while the product code stays
`vxtpl`, so on any non-prod stack the two diverge and every attribution is wrong.

`@vxture/shared` (note the different scope) is the published org package, resolved
from GitHub Packages. It owns the health-identity helper and the subscription
value domains. Import from it rather than re-implementing - a local copy of
`TIERS` is what TD-001 was about.

## Framework package adoption

On an RC integration branch, run `pnpm audit:cohort --strict` after the frozen
install to verify exact package versions, registry lock entries and the
installed App pair. Add `--stable` when verifying a production template.
Main and pull requests into main require the stable check once Framework
dependencies are declared. AI packages are checked together when adopted.

## Local development

```bash
pnpm install                 # needs NODE_AUTH_TOKEN for the @vxture scope
cp .env.example .env
pnpm dev                     # http://localhost:4000
```

An empty `.env` works: entitlement and chat fall back to mock resolvers, and
`/api/chat` resolves against a local dev workspace rather than demanding a
session, so every page is explorable with no credentials. Set `MOCK_TIER=free`
to send a mock chat turn, or `MOCK_TIER=pro` to exercise work history. `MOCK_TIER` /
`MOCK_STATUS` / `MOCK_BUNDLED` drive the mock entitlement resolver to any
tier x status combination, which is how the gating logic gets exercised without a
platform.

Both affordances are gated on `DEPLOY_STAGE` (`app/lib/deploy-stage.ts`), which
the image always sets from the git ref. On `production` or `beta` the mock
resolvers refuse to start and chat requires a real session. That guard is the
whole difference between this and the old `DEMO_WORKSPACE_ID`, which applied on
every stack: a deployed app resolving entitlement for a workspace nobody owns
grants or denies paid access on the strength of an env var, with a badge on a
status page as the only signal.

The gates CI runs, in the order they are cheapest to fix:

```bash
pnpm type-check:all
pnpm test
pnpm lint:docs-numbering
pnpm lint:data-design
```

## Product session lifecycle

The standard Framework account menu owns sign-out on both planes. Emberstorm
uses the same Framework action in its fullscreen menu. Product registration
supplies the post-logout URI for each plane. The Framework client keeps the page
open when sign-out fails and starts top-level navigation only after the local
session operation succeeds.

Framework navigation preserves the product destination through the gate and
verified login handshake, including cancellation. Workspace and subscription
links come from Vxtpl configuration. The customer and workforce server
checks govern access to their respective pages.

The OIDC callback consumes one Redis state record after checking the binding
cookie created by the initiating browser. Redis arbitrates refreshes across
instances. A refresh can update only the live record it rotated. Logout
deletes the record atomically and a short-lived sid marker prevents a callback
already in flight from recreating it.

On `POST /auth/backchannel-logout`, Vxtpl verifies the registered client's
standard OIDC logout token. It acknowledges the delivery after Redis applies
the revocation. A storage failure returns a retryable response. Repeat
deliveries are safe and act on the same central sid.

`GET /auth/events` is a same-origin SSE stream for a live RP cookie. Each
browser tab shares the stream across session consumers. Redis publication
tells open pages when their RP session ends. A transport reconnect rechecks
the session store. Chat opens its recovery overlay and retains the draft.
Ordinary work pages and Emberstorm return to the gate.

## Assistant workspace

`/chat`, `/assistant` and the header assistant use the same Framework AI
panel, task session and workspace-scoped history. The full-page presentations
pair the conversation with the Framework canvas for progress and results.
Task references and provider receipts stay in the durable execution record.
Switching presentation or closing a dock
keeps the task and draft in the current product scope.

The assistant defaults to the Framework confirm-each-action mode. Messages and
user-selected UTF-8 text or Markdown attachments send directly in each enabled
mode. Selected Runos capabilities require server-mandated approval in Vxtpl.
Voice input is a visual control.
Drafts and pending intents are journaled in session storage. Completed results
and recovered task status come from the assistant service. A no-database local
development workspace runs the same task flow with process-local storage that
resets on restart. The product assistant uses the workspace's authorization,
model grants, skill permissions and metering through the chat runtime.

### Business operation confirmation

Answers, summaries, analysis and drafts returned to the user use the ordinary
conversation flow. They require no business risk classification or confirmation.
When the assistant proposes to act in the business system, it identifies the
operation, target and arguments from the product's capabilities. If the operation
or target is unclear, it asks for clarification in the conversation.

The business implementation defines its operation catalog and the conditions
that make an operation routine, high risk, or subject to mandatory confirmation.
Risk can depend on the target, fields, current state, or scope of the change.
The server validates the proposal and permissions, resolves risk from the
product rules, then applies Framework's confirmation policy. Treat unassessed
risk on a recognized operation as high. Reject unregistered or unauthorized
operations. Present the operation, target, and impact when asking for
confirmation, and recheck authority before applying it.

## Product access and provisioning

The operations integration page uses the published Framework diagnostics view.
Its GET report checks the registered workforce session, the current platform
association and the local `integration.read` grant before reading evidence and
again before returning it. The directory preflight uses Framework's owner and
`members.read` checks. The report contains observations and an opaque scope key.
Authorization decisions use the existing workforce audit store.

Platform verification belongs to the operations plane. The registered sample
workspace is `/operations/integration/sample`. The tenant launcher and help
only show `/platform-check` when `tenantPlatformOverview` is set to `true` in
`portals/app/product.config.json`. This page reads the signed-in workspace's
subscription and product access. It exposes no diagnostic report or actions.

The public product entry is `/`. The workspace home and its sibling work pages,
settings, assistant pages, help and entitlement examples check the same
customer access decision as `/api/access` on the server. A denied request goes
to `/gate` with its original product destination. Middleware only checks for
cookie presence. The optional tenant access overview checks workspace identity
so it can display the subscription decision to the signed-in tenant.

The web gate, chat, game APIs and recent work read the current platform seat
for the verified account and workspace before returning protected data or
running an operation. Subscription and feature checks remain independent.
A current denial and a temporarily unavailable platform decision have distinct
UI and API responses.

The canonical webhook validates the signed payload and applies the delivery,
workspace state and ordering watermark in one transaction. Unversioned notices
do not advance the watermark. A ready response to the platform uses a product
service ticket bound to that workspace. Its receipt is recorded per workspace
and sequence after the platform confirms it.

The Node runtime starts provisioning reconciliation in configured deployments.
It uses the product-scoped provisioning-read ticket to walk the platform list
at startup and every 15 minutes after a round. It applies newer states and
retries missing ready acknowledgements. Pending or absent rows leave local
state in place. Operations can also invoke the internal reconciliation route
with the shared internal job token already used by the usage flush route.

## Platform integration acceptance

Open **Registered workspace acceptance** from the operations integration page. The first action reads the
Accounts issuer and keys, the verified workspace session, the OBO exchange,
current product access, the first roster page, entitlements, the provisioned
instance state, the Atlas authorized chat routes and the Runos capability catalog.
The designated operator also sees the Atlas direct-model catalog.
The roster row displays a count for the first page. Each row requires evidence
from its own source.

Configure a dedicated customer workspace and acceptance account using
`PLATFORM_DEMO_WORKSPACE_ID` and `PLATFORM_DEMO_SUBJECT`. For Runos, set
`PLATFORM_DEMO_RUNOS_CAPABILITY_ID=markitdown.document-to-markdown` for the
included HTML conversion sample. The acceptance check calls the same adapter
as the workspace's **Convert and summarize HTML** chat workflow.
Use the registered customer account with an active product seat in a separate
tab of the same browser. The operations session authorizes the report and the
explicit execution, with separate `integration.read` and `integration.execute`
grants. The registered customer session determines the workspace and supplies the
subject for OBO calls. The server checks that both scopes still match before
dispatch and before returning the receipt.

1. Run the C3 usage replay. Keep the returned original event ID as the receipt.
   The same UTC-day workspace key is sent twice through the worker's
   workspace-bound product service client.
2. Run both Atlas inference samples and the Runos invocation. Each action
   uses fixed sample content and its own daily attempt limit. The Atlas route
   action uses the first active authorized chat route eligible at the product
   tier. The model action rereads the catalog for active entries with
   `modelType: "chat"` and sends the chosen code for Atlas to authorize.
   Record the requested target, actual model,
   request ID and task ID for each. Runos also confirms receipt of the
   outcome report.
3. Trigger provisioning through the platform and recheck the workspace's stored
   state. After signing out of the customer session, recheck the report and
   verify that sample execution is unavailable.

Record the tested environment, build, workspace, time and receipts in the
[batch tracker](../70-workplan/10-template-foundation-batches.md).
Preflight restores successful receipts for the current UTC day after a
refresh or sign-in for the same designated account, organization and
workspace. A used daily attempt remains blocked even if it has no recoverable
receipt. The route, direct-model and Runos actions reserve attempts
independently.
Use the [integration general rules](https://claude.ai/code/artifact/20e37039-ea59-4c5d-9fab-ba3ca3ad54f0)
and [product integration example](https://claude.ai/code/artifact/f0bd83c7-6296-4200-a7d8-108b7755f584)
for the platform interface contract.

## Entitlement and usage runtime

Interactive C2 reads use an OBO ticket from the verified current session. A
workspace without subscription coverage can return an empty entitlement and
show the subscribe action. A failed exchange, invalid response, or unavailable
platform blocks protected operations with a temporary-unavailability response.
Product seat checks use the live platform decision.

Vxtpl shares C2 snapshots in Redis for up to 45 seconds. Open and close events,
subscription notifications, reconciled versions and confirmed usage receipts
evict the workspace snapshot. The Redis write checks the marker captured before
the platform request so a delayed response cannot restore an evicted snapshot.
When Redis is unavailable, C2 reads the platform directly.

The Node runtime starts the usage worker when `USAGE_FLUSH_MODE` is set. It
runs at startup and five minutes after each pass. `POST /api/usage/flush` runs
the same job on demand with the internal job token. Both entry points acquire
the same Redis lease within a deployed stack.

The worker exchanges a platform service ticket for each workspace and sends
the original amount, end-user attribution and idempotency key. A valid 200
receipt with `event_id` and completed cache eviction clears the local row.
Unconfirmed rows keep their original keys for replay.

## How a chat turn flows

The catalogue response carries a workspace scope label derived from the
verified account, organization and workspace with the product's confidential
client key. Both chat surfaces send it with each turn. The
API verifies the live session and compares the expected scope before inference
or usage recording. A recovery check for the same scope restores the mounted
conversation. A different scope starts clean. Recovery only reads the catalogue,
and the user chooses whether to send the previous draft.

A chat turn exercises the integration chain:

1. **Session** - `api/chat/route.ts` resolves the RP session cookie to an
   `AuthUser` plus the raw access token (`auth/lib/session.ts`). No session, no
   turn: the workspace is what entitlement is scoped to, what the S2S token is
   minted against, and what Atlas attributes the call to.
2. **Entitlement** - `entitlement/resolver.ts` resolves the workspace's tier via
   C2 with the current OBO ticket and the shared 45-second cache.
3. **Gate** - The API checks the current product seat and combines the Atlas
   route directory with the workspace tier. A model must be an active chat
   route. The Vxtpl tier and skill checks use `entitlement/capability.ts`.
   A denied selection returns 403 before any inference or skill invocation.
4. **Token** - `lib/s2s-token.ts` mints an on-behalf-of S2S token by RFC 8693
   exchange. Tokens live 300 seconds and are cached per (audience, mode,
   identity) with a 30-second margin. See ADR-003 for why there is no
   `ATLAS_S2S_TOKEN`. The same OBO identity reads `GET /v1/model-routes` and
   makes the chat request. The server fetches routes on page load and before
   each turn.
5. **Skill** (optional) - `chat/skill-runner.ts` runs the Runos loop:
   discover -> resolve -> invoke -> report_outcome. It searches the catalog
   rather than hard-coding capability ids, because the entitled catalog is
   per-caller and changes without vxtpl redeploying. The HTML conversion
   workflow selects the specific connector and read operation via
   `runos/document-conversion.ts`, encodes inline HTML as the operation's
   `uri` argument and stops if conversion fails. Other skills can degrade
   the turn when their capability is unavailable.
6. **Inference** - `chat/atlas-client.ts` posts to Atlas `/v1/chat`, threading
   any skill result into the prompt. The completed turn shows the shared
   task ID, actual Atlas request and model, and Runos call and outcome when
   applicable. Chat and the assistant share the same
   error response. Atlas capacity limits return 429 with the retry delay when
   provided. Upstream account refusal returns 503 with a temporary-unavailability
   message and no provider account details. A failed turn leaves the draft in
   place. A new request requires an explicit send.
7. **Metering** - `usage/lib/buffer.ts` records one `vxtpl.chat.messages` event
   keyed by the real turn's task ID. The flush boundary converts an Accounts
   customer subject into the account UUID for optional end-user attribution.
   Deliberately not token counts: Atlas meters model tokens itself under
   `atlas.chat`, so reporting them here would double-count. A metering failure
   is logged and swallowed - it must not fail a turn the user already waited for.

## Things that look wrong but are not

- **`tenantId` on the Atlas request is a UUID from the token, not the product
  code.** Sending the product code appears to work while a grant exists, then
  fails with `400 INVALID_TENANT_ID` when it does not - an error that reads like
  a payload bug. A non-UUID also silently writes NULL into Atlas's request log,
  so the traffic vanishes from tenant rollups with no error at all.
- **`assertInternalTarget` accepts dot-less hostnames.** A single-label name
  cannot resolve on public DNS, so `http://worker-02:3100` is internal by
  construction - and that is exactly how the platform line publishes the Atlas
  and Runos base URLs.
- **A chat turn's Runos call mints on-behalf-of.** Not because service mode is
  unavailable (Runos accepts it since v0.6.0) but because the call is made by a
  person: OBO is what lets the platform derive the workspace from a verified
  token instead of trusting our claim, and what gives Runos a real end user to
  attribute the capability call to.
- **`usage` is absent rather than zero when Atlas reports nothing.** Zeros there
  would be a claim about consumption rather than the absence of one.
- **A Runos Skill returns instructions, not a result.** Runos distributes skills
  and never executes them, so a `result_kind: "distributed"` invoke hands back
  the skill's own content for vxtpl's runtime to use. Connectors and Executors
  return a payload; the skill runner handles both.
- **Prisma generates the client; it is not the schema authority.** `deploy/database/ddl/`
  is, and `db-init.yml` is the only thing that applies it. There is no migrations
  directory on purpose, and `check-data-architecture.mjs` enforces that the two
  stay in lockstep.

## Tests

`node:test` via `tsx`, colocated as `*.test.ts`. They are offline by
construction - no test reaches a network - which is what lets `test-coverage` be
a required check that never flakes.

The suite is not uniform coverage; it is weighted to the places where being wrong
is expensive: the OIDC claim bug-guards (`auth/lib/claims.test.ts` encodes two
confirmed platform integration bugs so they cannot come back), webhook signature
verification and rotation, usage receipt verification and replay, and the status page's
no-secret-leak invariant.

The three client test files (`lib/s2s-token.test.ts`, `chat/atlas-client.test.ts`,
`runos/client.test.ts`) exist for a narrower reason: they pin wire details that
fail *quietly*, and that nothing local can reproduce. A `_meta` block one level
too deep, an `accept` header missing one media type, a `tenantId` that is a
product code instead of a UUID, a `usage` block of zeros that means "unreported" -
each of those either works until it suddenly does not, or reports the wrong thing
forever without erroring. Those tests are the only place that knowledge is
checkable without a live platform.


## Framework RC product validation

The product owns the PostgreSQL CAS adapter in
`portals/app/app/product-host/ai-store.ts` and its DDL in
`deploy/database/ddl/incr/0005_ai_scope_state.sql`. The service role reads and
inserts scope records and updates their version and value. Deployment owns DDL.

The Framework App RC job exercises the registered identity host with
`scripts/framework-migration/verify-vt02.mjs` and its isolated installed
consumer. The Framework AI RC validation job checks out the selected vxtpl main commit,
installs frozen dependencies and generates Prisma before running
`node scripts/framework-migration/verify-vt05-postgres.mjs`. Set
`FW_INSTALLED_AI_CONSUMER` to a fresh isolated pnpm consumer of the two absolute
AI RC tarball paths. Set `VT05_POSTGRES_FIXTURE_URL` to a dedicated loopback
PostgreSQL admin URL pointing at the `postgres` database. The runner creates and
removes its database and service role. `VT05_OUTPUT` chooses the evidence folder.
The result records the installed package hashes, actual adapter and DDL hashes,
type check and PostgreSQL cases. Candidate validation uses synthetic authority
and upstream responses.


## Assistant tasks and text attachments

The product assistant dock and `/assistant` share the Framework session
and PostgreSQL task endpoints when `DATABASE_URL` is configured. `/chat`
redirects older bookmarks to the dock. The assistant executes chat through
the same product service that backs `POST /api/chat`. The service checks the
Atlas model grant and Runos skill authorization and records usage.

`/api/assistant/[operation]` derives the customer scope from the verified session,
workspace membership and configuration generation. Writes require the app's
origin and the verified chat scope header. Submit, confirm and cancel record
durable receipts. After responding, Next.js schedules a bounded queue pass
within the same verified customer scope. The pass rechecks the session,
workspace seat and applicable grants before execution. The browser polls
read-only snapshots while a task is pending; a reload or history read never
dispatches work. An unclaimed task can be explicitly woken after reconnecting
or after a process restart. An independent worker would require a durable
execution grant that can be revalidated outside the initiating request.
Claimed or unknown actions remain fenced against replay. Cancellation is
available before external dispatch.

The upload accepts up to two UTF-8 `.txt` or `.md` files per message, 4 KiB
each, with an inventory cap of 40 immutable uploads per scope. The product
stores private text in `vxtpl_ai.attachment`. Framework receives only opaque file
metadata. Each execution verifies the exact metadata and ownership before
reading the text. Attachments are available for plain conversation; format
conversion, binary uploads and retention automation need their own acceptance.
Removing an attachment from a draft leaves its immutable storage object
available to existing tasks. Production requires the numbered storage DDL
applied through db-init and the configured product origin, deployment ID and
generation.
