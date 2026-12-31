# Three-pane workspace proposal

## Design System

Extend the shell layout around `ShellViewport`, `ShellSidebarFrame`,
`ShellPanelDock` and `Drawer`. The workspace accepts left, main and right
content. The full-width Header sits above these siblings. Side panels touch
the viewport edges. Omitted or closed panels leave their space to the main
region. Both sides open independently. The content controls its own useful
scroll area.

| Region | Sizing |
| --- | --- |
| Navigation on the left | Use `--spacing-sidebar-expanded` (256 px at the default density). If the shell retains an icon rail, use the existing collapsed sidebar token. |
| Business panel on the left | Use the same sidebar token for a compact list. Reuse an existing DS panel width when the content needs more room. |
| Main | Fill the remaining width and publish the minimum width used to choose between docking and drawers. |
| Right panel | Use the DS panel width ladder and an independent open state. |
| Narrow viewport | Present either side in a DS Drawer. Use the drawer width ladder and cap the result to the viewport. |

The breakpoint must preserve the main region when a product uses wider docks.
Vxtpl's current samples have a 256 px left dock and a 448 px right dock, with
320 px available to the main region at 1024 px. Treat this as a test case for
that pair of widths. Each open panel owns its close button. The main toolbar
opens closed panels. Verify keyboard focus on open, close and Escape, and
allow a product action to open a side panel and focus the target inside it.
When the left slot contains a shell navigation, it needs a single collapse
control across the navigation and panel toolbars. Workspace headings should
use the width available after the toolbar controls. Replace the fixed 30%
heading cap for this variant so longer labels truncate only when they reach
those controls.

## Framework

Compose the shared layout in the product shell. Keep Header, Launcher, route
navigation, global assistant and session context in the shell. A product can
assign the right dock to the global assistant or to a page panel. On a page
with its own right dock, open the global assistant as an overlay so it does
not add a fourth column. Launcher's product-section switch stays in Header.

## Vxtpl acceptance examples

| Local route | Left | Main | Right |
| --- | --- | --- | --- |
| `/system/frameworks/three-pane` | Release section links | Active section and release details | Sample assistant responses for the active section |
| `/consultation` | Projects and recent conversations | Consultation transcript and composer | Cited material and tasks for the active turn |

The first sample is available in the development catalogue and uses fixture
responses. Selecting a section updates the main region and the assistant,
and dismisses the left drawer on narrow screens. In the second sample,
clicking an inline citation opens the right panel and focuses its source.

Verify both samples at a desktop width and at 390 px. Test 1023 and 1024 px
with both sides open on desktop. Include a wider dock configuration in DS
acceptance, and verify that the center retains usable width. Verify that
closing one side preserves the other and returns keyboard focus to the
corresponding open button. On mobile, verify opening and closing drawers,
switching sections or conversations, and retaining the draft on resize.

These examples share the Vxtpl reference implementation. When the platform
packages publish the layout and shell integration, consume their public API
in both routes and remove the transitional Vxtpl layout after parity checks.
