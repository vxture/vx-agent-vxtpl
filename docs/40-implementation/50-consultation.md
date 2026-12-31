# Consultation and KARDA integration

| Area | Behavior |
| --- | --- |
| Left | A collapsible project list with create and search actions. Recent conversations span projects and are ordered by last opened. |
| Center | Ask a question, see retrieval progress, and read the cited answer. The transcript and composer share the same reading width. |
| Right | Source cards show origin, excerpt, citation and version. The tasks view shows the selected turn's checklist and completion count. |

The product Launcher opens the consultation section. Project and conversation
state lasts until the page is reloaded. The preview labels its sample data and
does not call the providers. The Framework full-width shell places the product
header and Launcher above the workspace. The workspace uses the Design System
sidebar frame on the left edge and panel dock on the right edge. Both collapse
independently, and the conversation fills the remaining width. Narrow viewports
open the same side-panel content in Drawers. The global assistant also opens in
a Drawer on this route so the workspace has one docked right panel.
An open panel owns its close action. The center toolbar opens either collapsed
panel. The conversation and composer use the Design System `panel-lg` width
token. Composer skills open the knowledge and public search settings, and the
model display indicates automatic routing during live consultation. Attachment
and voice controls indicate unavailable capabilities for this example.
Enter sends a question and Shift+Enter inserts a line break. Completing an
input method composition leaves the question in the composer.

```mermaid
flowchart LR
  Q[Question and optional search terms] --> A[Verify the current workspace and product seat]
  A --> K[KARDA knowledge supply in the user's scope]
  A --> W[Runos public search when requested]
  K --> E[Build the usable evidence list]
  W --> E
  E -->|Evidence available| M[Atlas builds a cited answer]
  E -->|No usable evidence| G[Show gaps and source status]
  M --> C[Validate citation IDs against the evidence list]
  C --> U[Conversation, evidence and follow-up tasks]
```

## Provider connection

1. Confirm the versioned Knowledge Supply contract with the KARDA team after
   the refactor. The product adapter currently targets the `search` action at
   `POST /api/tools/knowledge_supply` and accepts reviewed-release items in
   `karda-knowledge-supply/v1`. Keep the host, payload mapping and result
   validation in the adapter.
2. Prepare a published test knowledge service for an approved Vxtpl workspace.
   Use its consumer default or configure `VXTPL_CONSULTATION_KARDA_BUNDLE_ID`.
   Set `KARDA_API_URL` to the registered server origin. The existing user
   session supplies an OBO token exchange with `aud=karda`. KARDA determines
   what the caller may read and what supporting material may be returned.
3. Verify the published result with a known question, including excerpt,
   release and location metadata that the source actually returns. Also check
   empty search, no grant, a withdrawn release, and changing workspace during
   a request. Keep the preview available while the live grant is pending.
4. Use the existing web-search capability for an explicit public query. Send
   only that query to the public search provider. Feed the supplied excerpts
   locally into the authorized Atlas route and validate all returned citation
   IDs. The panel identifies the web material as a search summary and links
   to the URLs supplied by the provider.

Live consultation requires KARDA and Atlas configuration. The knowledge
service and search provider remain independently authorized. A failed search
can yield an answer grounded in the other available source, with both source
statuses visible. No evidence means Atlas is not called to produce an answer.
