# Atlas and Runos integration

| Provider | Product entry | Input and receipt |
| --- | --- | --- |
| Atlas | `app/chat/atlas-client.ts` | Resolve authorized routes, then send inference to the selected route or model. Retain requested target, serving model, request ID and task ID. |
| Runos | `app/runos/client.ts` | Discover authorized capabilities and invoke the selected operation. Retain capability, call ID, task ID and outcome acknowledgement. |

The product uses the registered confidential client to exchange a session for an
audience-specific ticket. Workspace and user attribution come from that session.
Use one task ID across providers for a turn. Check entitlement and provider
grants before inference or an operation. Use the provider's `retryable` field
for error handling, and avoid automatic replay of billable operations.

Provider configuration and acceptance are covered by the
[platform registration checklist](10-platform-registration-checklist.md).
