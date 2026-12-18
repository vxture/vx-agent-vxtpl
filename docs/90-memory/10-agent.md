# Agent entry point

2026-12-17 VT02: PR119 merged as 0374394d8ace256b5ee55bf3033299b96879f7b1.
The read-only audit:identity command uses the existing package and registration
validators. Strict preflight reports pending production bootstrap and returns
1 while prerequisites are missing. VT02 remains 3/5. See workplan 68.

2026-12-17 RP03: locally packed both App 1.0.0-rc.0 candidates at FW PR22 head
33f628d and installed them with the three published DS RC packages. Registry
integrity matched the FW lockfile. vxtpl d3d1ec7 passed 12 adapter checks,
and installed FW shell SSR and the server entry passed. Release protection
still returns 403 and the environment has no reviewer. See 68 for evidence.

RP04 update: vxtpl PR118 merged as d3d1ec71491dd54bcdc7eeeabdde60b1740091ed.
The exact package audit is ready in the product, including a stable-only
main CI check once the app declares Framework dependencies. RC developers
can run the explicit strict audit. The repo still has no official FW package
dependencies. PR CI 49837714121 and the 24 local checks passed. See 68.

2026-12-16 RP03/RP04: FW PR22 head 33f628dbe51cfccb2a3a0ba1f6fa103b7c5056dc
passed all applicable PR CI in 49828151029 and all five local RC evidence groups
with vxtpl PR115's merged source. PR117 aligned Node 24 across the product
manifest, CI and image, and merged as ac76589428b5c8328849de8d0f1c5ea1aa60ffb9
after protected checks. Local isolated Node 24.24.0 container passed health
and public entry. FW private protection still returns 403 and its environment
has no reviewer rule. RP03/RP04 remain open. See 68 for exact evidence.

2026-12-16 RP03: FW draft PR22 targets bootstrap main and consumes the published
DS 18.0.0-rc.0. Local source408, React62, release72, two App tarballs and vxtpl12
passed. PR115 merged via protected main as 3ebaa8e46697281ecd87e06495b00759ac323e2c.
Main CI49811260755, Gitleaks49811260701 and CodeQL49811260920 passed. The merged
commit passed the same 12 installed-candidate checks and is the vxtpl_sha for
the official FW RC acceptance. The original worktree has its prior branch and
outstanding edits. Preserve it. VXTURESTUDIO is on Free, FW private main
protection returns403 and package-release has no human reviewer rule. See68
for FW PR22 and remaining release work.

2026-12-16 RP02 complete: maintainer stonesmoker approved package-release;
run49794236277 published DS tokens6.1.0-rc.0, ui15.0.0-rc.0 and system18.0.0-rc.0.
Registry RC tags and SHA-512 matched the approved tarballs; three packages were
downloaded into a fresh pnpm consumer and verified against its lockfile. Public
exports and actual vxtpl adapters (12 checks with local FW App candidates) passed.
RP03/RP04 remain2. FW protection still403 and package-release has no reviewer
rule. VT02 remains3/5 with5 product batches open; S6 remains4 overlapping tasks.
See67-rp-source-pr-and-ci.md/json for release evidence.

2026-12-16 RP02 release dry-run: owner generated the approved repository-scoped
credential. DS_RELEASE_AUDIT_TOKEN saved and verified in repository Actions
Secrets. Main CI49792595513 passed for8356924274e58705d10f5e12e7d45433093d8422.
RC/all dry-run49793580883 succeeded. Artifact16996952049 was downloaded and the
three tarballs verified against the source manifests and SHA-256. Publication
run49794236277 is waiting at package-release for stonesmoker. After human
approval, verify all three RC registry versions and integrity before closing RP02.

2026-12-16 RP02 checks permission: PR168 (7e8b7f0) explicitly assigns checks:read
to the short-lived workflow token for the check-runs API. The approved audit
credential keeps its existing permissions. Release tests13, format and staged
secret scan passed. PR CI49791490519 and Sonar passed. PR168 merged normally as
8356924274e58705d10f5e12e7d45433093d8422. Current main CI and formal dry-run status
are linked from the RP02 machine record.

