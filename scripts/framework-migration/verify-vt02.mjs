/** Validate actual product adapters against an explicit installed, unpublished candidate. */
import assert from "node:assert/strict";
import { cp, mkdir, readFile, realpath, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { createRequire } from "node:module";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { vt02Cases } from "./vt02-cases.mjs";
import { registeredSessionCase } from "./vt02-session-case.mjs";

const root = resolve(import.meta.dirname, "../.."), consumer = process.env.FW_INSTALLED_CONSUMER;
assert.ok(consumer, "FW_INSTALLED_CONSUMER must name an isolated installed candidate, not source aliases");
const directory = resolve(consumer, "vt02-product"), output = resolve(root, process.env.VT02_OUTPUT ?? "output/vt02");
await mkdir(directory, { recursive: true }); await mkdir(output, { recursive: true });
const installed = [];
for (const [name, entries] of [
  ["@vxturestudio/app-framework", ["package.json", "dist/contracts/index.js", "dist/contracts/planes.js"]],
  ["@vxturestudio/app-framework-server", ["package.json", "dist/index.js", "dist/registered-app.js", "dist/customer-app.js", "dist/oidc.js", "dist/rp-store.js", "dist/workforce-authority.js", "dist/operations/permissions.js"]],
]) {
  const base = await realpath(resolve(consumer, "node_modules", name));
  assert.ok(base.toLowerCase().startsWith((await realpath(consumer)).toLowerCase() + (process.platform === "win32" ? "\\" : "/")), "Installed package must remain inside the isolated consumer");
  const manifest = JSON.parse(await readFile(resolve(base, "package.json"), "utf8"));
  assert.equal(manifest.name, name);
  installed.push({ name, version: manifest.version, private: manifest.private, files: await Promise.all(entries.map(async file => ({ file, sha256: createHash("sha256").update(await readFile(resolve(base, file))).digest("hex") }))) });
}
const files = ["portals/app/app/product-host/registered-planes.ts", "portals/app/app/product-host/operations-policy.ts",
  "portals/app/app/product-host/registered-bootstrap.ts", "portals/app/app/product-host/bootstrap.ts", "portals/app/app/product-host/customer-identity.ts", "portals/app/app/auth/lib/claims.ts",
  "portals/app/app/product-host/registration.ts", "portals/app/app/product-host/registration.fixture.ts",
  "portals/app/app/product-host/plane-host.ts", "portals/app/app/product-host/operations-directory.ts", "portals/app/app/auth/lib/client-auth.ts"];
const inputs = [];
for (const file of files) {
  await mkdir(resolve(directory, file, ".."), { recursive: true }); await cp(resolve(root, file), resolve(directory, file));
  inputs.push({ file, sha256: createHash("sha256").update(await readFile(resolve(root, file))).digest("hex") });
}
await writeFile(resolve(directory, "tsconfig.json"), JSON.stringify({ compilerOptions: { target: "ES2022", module: "ESNext", moduleResolution: "Bundler", strict: true, noEmit: true, skipLibCheck: false, types: ["node"] }, include: files }, null, 2));
const type = spawnSync(process.execPath, [resolve(consumer, "node_modules/typescript/bin/tsc"), "--noEmit", "-p", resolve(directory, "tsconfig.json")], { cwd: consumer, encoding: "utf8", windowsHide: true, timeout: 90000 });
await writeFile(resolve(output, "candidate-types.log"), type.stdout + type.stderr);
assert.equal(type.status, 0, type.stdout + type.stderr);
const require = createRequire(resolve(consumer, "package.json")), { build } = require("esbuild");
await build({ entryPoints: files.map(file => resolve(directory, file)), outbase: directory, outdir: resolve(directory, "compiled"), bundle: false, format: "esm", platform: "node", target: "node24" });
// Bundle product-only imports because Next's extensionless imports are valid in its Bundler mode.
for (const file of ["portals/app/app/product-host/registered-planes.ts", "portals/app/app/product-host/operations-policy.ts", "portals/app/app/product-host/registered-bootstrap.ts", "portals/app/app/product-host/customer-identity.ts", "portals/app/app/product-host/registration.ts"]) {
  await build({ entryPoints: [resolve(directory, file)], outfile: resolve(directory, "compiled", file.replace(/\.ts$/, ".js")), bundle: true, packages: "external", format: "esm", platform: "node", target: "node24" });
}
const load = file => import(pathToFileURL(resolve(directory, "compiled", file)));
const modules = { ...await load("portals/app/app/product-host/registered-planes.js"), ...await load("portals/app/app/product-host/operations-policy.js"),
  ...await load("portals/app/app/product-host/registered-bootstrap.js"), ...await load("portals/app/app/product-host/customer-identity.js"),
  ...await load("portals/app/app/product-host/registration.js"), ...await load("portals/app/app/product-host/registration.fixture.js") };
// plane-host has a type-only extensionless import, removed by esbuild.
Object.assign(modules, await load("portals/app/app/product-host/plane-host.js"));
const checks = [];
// Next builds instrumentation and route handlers separately. The actual host must survive that split.
for (const suffix of ["a", "b"]) await build({ entryPoints: [resolve(root, "portals/app/app/product-host/runtime.ts")], outfile: resolve(directory, "runtime-" + suffix + ".js"), bundle: true, packages: "external", format: "esm", platform: "node", target: "node24", alias: { "@vxtpl/shared/brand": resolve(root, "portals/packages/shared/src/brand.ts") } });
const runtimeA = await import(pathToFileURL(resolve(directory, "runtime-a.js"))), runtimeB = await import(pathToFileURL(resolve(directory, "runtime-b.js")));
assert.equal(runtimeA.productPlanes, runtimeB.productPlanes); assert.equal(runtimeA.productRegistrations, runtimeB.productRegistrations); assert.equal(runtimeA.customerIdentity, runtimeB.customerIdentity);
checks.push({ name: "actual product server host is shared across independently compiled route/startup bundles", passed: true });
for (const [name, run] of vt02Cases) { await run(modules); checks.push({ name, passed: true }); }
await registeredSessionCase(modules, await import(pathToFileURL(require.resolve("jose"))));
checks.push({ name: "signed OIDC login/callback/session, local permission revocation, central revocation and tenant rejection", passed: true });
await registeredSessionCase(modules, await import(pathToFileURL(require.resolve("jose"))), "customer");
checks.push({ name: "signed customer OIDC login, business context projection, backchannel revocation and workforce ticket rejection", passed: true });
const result = { passed: true, scope: "installed unpublished candidate only", inputs, consumer, installed, typecheck: { exit: type.status, strict: true, skipLibCheck: false, sourceAliases: false }, productBundleInputs: await Promise.all(["portals/app/app/product-host/runtime.ts", "portals/packages/shared/src/brand.ts"].map(async file => ({ file, sha256: createHash("sha256").update(await readFile(resolve(root, file))).digest("hex") }))), bundleResolution: { frameworkSourceAliases: false, productBrandMappedToOwnSource: true }, checks, liveSso: false, productionMounted: false };
await writeFile(resolve(output, "candidate.json"), JSON.stringify(result, null, 2) + "\n");
process.stdout.write(JSON.stringify({ passed: true, checks: checks.length, productionMounted: false }) + "\n");
