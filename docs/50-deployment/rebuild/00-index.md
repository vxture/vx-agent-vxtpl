# Repository ruleset

Apply [main-ruleset.json](main-ruleset.json) after the first main CI succeeds.
It requires squash PRs and the five checks, requires linear history, and blocks
branch deletion and non-fast-forward updates. Keep the bypass list empty.
Compare the live ruleset with this file after bootstrap.
