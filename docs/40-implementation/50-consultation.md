# Consultation and KARDA integration

| Area | Behavior |
| --- | --- |
| Left | A collapsible project list with create and search actions. Recent conversations span projects and are ordered by last opened. |
| Center | Ask a question, see retrieval progress, and read the cited answer. The transcript and composer share the same reading width. |
| Right | Source cards show origin, excerpt, citation and version. The tasks view shows the selected turn's checklist and completion count. |

The product Launcher opens the consultation section. Project and conversation state belongs to the mounted page.
Live sessions start with an empty personal consultation project. The preview labels its sample data and
does not call the providers. The Framework full-width shell places the product
header and Launcher above the [three-pane workspace](10-app-workspace.md#three-pane-workspace).
Consultation supplies project and recent conversation controls, the conversation,
and per-turn evidence and task content. A citation opens the right panel and
focuses the cited source. On narrow screens, selecting a conversation closes
the left drawer. The global assistant also opens in a Drawer on this route.
The conversation and composer use the Design System `panel-lg` width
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
  E -->|Evidence available| D[Read the granted Atlas routes]
  D --> M[Atlas builds a cited answer]
  D -->|Model unavailable| S[Return evidence and the generation status]
  M -->|Generation or validation fails| S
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
statuses visible. Search runs before model selection. A turn without usable
evidence skips the Atlas directory and generation calls. If model selection or
generation fails with usable sources, the page preserves the evidence and
shows the generation status.

Stop aborts the active request and keeps the draft. The request propagates its
cancel signal to the provider adapters. The combined search deadline is 35
seconds, and the provider stage has a 105-second budget. The response exposes
only fixed phase names and durations in Server-Timing for session, access,
knowledge, web, model-directory, model-answer and scope.

The workspace keeps drafts and selected turns above the three-pane layout.
consultation/transcript.tsx renders completed turns and the pending question.
Typing leaves the transcript props stable. Citation actions open the selected
turn in the right pane.
