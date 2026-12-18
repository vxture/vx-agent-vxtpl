# 30-design - Architecture, ADRs, domain design, DB schema

Design documents for this repo: architecture, architecture decision records
(`decisions/`), domain design, and database schema docs.

vxtpl's domain is the platform integration surface itself, so its business-face
database is the three contract schemas (`vx_provision` / `local_authz` /
`local_usage`) and nothing more - those names are reserved org-wide and a product
copied from vxtpl must not reuse them for its own domain data.

Domain documents use the strict org underscore family
`{kind}_{domain}_{NNN}_{slug}` (kind in data/design/ops), enabled once a product's
domain code is registered in the taxonomy domain-code table
(`070-docs-taxonomy.md` section 5).

## Subdirectories

- `decisions/` - architecture decision records (`ADR-NNN`, append-only, stable IDs)

## Template reuse and design handoff

- [Reuse audit and Figma plan](30-reuse-audit-and-figma-plan.md) - current
  workspace findings, product comparisons, component mapping and design handoff.
- [Agent design framework](40-agent-framework.md) - shared interaction states,
  ownership, Figma mapping, reusable model and acceptance evidence.
- [Product launcher](43-product-launcher.md) - authenticated header entry,
  grouped navigation, responsive Figma patterns and browser validation.
- [Vxtpl brand mark](44-vxtpl-brand-mark.md) - original modular V identity,
  vector source, Figma mapping and small-size usage.
- [Agent framework acceptance](45-agent-framework-acceptance.md) - DF-00 to
  DF-06 implementation, local validation and outstanding release gates.
- [Delivery ledger](46-agent-framework-delivery.json) - source typography,
  Figma variables, styles and shell-state node inventory.

- [Mandatory product Header](47-product-header-contract.md) - G1-G9, exact spacing and no sign-in in chrome.
- [Header machine contract](48-product-header.contract.json) - ordered groups and invariant dimensions.

- [Platform verification flow](49-platform-check-flow.md) - read-only preflight, individual live probes and typography.

- [Product operations framework](50-product-operations-framework.md) - product-side administration, full header and simplified employee gate.

- [Executable DS acceptance](51-design-consumer-acceptance.md) - structural checks, mutation controls, browser evidence and CI gate.

- [Design audit 2026-11-29](52-design-audit-2026-11-29.md) - five confirmed gaps beyond the current automated gate.

- [Workspace home spacing](53-workspace-home-spacing.md) - taller Hero and relaxed information spacing.

- [DS16 control migration](54-ds16-control-migration.md) - published package provenance, independent preference axes and consumer acceptance.

- [CSS and component usage audit](55-css-component-usage-audit.md) - DS provenance, custom compositions, runtime style mismatch and size exceptions.

- [Local display samples](56-local-display-samples.md) - development-only records, pagination, details and display states.

- [DS17 foundation migration](57-ds17-foundation-migration.md) - canonical default sizes, per-family preferences, release provenance and consumer acceptance.

- [Typography token convergence](58-typography-token-convergence.md) - all UI typography tokens, Canvas scene boundary and executable regression gates.

- [Collection card spacing](59-collection-card-spacing.md) - shared 24/24/16 spacing and responsive information grouping.

- [Gate presentation convergence](60-gate-presentation-convergence.md) - shared gate card, status/action policy and development recovery previews.

- [DS consumption boundaries](61-ds-consumption-boundaries.md) - current native DS, business compositions, custom CSS and controlled adapter inventory.

- [Product framework extraction](62-product-framework-extraction.md) - DS/framework/product ownership, product-scoped authorization and source extraction map.
