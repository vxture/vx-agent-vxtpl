# Vxture product template architecture

The Next.js App Router serves the product UI and its same-origin API. Framework
provides the application shell, navigation and identity integration boundaries.
Design System provides the visual components and tokens. The product supplies
configuration, domain logic, storage and platform adapters.

## Product composition

| Concern | Implementation |
| --- | --- |
| Brand and product code | `portals/packages/shared/src/brand.ts` |
| Entry mode and example module | `portals/app/product.config.json` |
| Route catalogue and shell configuration | `app/framework/product-experience.ts`, `product-shell-routes.ts`, `product-shell.tsx` |
| Product layouts and examples | `app/framework/page-templates.tsx`, `app/system/frameworks/` |
| Customer and workforce integration | `app/product-host/`, `app/auth/`, `app/operations/` |
| Entitlement and usage | `app/entitlement/`, `app/provisioning/`, `app/usage/` |
| Assistant and provider adapters | `app/chat/`, `app/runos/`, `app/lib/s2s-token.ts` |

Paths beginning with `app/` are relative to `portals/app`.

## Layouts

| Layout | Usage |
| --- | --- |
| Home | Workspace overview, common actions and recent objects |
| Business | Workspace with a main content region, optional navigation and auxiliary panel |
| Canvas | Full-width surface with its own viewport controls |
| Gate | Public product entry and access states |
| Management | Settings and workforce operations with grouped navigation |

Use the product shell for header, account, navigation and workspace context.
Register destinations in the route catalogue, including links that open in a
new tab. Preview the documented layout patterns at `/system/frameworks` in
development. Customer settings and workforce operations use separate session
and permission checks.

## Assistant

The side panel and full assistant reuse the Framework conversation surface.
The product supplies suggested prompts, skills, attachments and server-side
operation policy. The input accepts a suggestion with Right Arrow and sends
with Enter. Up and Down browse prior prompts at the input's line boundaries;
leaving the prompt history restores the draft.

Display conversation content, progress and confirmation when a business
operation requires approval. Keep task identifiers in diagnostic records.

Plain conversation, document conversion and public web search do not require
operation confirmation. A Runos skill with a capability selected from the
catalog requires approval from the durable assistant before it can execute.
The direct chat API uses the same rule.

Uploaded text is a seven-day reference. Expired files are unreadable and the
next upload in the same scope reclaims their capacity. A task that reaches
execution after its attachment expires asks the user to upload it again.
Conversation history retains the attachment reference.

## Platform and data

The product server holds access tokens and resolves workspace and user authority.
Product APIs verify access for the requested resource. Use OBO tickets for
interactive upstream calls and workspace-bound service tickets for scheduled
usage. [Entry and sign-in](../40-implementation/30-product-front-door.md)
describes the browser and server responsibilities.

PostgreSQL stores business data and the provisioning, authorization and usage
records. Redis holds sessions and shared runtime state. The application uses a
least-privilege database role. Apply schema changes through
[database initialization](../50-deployment/00-index.md#database-initialization).

Emberstorm uses one transaction to admit a challenge and buffer its product
usage with the run ID as the idempotency key. The usage worker reads eligible
rows in creation order and defers unsuccessful deliveries for fifteen minutes.
The designated acceptance probe can replay its approved key independently of
the regular schedule.