2026-12-16 RP02 follow-up: PR167 exact-head CI49786044710 passed and normal
squash merge produced9d454f45ba7bc5554970e107eca3c175aabf980f. Current main
CI49789215985 completed successfully (quality-gate and preview-build). Original
PR165 main CI49784307141 passed;
formal dry-run49785405147 failed403 reading branch protection with GITHUB_TOKEN.
Owner authorized repository-scoped read-only DS_RELEASE_AUDIT_TOKEN and completed
sudo verification. Browser form prepared: vxture/vxture-design only; Actions,
Administration, Contents, Pull requests read-only, implicit Metadata read; expires
2027-01-15. Token not generated or saved; human must complete credential creation.
Resume saving only to that Actions Secret, then same-main dry-run and immutable
publication workflow. Agent never approves package-release. RP02-RP04 remain3;
VT02 remains3/5 with5 product batches open; S6 remains4 overlapping obligations.

2026-12-16 RP02 source advancement: DS PR165 merged normally as
dd0df489048a1ff73f5b7837ce05168dac5694b7 after exact-head quality-gate,
preview-build and Sonar success (run49782716873). Main CI49784307141 must pass
before dispatching the release dry-run. See67-rp-source-pr-and-ci.md/json for the
latest status. Candidate source lives in the attached ds-rc-release-20261216
worktree; the original DS worktree is retained and its local branch predates the
updated remote branch. Never force-push it. FW user scope injection removed;
five-package local adapter rehearsal12 passed before subsequent display-only
corrections. Actual package release, registry adoption and FW private protection
remain open; agent never approves a release.

2026-12-16 RP continuation: owner explicitly confirmed single maintainer
stonesmoker/163819449. Platform product_260 section12.1 supersedes independent
review for DS/FW: PR/current CI required, review count0, no admin bypass; release
environment still needs owner approval, prevent_self_review=false. Agent never
approves. DS remote main/environment configured and verified; FW writes403/422,
unchanged empty environment. DS source RC6.1/15/18 assigned but unpublished.
App1.0.0-rc.0 plan is isolated/proposed only; actual FW private0 remains. Product
cohort importer/integrity tests18 pass. See66-rp-single-maintainer-candidate.md.

RP01-RP04 (2026-12-16): owner approved RC/stable package rollout. Platform
product_260 section12 updated first; DS/FW release protection, immutable artifact
and channel/selection/evidence checks implemented; vxtpl cohort audit/tests added.
Actual release remains blocked: FW protected-main403, approval environment empty;
DS main unprotected/no approval environment, unpublished dirty sources require PR.
Registry DS latest17.1 exists; current changes need new major RC, not overwrite.
No package install/publication or production change. See65-rp-package-release.md.

VT02 continuation (2026-12-16): customer route/session/business reader cutover,
product-process host across Next bundles, trusted startup lifecycle and safe
deployment preflight implemented. Product260/runtime4/installed candidate12 and
types pass; both signed synthetic identity planes/revocation covered. Formal
published dependencies, production instrumentation/ports and live registration
acceptance still open: VT02 remains3/5, five product batches open. See64-vxtpl
VT02 customer cutover workplan. No production switch or package publication.

VT02 (2026-12-16): actual independent registration/operations route host and
shared registered-App/permission candidate implemented. Product customer RP is
still active; no published FW dependencies or trusted server bootstrap exists.
Missing workforce registration/runtime returns503/no-store. Local roles are
product ports, never inferred from customer/platform owner. VT02 is3/5 with2
formal adoption/real-platform tasks open, not complete; five product batches
remain open including VT02. See docs/70-workplan/63-vxtpl-vt02-identity.md.

VT01 (2026-12-16) starts actual vxtpl staged implementation. Local source now
requires Node24 in package engines, .node-version, CI build/test and Docker base.
Frozen install, shared/app types,240 product tests,4 runtime contract tests and
the exact Dockerfile Linux build/isolated smoke passed. Windows standalone
symlink failed EPERM; retain that failure. No production change or FW dependency
adoption: DS^5 and0 active FW imports. VT02-VT06 remain5 implementation batches;
see docs/70-workplan/62-vxtpl-staged-implementation.md. Keep prior candidate edits.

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
