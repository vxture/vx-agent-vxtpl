# AGENTS

Thin entry point for AI agents. Substantive guidance lives in `docs/`; this file
only points there.

- Working agreement: `CLAUDE.md` (repo root)
- Agent entry point: `docs/90-memory/10-agent.md`
- What this product is: `docs/20-specs/10-product-definition.md`
- How the app fits together: `docs/40-implementation/10-app-workspace.md`
- Docs map: `docs/00-meta/00-index.md`
- Batch tracker: `docs/70-workplan/00-index.md`

Authority for the standards is the platform repo (`D:\MyWebSite\vxture`), not this
repo. Fix a standard gap there first, then mirror it here.

- Mandatory DS regression rule: importing a DS component is not acceptance.
  Read the DS integration failure prohibitions in
  `docs/30-design/50-product-operations-framework.md` before changing navigation,
  gates or global styles. Run `app/design-reuse.test.ts` and verify actual browser
  typography, spacing, interaction and responsive layout before claiming parity.

- Mandatory executable design gate: read
  `docs/30-design/51-design-consumer-acceptance.md` before shell/UI changes.
  Run `pnpm check:design` and `pnpm check:design:evidence` before claiming
  acceptance. Missing browser, failing assertions or stale evidence are failures.
  Do not weaken the contract, remove negative controls or skip browser checks to
  make an implementation pass. CI quality-gate depends on design-checks.
