import { createHash } from "node:crypto";
export const CORE_PACKAGES = Object.freeze(["@vxture/design-system", "@vxturestudio/app-framework", "@vxturestudio/app-framework-server"]);
export const AI_PACKAGES = Object.freeze(["@vxturestudio/ai-framework", "@vxturestudio/ai-framework-server"]);
const frameworkPackages = [...CORE_PACKAGES.slice(1), ...AI_PACKAGES];
const otherDependencyFields = ["devDependencies", "optionalDependencies", "peerDependencies"];
const exact = /^(?:0|[1-9][0-9]*)\.(?:0|[1-9][0-9]*)\.(?:0|[1-9][0-9]*)(?:-rc\.(?:0|[1-9][0-9]*))?$/;

export function usesFramework(manifest) {
  return ["dependencies", ...otherDependencyFields].some(field =>
    frameworkPackages.some(name => Object.hasOwn(manifest[field] ?? {}, name)));
}
/** Narrow pnpm v9 package-block reader. Unknown serialization fails closed; no YAML execution. */
function lockedPackage(lock, name, version) {
  lock = lock.replaceAll("\r\n", "\n");
  if (!lock.startsWith("lockfileVersion: '9.0'")) return null;
  const packages = lock.split("\npackages:\n")[1]?.split("\nsnapshots:\n")[0]; if (!packages) return null;
  const marker = "\n  '" + name + "@" + version + "':\n", entries = ("\n" + packages).split(marker);
  if (entries.length !== 2) return null;
  const block = entries[1]?.split(/\n  \S/)[0];
  if (!block || /(?:file:|link:|workspace:)/.test(block)) return null;
  const integrity = block.match(/\bintegrity:\s*(sha512-[A-Za-z0-9+/]+=*)/)?.[1];
  const tarball = block.match(/\btarball:\s*([^\s,}]+)/)?.[1];
  if (!integrity || !/^sha512-[A-Za-z0-9+/]{86}==$/.test(integrity) || Buffer.from(integrity.slice(7), "base64").length !== 64) return null;
  if (!tarball) return null;
  try {
    const url = new URL(tarball);
    const prefix = "/download/" + name + "/" + version + "/";
    if (url.origin !== "https://npm.pkg.github.com" || url.username || url.password ||
        url.search || url.hash || !url.pathname.startsWith(prefix) ||
        !/^[0-9a-f]{40}$/.test(url.pathname.slice(prefix.length))) return null;
  } catch { return null; }
  return { integrity };
}
function importerMatches(lock, name, version) {
  const text = lock.replaceAll("\r\n", "\n");
  const importers = text.split("\nimporters:\n")[1]?.split("\npackages:\n")[0];
  const app = importers?.split("\n  portals/app:\n");
  if (!app || app.length !== 2) return false;
  const body = app[1].split(/\n  \S/)[0], dependencies = ("\n" + body).split("\n    dependencies:\n")[1]?.split(/\n    [a-zA-Z]/)[0];
  const slots = dependencies === undefined ? undefined : ("\n" + dependencies).split("\n      '" + name + "':\n");
  if (!slots || slots.length !== 2) return false;
  const entry = slots[1].split(/\n      \S/)[0], spec = entry.match(/\n?        specifier: ([^\n]+)/)?.[1], resolved = entry.match(/\n        version: ([^\n]+)/)?.[1];
  return spec === version && (resolved === version || resolved?.startsWith(version + "(")) === true;
}
export function validatePackageCohort({ manifest, lockfile, installed, channel = "rc" }) {
  if (!["rc", "stable"].includes(channel)) throw Error("Unknown product package channel");
  const dependencies = manifest.dependencies ?? {};
  const names = [...CORE_PACKAGES, ...AI_PACKAGES.filter(name => Object.hasOwn(dependencies, name))];
  const checks = [
    { id: "runtime-dependencies", passed: otherDependencyFields.every(field =>
      frameworkPackages.every(name => !Object.hasOwn(manifest[field] ?? {}, name))) },
    { id: "ai-pair", passed: names.length === CORE_PACKAGES.length || names.length === CORE_PACKAGES.length + AI_PACKAGES.length },
  ];
  const cohort = [];
  for (const name of names) {
    const version = dependencies[name], exactVersion = typeof version === "string" && exact.test(version) && version !== "0.0.0" && !version.startsWith("0.0.0-");
    checks.push({ id: name + ":exact", passed: exactVersion });
    const channelValid = exactVersion && (channel === "rc" || !version.includes("-"));
    checks.push({ id: name + ":channel", passed: channelValid });
    const locked = exactVersion ? lockedPackage(lockfile, name, version) : null;
    checks.push({ id: name + ":registry-lock", passed: !!locked });
    checks.push({ id: name + ":product-importer", passed: exactVersion && importerMatches(lockfile, name, version) });
    const pkg = installed[name];
    checks.push({ id: name + ":installed", passed: !!pkg && pkg.manifest?.name === name && pkg.manifest.version === version && pkg.manifest.private !== true && pkg.insideProduct === true });
    if (name === CORE_PACKAGES[1] || name === AI_PACKAGES[0]) {
      const dsPeer = pkg?.manifest?.peerDependencies?.[CORE_PACKAGES[0]];
      checks.push({ id: name + ":ds-peer", passed: typeof dsPeer === "string" && dsPeer === dependencies[CORE_PACKAGES[0]] });
    }
    if (name.endsWith("-server") && pkg) {
      const core = name.slice(0, -7); checks.push({ id: name + ":core-pin", passed: pkg.manifest.dependencies?.[core] === dependencies[core] });
    }
    cohort.push({ name, version: exactVersion ? version : null, integrity: locked?.integrity ?? null });
  }
  return { schemaVersion: 1, channel, ready: checks.every(check => check.passed), checks, cohort, lockfileSha256: createHash("sha256").update(lockfile).digest("hex"), productionAccepted: false };
}
