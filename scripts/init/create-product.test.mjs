import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { test } from "node:test";

const root = resolve(import.meta.dirname, "../..");
const currentName = JSON.parse(readFileSync(join(root, "portals/app/package.json"), "utf8")).name;
const exampleAvailable = existsSync(join(root, "portals/app/app/play/page.tsx"));

function generate(source, output, code, example = false) {
  execFileSync(process.execPath, ["scripts/init/create-product.mjs", code, "--output", output,
    ...(example ? ["--with-emberstorm"] : [])], { cwd: source });
}

function verify(output, code, example) {
  const run = script => execFileSync(process.execPath, [script, "--strict"], { cwd: output, encoding: "utf8" });
  assert.match(run("scripts/framework-migration/check-runtime.mjs"), /Node 24 runtime contract passed/);
  assert.match(run("scripts/guardrails/check-data-architecture.mjs"), /tables in lockstep/);
  const read = path => readFileSync(join(output, path), "utf8");
  assert.match(read("docs/30-design/10-template-foundation.md"), /^# Vxture product template architecture/m);
  assert.match(read("docs/50-deployment/30-l1-integration-plan.md"), /^# Atlas and Runos integration/m);
  const config = JSON.parse(read("portals/app/product.config.json"));
  const manifest = JSON.parse(read("portals/app/package.json"));
  assert.equal(manifest.name, `@${code}/app`);
  assert.equal(config.example !== null, example);
  const origin = `https://${code.replace(/[-_]+/g, "-").replace(/-$/, "")}.vxture.com`;
  const environment = read(".env.example").split(/\r?\n/);
  assert.ok(environment.includes(`NEXT_PUBLIC_APP_URL=${origin}`));
  assert.ok(environment.includes(`OIDC_REDIRECT_URI=${origin}/auth/callback`));
  assert.ok(environment.includes(`WORKFORCE_OIDC_REDIRECT_URI=${origin}/operations/auth/callback`));
  for (const path of ["play/page.tsx", "game/presentation.ts", "styles/emberstorm.css"]) {
    assert.equal(existsSync(join(output, "portals/app/app", path)), example, path);
  }
  const presentation = read("portals/app/app/framework/example-presentation.ts");
  if (example) assert.match(presentation, /export \{ examplePresentation \} from "..\/game\/presentation"/);
  else assert.match(presentation, /examplePresentation: ExamplePresentation = \{\}/);
  assert.match(read("portals/app/prisma/schema.prisma"), new RegExp(`"${code.replaceAll("-", "_")}_ai"`));
}

for (const { preferredCode, example } of [
  { preferredCode: "slate_ops", example: false },
  ...(exampleAvailable ? [{ preferredCode: "slate-works", example: true }] : []),
]) {
  test(`generated product preserves the Node runtime and database contract (example=${example})`, t => {
    const code = currentName === `@${preferredCode}/app` ? preferredCode + "-copy" : preferredCode;
    const temporary = mkdtempSync(join(tmpdir(), "product-template-"));
    t.after(() => rmSync(temporary, { recursive: true, force: true }));
    const output = join(temporary, code);
    generate(root, output, code, example);
    verify(output, code, example);
    if (!example && exampleAvailable) {
      const git = (...args) => execFileSync("git", args, { cwd: output });
      git("-c", "core.safecrlf=false", "add", "--all");
      git("-c", "user.name=Template Fixture", "-c", "user.email=fixture@example.invalid", "-c", "core.hooksPath=.git/hooks",
        "commit", "--no-gpg-sign", "-m", "Bootstrap template fixture");
      const childCode = "quartz-work";
      const child = join(temporary, childCode);
      generate(output, child, childCode);
      verify(child, childCode, false);
    }
  });
}
