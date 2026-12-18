import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { test } from "node:test";

const root = resolve(import.meta.dirname, "../..");
const currentName = JSON.parse(readFileSync(join(root, "portals/app/package.json"), "utf8")).name;
const exampleAvailable = existsSync(join(root, "portals/app/app/play/page.tsx"));

for (const { preferredCode, example } of [
  { preferredCode: "slate_ops", example: false },
  ...(exampleAvailable ? [{ preferredCode: "slate-works", example: true }] : []),
]) {
  test(`generated product preserves the Node runtime and database contract (example=${example})`, t => {
    const code = currentName === `@${preferredCode}/app` ? preferredCode + "-copy" : preferredCode;
    const temporary = mkdtempSync(join(tmpdir(), "product-template-"));
    t.after(() => rmSync(temporary, { recursive: true, force: true }));
    const output = join(temporary, code);
    execFileSync(process.execPath, ["scripts/init/create-product.mjs", code, "--output", output,
      ...(example ? ["--with-emberstorm"] : [])], { cwd: root });
    const run = script => execFileSync(process.execPath, [script, "--strict"], { cwd: output, encoding: "utf8" });
    assert.match(run("scripts/framework-migration/check-runtime.mjs"), /Node 24 runtime contract passed/);
    assert.match(run("scripts/guardrails/check-data-architecture.mjs"), /tables in lockstep/);
    const read = path => readFileSync(join(output, path), "utf8");
    const config = JSON.parse(read("portals/app/product.config.json"));
    const manifest = JSON.parse(read("portals/app/package.json"));
    assert.equal(manifest.name, `@${code}/app`);
    assert.equal(config.example !== null, example);
    assert.equal(existsSync(join(output, "portals/app/app/play/page.tsx")), example);
    assert.match(read("portals/app/prisma/schema.prisma"), new RegExp(`"${code.replaceAll("-", "_")}_ai"`));
  });
}
