import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { createProductRegistrationSource } from "../../portals/app/app/product-host/registration";
import { BRAND } from "../../portals/packages/shared/src/brand";
import { inspectInstalledCohort } from "./installed-cohort.mjs";

type Environment = Readonly<Record<string, string | undefined>>;

function redisStatus(value: string | undefined) {
  if (!value) return "unconfigured";
  try {
    const url = new URL(value);
    if (["redis:", "rediss:"].includes(url.protocol) && url.hostname) return "configured";
  } catch { /* Report status only. */ }
  return "invalid";
}

export function inspectIdentityConfiguration(env: Environment) {
  const source = createProductRegistrationSource(BRAND.productCode, () => env);
  const customer = source.read("customer").status;
  const workforce = source.read("workforce").status;
  const mode = env.VXTPL_IDENTITY_RUNTIME;
  const customerMode = mode === "registered" ? mode : !mode || mode === "legacy" ? "legacy" : "invalid";
  return { registrations: { customer, workforce }, customerMode, redis: redisStatus(env.REDIS_URL) };
}

async function main() {
  const root = resolve(import.meta.dirname, "../..");
  const manifest = JSON.parse(await readFile(resolve(root, "portals/app/package.json"), "utf8"));
  const channel = process.argv.includes("--stable") || process.env.DEPLOY_STAGE === "production" ? "stable" : "rc";
  const cohort = await inspectInstalledCohort(root, manifest, channel);
  const configuration = inspectIdentityConfiguration(process.env);
  const checks = [
    { id: "registry-package-cohort", passed: cohort.ready },
    { id: "customer-registration", passed: configuration.registrations.customer === "ready" },
    { id: "workforce-registration", passed: configuration.registrations.workforce === "ready" },
    { id: "registered-customer-mode", passed: configuration.customerMode === "registered" },
    { id: "redis-configuration", passed: configuration.redis === "configured" },
    // The actual Framework bootstrap will be wired in a separate product adoption change.
    { id: "trusted-production-bootstrap", passed: false },
  ];
  console.log(JSON.stringify({
    schemaVersion: 1, product: BRAND.productCode, channel,
    scope: "local identity deployment preflight",
    ...configuration, checks, packageChecks: cohort.checks,
    ready: checks.every(check => check.passed), livePlatformVerified: false,
  }, null, 2));
  if (process.argv.includes("--strict") && checks.some(check => !check.passed)) process.exitCode = 1;
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  void main().catch(() => {
    console.error("Identity preflight could not inspect the product checkout.");
    process.exitCode = 2;
  });
}
