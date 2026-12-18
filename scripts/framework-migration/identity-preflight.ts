/** Read-only deployment inventory. Reports presence/status only; never reads .env or calls platform. */
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { createProductRegistrationSource } from "../../portals/app/app/product-host/registration";
import { BRAND } from "../../portals/packages/shared/src/brand";

async function main() {
const root = resolve(process.cwd(), "../.."), app = resolve(root, "portals/app"), manifest = JSON.parse(await readFile(resolve(app, "package.json"), "utf8"));
if (manifest.name !== "@vxtpl/app") throw Error("Run through pnpm audit:identity");
const packages = [];
for (const name of ["@vxturestudio/app-framework", "@vxturestudio/app-framework-server"]) {
  const declared = manifest.dependencies?.[name];
  let installed = false, installedExact = false;
  // Manifest presence only: no module evaluation, source alias or local-path fallback.
  try {
    const pkg = JSON.parse(await readFile(resolve(app, "node_modules", name, "package.json"), "utf8"));
    installed = pkg.name === name; installedExact = installed && pkg.version === declared && pkg.private !== true;
  } catch { /* Missing installed package. */ }
  packages.push({ name, declared: typeof declared === "string", exactVersion: typeof declared === "string" && /^(?:[1-9][0-9]*|0)\.(?:[1-9][0-9]*|0)\.(?:[1-9][0-9]*|0)(?:-[a-zA-Z0-9.-]+)?$/.test(declared) && declared !== "0.0.0", installed, installedExact });
}
const source = createProductRegistrationSource(BRAND.productCode, () => process.env);
const registrations = (["customer", "workforce"] as const).map(plane => ({ plane, status: source.read(plane).status }));
const checks = [
  { id: "published-exact-packages", passed: packages.every(item => item.declared && item.exactVersion && item.installedExact) },
  { id: "customer-registration", passed: registrations[0].status === "ready" },
  { id: "workforce-registration", passed: registrations[1].status === "ready" },
  { id: "registered-customer-mode", passed: process.env.VXTPL_IDENTITY_RUNTIME === "registered" },
  { id: "redis-configuration", passed: !!process.env.REDIS_URL },
  // This checkout intentionally has no production FW import until approved packages are published.
  { id: "trusted-production-bootstrap", passed: false },
];
const result = { schemaVersion: 1, product: BRAND.productCode, scope: "read-only-current-process-configuration-and-dependencies", packages, registrations, checks, ready: checks.every(item => item.passed), livePlatformVerified: false, secretsIncluded: false };
const outputAt = process.argv.indexOf("--output");
if (outputAt !== -1) {
  if (!process.argv[outputAt + 1]) throw Error("--output requires a path");
  const file = resolve(root, process.argv[outputAt + 1]); await mkdir(resolve(file, ".."), { recursive: true }); await writeFile(file, JSON.stringify(result, null, 2) + "\n");
}
process.stdout.write(JSON.stringify(result, null, 2) + "\n");
if (process.argv.includes("--strict") && !result.ready) process.exitCode = 1;
}
main().catch(() => { process.stderr.write("Identity preflight could not inspect the product checkout\n"); process.exitCode = 2; });
