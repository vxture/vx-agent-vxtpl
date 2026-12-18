import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const source = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");

test("management entry points consume the shared DS navigation composition", () => {
  const adapter = source("./framework/management-navigation.tsx");
  assert.match(adapter, /<ShellSidebarFrame/);
  assert.match(adapter, /<ShellSidebarNav/);
  assert.doesNotMatch(adapter, /<(?:aside|nav|a)\b/);
  for (const path of ["./system/frameworks/management/layout.tsx", "./system/frameworks/operations/page.tsx"]) {
    const page = source(path);
    assert.match(page, /<ManagementNavigation/);
    assert.doesNotMatch(page, /<aside\b/);
  }
});

test("employee gate adapts the existing entry card without tenant subscription branches", () => {
  const gate = source("./access/administration-gate.tsx");
  assert.match(gate, /<EntryCard/);
  assert.doesNotMatch(gate, /<(?:Card|section|h1|button)\b/);
  assert.doesNotMatch(gate, /seat-required|subscription|renew-member/);
  assert.match(source("./system/frameworks/operations/page.tsx"), /<AdministrationGate/);
});

test("resource title links use the shared color-only recipe", () => {
  for (const path of ["./framework/agent-resources.tsx", "./framework/agent-message.tsx"]) {
    const text = source(path);
    assert.match(text, /className="title-link"/);
    assert.doesNotMatch(text, /className="underline"/);
  }
  const css = source("./globals.css");
  assert.match(css, /a:is\([^)]*title-link[^)]*\)[\s\S]*?text-decoration: none/);
});

test("configuration navigation does not add domain headings or local DS overrides", () => {
  for (const path of ["./system/frameworks/operations/page.tsx", "./system/frameworks/management/layout.tsx"]) {
    assert.doesNotMatch(source(path), /<ManagementNavigation\b[^>]*\bdomainName=/);
  }
  const css = source("./system/frameworks/operations/operations.css");
  for (const block of css.matchAll(/\.operations-sidebar[^{}]*\{([^}]*)\}/g)) {
    assert.doesNotMatch(block[1], /(?:font(?:-family|-size|-weight)?|line-height|padding|gap|background|border(?:-right|-left)?):/);
  }
});

test("global typography follows DS roles and native control fallbacks stay layered", () => {
  const css = source("./globals.css");
  const body = css.match(/\bbody\s*\{([^}]+)\}/)?.[1] ?? "";
  assert.match(body, /font-family:\s*var\(--body-font-family\)/);
  assert.match(body, /font-size:\s*var\(--body-font-size\)/);
  assert.match(body, /line-height:\s*var\(--body-line-height\)/);
  // Inspect top-level rules, excluding CSS layer contents. Unlayered native
  // font declarations always beat DS utilities, regardless of specificity.
  const unlayered = css.replace(/@layer\s+[\w.-]+\s*\{(?:[^{}]|\{[^{}]*\})*\}/g, "");
  for (const rule of unlayered.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (/(?:^|,)\s*(?:button|input|select)\s*(?:,|$)/.test(rule[1].trim())) {
      assert.doesNotMatch(rule[2], /font(?:-family|-size|-weight)?\s*:/);
    }
  }
});
