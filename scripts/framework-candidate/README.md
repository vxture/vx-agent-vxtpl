# Historical AF06 candidate adapters

Vxtpl's current adapters live under `portals/app/app/product-host`.
Use `scripts/framework-migration/verify-vt02.mjs` or `verify-vt05-postgres.mjs`
through the Framework RC validation workflow when checking a candidate package.

The three candidate copies from this directory are retained in Git history.
For S6 or FW70 historical replay, use the product snapshot attached to the
original evidence with its recorded file digests. Some reports include
uncommitted worktree changes alongside the baseline commit.
