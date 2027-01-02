# App workspace

| Workspace path | Responsibility |
| --- | --- |
| `portals/app` | Next.js App Router, product UI and same-origin APIs |
| `portals/packages/shared` | Product identity constants |
| `deploy` | Stack configuration, database DDL and deployment scripts |
| `scripts/init`, `scripts/doctor` | Product creation and configuration checks |
| `scripts/guardrails` | Repository, database and integration conformance |

The product pins Design System and the four Framework App and AI packages in
`portals/app/package.json` and `pnpm-lock.yaml`. Check the installed versions
with `pnpm audit:cohort --strict --stable`.

## Configuration

Set product branding in the shared brand module. Set the home mode
(`overview` or `direct`), direct destination and optional example in
`portals/app/product.config.json`. Register product routes, launcher entries
and settings through the customer catalog and settings catalog in
app/framework/. The customer catalog supplies Launcher and Header metadata
and explicitly marks pages eligible for a direct login return. Each page
still checks access server-side. Product components use Design System
and the Framework shell.

Use Launcher to switch product sections. Side navigation belongs to the
current domain, such as customer settings. The product wordmark uses 18 px
in the application, including the product home. Portal and gate headers use
24 px, as does the platform wordmark.
The tenant picker and its data loading are enabled on the product home only.
On customer subpages, pass `headerContext` to `ProductShellPage`. Framework
renders the selected Launcher entry at widths of 768 px and above and
restores it after search. Narrower screens omit the section and project
labels from the Header and keep the Launcher available.
Detail routes use their owning entry. A page may render
`ProductHeaderDetails` with ordered display labels such as its current project.
Consultation supplies its selected project. Pages without additional labels
show the section alone.

The release checklist demonstrates
a Framework detail page with a Design System table and a right-hand detail
panel. Selecting a check updates its criteria, evidence, and confirmation
action. The page uses sample data and keeps edits in browser memory.

The consultation example uses a project and conversation list, a transcript,
and a panel for evidence and follow-up tasks. Citations open the referenced
evidence for that turn. See [consultation and KARDA integration](50-consultation.md).

In Operations, open Product configuration / Basic settings to publish the
Emberstorm recommendation. The default is two. Set zero to hide the mark, or
one through three for the corresponding number of Design System flames. The
customer shell reads the published value when it renders. Framework handles
the configuration preview, publication, revision history and restore.

## Three-pane workspace

Register the route with `shell: "full"` in `product-shell-routes.ts` so Framework
renders its full-width Header above the workspace. Import `ThreePaneWorkspace`
and `useThreePaneWorkspace` from `app/framework/page-templates.tsx`. Supply the
three regions as `left`, `main` and `right`, with their content, titles and
accessible labels. The center toolbar accepts a title accessory and actions.
Each sidebar supplies its own title icon and control labels.

The desktop sidebars sit on the outer edges and collapse independently. The
center occupies the remaining width. Each desktop sidebar animates its width
using the DS motion tokens. A closed sidebar is inert and reduced motion
disables the transition. Sidebars open in DS Drawers below 1024 px.
The open sidebar contains the collapse control. The center toolbar contains
the corresponding expand control while the sidebar is collapsed. The left
surface uses DS `surface-3` in light mode and `background` in dark mode.

Keep drafts, selections and other state that must survive a sidebar remount in
the product. Use `panels.setPanelOpen("right", true)` to reveal contextual details
and `panels.dismissDrawer("left")` after a selection that returns to the main
content. A route with its own docked right sidebar can open the global
assistant as an overlay. The development catalogue at `/system/frameworks`
links to `/system/frameworks/three-pane`, which uses release navigation on the
left and a sample assistant on the right. Consultation uses projects and recent
conversations on the left and turn-specific sources and tasks on the right.
See the [platform proposal](../80-liaison/160-2612312009-three-pane-workspace-proposal.md) for the acceptance cases.

## Server integration

- `app/auth` handles customer OIDC, session bootstrap and sign-out.
- `app/product-host` configures the registered Framework runtime in Node.
  Customer and workforce identity use separate configurations. Registered
  startup requires the environment's Redis connection.
- `app/entitlement` maps workspace coverage, product capabilities and limits.
- `app/provisioning` verifies signed events and reconciles missed deliveries.
  `app/usage` writes product usage and acknowledges platform receipts.
- `app/chat` and `app/runos` implement assistant transport and provider calls.
- `app/game` and `app/play` implement the optional Emberstorm example.

Use `.env.example` for environment keys. Use
[`pnpm doctor` and the registration checklist](../50-deployment/10-platform-registration-checklist.md)
to check the target environment, then verify an authorized workspace.

## Customer entry and homepage

For an anonymous document navigation in configured legacy customer mode,
middleware redirects directly to the silent sign-in handler.
Accounts uses its existing session if available. After a successful callback,
the product opens a destination that independently checks workspace access.
Destinations with specialized entry rules still return through the gate.
When Accounts requires interaction, the callback returns to the gate with the
original destination and the completed-attempt flag. A short-lived cookie
prevents another silent attempt if the new product session cannot be read on
arrival. Explicit sign-in remains available at the gate.

Within the same React server render, the customer gate and recent-work reader
reuse the session, workspace entitlement, and seat lookup. Each new request
still resolves its own seat authorization. The work reader still enforces its
history window before querying product records. The product layout also uses
the verified session to render the initial organization, workspace and account
name. Shell presentation resolves in parallel with the Launcher recommendation.
The layout and the page share their gate result within the render.
The shell completes account verification from its background session
read. It takes the active tenant short name from the same verified switcher
options used to populate the switcher.

The legacy callback can open registered settings detail pages and other
self-gated destinations directly after successful interactive or silent sign-in.
Each destination checks product access before reading protected data.

The legacy login and callback responses expose elapsed durations through
`Server-Timing`. Read `state-write` on login and `state-read`, `code-exchange`,
`id-verify`, `access-verify` and `session-write` on callback responses that
reach those phases. `vxtpl-auth` covers processing in each timed route.
Capture these headers on the individual document redirects alongside browser
network timing. They contain elapsed durations and fixed phase names.

## Assistant initialization

The assistant panel and full workspace use `GET /api/chat?view=assistant` to
load the allowed skills and durable assistant scope together. The scope comes
from the same verified workspace and product access check. A browser without
a saved run can open a new conversation after that read. A saved run still
loads its authoritative snapshot. Operation routes revalidate the current
workspace and permissions independently.

## Recent activity

The activity page renders the current work provider results on the server.
Refreshing requests a new page payload and repeats the current workspace
access check.

## Workforce overview

The operations catalog lists enabled features in Launcher and the overview.
Existing links can still open disabled or planned sections to see their status.
The overview reads the published Launcher revision behind the configuration
read permission. It distinguishes the default configuration, permission
denial and dependency failure. The integration overview API retains its
scope check. The runtime and integration pages use the diagnostics view for
issuer metadata, member directory and other observations.

## Checks

```sh
pnpm type-check:all
pnpm test
pnpm lint:docs-numbering
pnpm lint:data-design
```
