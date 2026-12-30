#!/usr/bin/env node
// Reject build-time substitution placeholders in source and config.
// Markdown may name a token in inline code. Platform correspondence is archival.

import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";

const STRICT = process.argv.includes("--strict");

/** Frozen history. Letters are appended, never edited - see CLAUDE.md. */
const FROZEN = "docs/80-liaison/";

/** Binary-ish and vendored paths a text scan has nothing useful to say about. */
const SKIP = /\.(png|jpg|jpeg|gif|ico|webp|woff2?|ttf|eot|pdf|lock)$|^pnpm-lock\.yaml$/i;

const TOKEN = /__[A-Z][A-Z0-9_]*__/g;

function tracked() {
  return execSync("git ls-files", { encoding: "utf8" })
    .split("\n")
    .map((f) => f.trim())
    .filter((f) => f && !SKIP.test(f) && !f.startsWith(FROZEN));
}

/** Every inline-code span on the line, so a quoted token can be recognised. */
function codeSpans(line) {
  return [...line.matchAll(/`[^`]*`/g)].map((m) => [m.index, m.index + m[0].length]);
}

function isQuoted(line, at, end) {
  return codeSpans(line).some(([from, to]) => at >= from && end <= to);
}

const findings = [];

for (const file of tracked()) {
  const isProse = file.endsWith(".md");
  let text;
  try {
    text = readFileSync(file, "utf8");
  } catch {
    continue; // unreadable or binary - nothing to assert
  }
  if (!text.includes("__")) continue;

  text.split(/\r?\n/).forEach((line, i) => {
    for (const m of line.matchAll(TOKEN)) {
      const quoted = isProse && isQuoted(line, m.index, m.index + m[0].length);
      if (quoted) continue;
      findings.push({
        file,
        line: i + 1,
        token: m[0],
        why: isProse
          ? "prose may name a substitution token, but only as inline code (`" + m[0] + "`)"
          : "this file runs or ships - a placeholder here means the artifact is not the repo",
      });
    }
  });
}

if (findings.length === 0) {
  console.log(`[no-placeholders] OK - ${tracked().length} files, no substitution tokens.`);
  process.exit(0);
}

console.error(`[no-placeholders] ${findings.length} placeholder token(s) found:\n`);
for (const f of findings) {
  console.error(`  ${f.file}:${f.line}  ${f.token}`);
  console.error(`      ${f.why}`);
}
console.error(
  `\nvxtpl has no placeholders (ADR-001). Use the literal value - the product code is \`vxtpl\` -` +
    `\nand let \`scripts/init/rename-product.mjs\` rewrite it for a copied repo.`,
);
process.exit(STRICT ? 1 : 0);
