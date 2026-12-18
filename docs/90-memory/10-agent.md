# Agent entry point

Start here if you are an AI agent working in this repo.

## What this repo is

This is `vxtpl`: a Vxture product deployed at `https://vxtpl.vxture.com` (worker02)
AND the reference build new product repos are copied from (ADR-001). Both, on
purpose - see `docs/20-specs/10-product-definition.md`.

Three things follow that will save you a wrong assumption:

- **There are no placeholders.** Every name is the literal `vxtpl` value that runs
  in production. If you find a `__SOMETHING__` token outside `docs/80-liaison/`
  (frozen historical letters), it is a bug - and CI will say so:
  `scripts/guardrails/check-no-placeholders.mjs` runs in `static-checks`. Prose
  may still NAME a token, but only as inline code, which is how ADR-001 explains
  what it removed without tripping the check it argued for.
- **A new product is a copy, not an instantiation.**
  `scripts/init/rename-product.mjs <code>` rewrites the name cascade in contents
  and in path names. `instantiate.mjs` is gone; so is the build-time substitution
  step that used to run it.
- **The exemplar zone is meant to be replaced, the rigid zone is not.** The
  boundary is in `CLAUDE.md`. Filling an exemplar slot with something real is the
  point; changing a rigid mechanism because it is inconvenient is not.

## Where authority lives

Not in this repo. The governing standards are in the platform repo
(`D:\MyWebSite\vxture`): `140-repo-governance-standard.md` (WHAT),
`product_240_repo-template.md` (product-repo design), `20-self-rectify-runbook.md`
(HOW + machine checks), `070-docs-taxonomy.md` (docs numbering). When you hit a
gap not covered by an existing standard, fix the standard in the platform repo
first, then mirror it here - do not invent a standard inside a product repo.

## Working rules

- Trunk-based: feature branch -> PR -> squash-merge -> delete branch. Never push
  `main` directly.
- The five required CI checks are a stable contract: `quality-gate` / `build` /
  `test-coverage` / `audit` / `gitleaks`. Do not rename the jobs that produce them.
- Docs: numbered = formal, unnumbered = temporary. `lint:docs-numbering --strict`
  blocks unnumbered `.md`. Domain docs use `{kind}_{domain}_{NNN}_{slug}`.
- Keep source, config, and root meta files ASCII-only.
- `docs/80-liaison/` is append-only. Letters are dated records of what was sent;
  correct a superseded claim with a NEW letter, never by editing an old one.
- Product identity comes from `BRAND.productCode`, never from `OIDC_CLIENT_ID`
  (the beta client is `vxtpl-beta`; the product code stays `vxtpl`).
- See `CLAUDE.md` (repo root) for the full working agreement,
  `docs/40-implementation/10-app-workspace.md` for how the app fits together, and
  `docs/70-workplan/00-index.md` for the batch tracker.

## Mandatory product Header

Read `docs/30-design/47-product-header-contract.md` and `48-product-header.contract.json` before any shell change. G1 Launcher, G2 Logo+Name+Tier, G3 divider, G4 tenant, G5 menu, G6 search, G7 AI, G8 actions, G9 avatar. Gaps: 16px between groups, 8px within groups, 4px within actions. Header NEVER contains sign-in; authentication belongs to the gate. Business/framework pages display authenticated chrome. Do not restore the obsolete tools-only G1-G4 numbering.

## Product administration and header contexts

Read docs/30-design/50-product-operations-framework.md before changing tenant/admin chrome. Product administration keeps full G1-G9; only its employee gate is simplified. Inject administration Launcher/search/scope/navigation; never route an admin AI control to tenant chat. Local development fallback is display-only, enabled server-side for dev plus NODE_ENV=development; APIs keep real authority. DS16 migration uses system 16.0.0 (design-ui 13.0.0 / tokens 5.0.0); registry install and current acceptance evidence determine completion. Interactive xs/sm/md/lg/xl = 24/28/32/40/48px; toolbars md, forms lg, Hero xl. Density changes layout, text preference changes fonts, target size remains stable. Read docs/30-design/53-workspace-home-spacing.md before changing Hero actions; never restore local control height/font/padding overrides. Use native ShellUserMenu / ShellPreferencePanel including contentWidth; scope uses ShellPanel primitives. Keep only verified identity-size and stable-scope bridges still needed by this release; do not restore the removed DS 12 preference or badge overrides. Offline HTML sources live in D:/MyWebSite/Vxtpl-通用产品页面套件-v2.3.0-rc; rebuild generated files with scripts/build.mjs.

## Mandatory reuse rules (owner, 2026-11-29)

Title/brand/navigation/card-title links NEVER underline in any state; hover changes DS color only, preserve focus rings. Configuration management MUST use DS ShellSidebarFrame + ShellSidebarNav; do not hand-build a competing navigation panel. Gate pages MUST reuse EntryShell/EntryCard/ProductGate or copy their existing specification with provenance; simplify admin permission flow, never invent another gate layout/component. Read docs/30-design/50-product-operations-framework.md before implementation. These rules also apply to HTML and Figma previews.

## Never repeat the DS integration failure (owner, 2026-11-29)

Importing/rendering a DS component DOES NOT prove standard compliance. The agent caused the prior mismatch through extra domain headings, poor grouping/icons, custom sidebar surfaces/layout, fixed body typography and unlayered control overrides. Do not blame DS before isolating consumer parameters, versions, token/class generation, cascade and parent geometry. Use the confirmed Console composition; preserve DS typography, spacing and state behavior. Before claiming compliance measure actual browser output and check hover/focus, collapse, scrolling and narrow layouts. Type checks/import names/one width measurement are insufficient. Mandatory regression checks live in app/design-reuse.test.ts; read the full incident and prohibitions in docs/30-design/50-product-operations-framework.md. Do not create parallel management navigation or gates, including previews.

## Executable design acceptance

Before changing Header/panels/navigation/gates/styles, read docs/30-design/51-design-consumer-acceptance.md. `pnpm check:design` is the full structural, mutation and browser gate; `pnpm check:design:evidence` rejects results from older sources. Do not claim parity from imports, type checks or screenshots alone. CI design-checks is a required dependency of quality-gate. Contract changes need a recorded authority/reference reason and must keep negative controls.
