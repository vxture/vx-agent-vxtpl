#!/usr/bin/env node
// Verify the main ruleset used to bootstrap products.
// Check required contexts and structural protections with an empty bypass list.

import { readFileSync } from "node:fs";

const STRICT = process.argv.includes("--strict");
const FILE = "docs/50-deployment/rebuild/main-ruleset.json";

/** The authoritative set. Renaming a CI job to something not in this list breaks protection. */
const REQUIRED_CONTEXTS = ["quality-gate", "build", "test-coverage", "audit", "gitleaks"];

const problems = [];

let ruleset;
try {
  ruleset = JSON.parse(readFileSync(FILE, "utf8"));
} catch (err) {
  console.error(`[ruleset] cannot read ${FILE}: ${err.message}`);
  console.error(`\nThis file is applied verbatim at bootstrap. If it is gone or malformed,\nthe next repo created from vxtpl has no branch protection at all.`);
  process.exit(STRICT ? 1 : 0);
}

// 1. No bypass.
const bypass = ruleset.bypass_actors ?? [];
if (bypass.length > 0) {
  problems.push(
    `bypass_actors is not empty - ${bypass.length} actor(s) can ignore every rule below:\n` +
      bypass
        .map((a) => `      actor_id=${a.actor_id} type=${a.actor_type} mode=${a.bypass_mode}`)
        .join("\n") +
      `\n    An exemption for the role most able to use it makes this a note, not a control.`,
  );
}

// 2. Every required check still required.
const checksRule = (ruleset.rules ?? []).find((r) => r.type === "required_status_checks");
if (!checksRule) {
  problems.push(`no required_status_checks rule - nothing gates a merge`);
} else {
  const declared = (checksRule.parameters?.required_status_checks ?? []).map((c) => c.context);
  const dropped = REQUIRED_CONTEXTS.filter((c) => !declared.includes(c));
  if (dropped.length > 0) {
    problems.push(
      `required contexts missing: ${dropped.join(", ")}\n` +
        `    declared: ${declared.join(", ") || "(none)"}\n` +
        `    A check that stops being required stops being a gate.`,
    );
  }
  if (checksRule.parameters?.strict_required_status_checks_policy !== true) {
    problems.push(
      `strict_required_status_checks_policy is not true - a branch can merge with checks\n` +
        `    that passed against an older base, which is how a green PR lands a red main.`,
    );
  }
}

// 3. The structural rules CLAUDE.md calls non-negotiable.
for (const [type, why] of [
  ["pull_request", "direct pushes to main would be allowed"],
  ["deletion", "main could be deleted"],
  ["non_fast_forward", "main could be force-pushed"],
  ["required_linear_history", "merge commits could land, breaking the squash-only history"],
]) {
  if (!(ruleset.rules ?? []).some((r) => r.type === type)) {
    problems.push(`missing rule "${type}" - ${why}`);
  }
}

if (problems.length === 0) {
  console.log(
    `[ruleset] OK - no bypass actors, ${REQUIRED_CONTEXTS.length} required contexts, structural rules present.`,
  );
  process.exit(0);
}

console.error(`[ruleset] ${problems.length} problem(s) in ${FILE}:\n`);
for (const p of problems) console.error(`  - ${p}\n`);
console.error(
  `This file is applied verbatim to every repo bootstrapped from vxtpl, so a weakened\n` +
    `protection here is inherited rather than contained. See vxtpl#37.`,
);
process.exit(STRICT ? 1 : 0);
