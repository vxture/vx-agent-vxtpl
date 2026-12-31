# Vxtpl product definition

Vxtpl is a deployed Vxture workspace and a reference for products using Vxture
Accounts, workspace entitlement, provisioning, Atlas and Runos. Emberstorm
exercises the same boundaries as an optional challenge module.

| Surface | Product behavior |
| --- | --- |
| `/`, `/gate`, `/home` | Product entry, access resolution and workspace overview |
| `/home/work`, `/home/work/:id` | Personal work history and details in the active workspace |
| `/home/release-checklist` | Release checklist example with a selected check and its details |
| `/consultation` | Consultation example with projects, conversations, cited knowledge and follow-up tasks |
| `/assistant` | Full assistant workspace with the same tasks, history and drafts as the side panel |
| `/settings` | Customer workspace, role and product configuration |
| `/play` | Emberstorm quota, challenge, records and leaderboard |
| `/operations/integration` | Workforce integration status and separately authorized verification |
| `/system/frameworks` | Layout samples in development |

The server derives the active workspace and subject from the authenticated
session. Product access and capabilities come from workspace coverage, grants
and product policy. A conversation can send messages and produce content
directly. Confirmation applies to requested business operations according to
their risk and the user's authorization mode.

Provisioning validates signed events and processes them in sequence. Usage
reports preserve idempotency keys across retries. Atlas meters inference, while
the product reports product-specific metrics. See
[architecture](../30-design/10-template-foundation.md) for the implementation
and the [Emberstorm specification](20-challenge-game.md) for domain behavior.
