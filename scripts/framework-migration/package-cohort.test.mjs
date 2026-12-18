import { test } from "node:test";
import assert from "node:assert/strict";
import { CORE_PACKAGES, validatePackageCohort } from "./package-cohort.mjs";
function fixture() {
  const version = "1.0.0-rc.0", dependencies = Object.fromEntries(CORE_PACKAGES.map(name => [name, version]));
  const installed = Object.fromEntries(CORE_PACKAGES.map(name => [name, { insideProduct: true, manifest: { name, version, private: false, ...(name.endsWith("-server") ? { dependencies: { [name.slice(0, -7)]: version } } : name.startsWith("@vxturestudio/") ? { peerDependencies: { "@vxture/design-system": version } } : {}) } }]));
  const lockfile = "lockfileVersion: '9.0'\n\nimporters:\n\n  portals/app:\n    dependencies:\n" + CORE_PACKAGES.map(name => "      '" + name + "':\n        specifier: " + version + "\n        version: " + version + "\n").join("") + "\npackages:\n" + CORE_PACKAGES.map(name => "\n  '" + name + "@" + version + "':\n    resolution: {integrity: sha512-" + Buffer.alloc(64, 1).toString("base64") + ", tarball: https://npm.pkg.github.com/download/" + name + "/" + version + "/fixture}\n").join("") + "\nsnapshots:\n";
  return { manifest: { dependencies }, lockfile, installed };
}
test("exact registry RC cohort passes; stable template rejects RC", () => {
  const f = fixture(); assert.equal(validatePackageCohort(f).ready, true); assert.equal(validatePackageCohort({ ...f, channel: "stable" }).ready, false);
});
for (const [name, change] of [
  ["floating version", f => { f.manifest.dependencies[CORE_PACKAGES[0]] = "^1.0.0"; }],
  ["private package", f => { f.installed[CORE_PACKAGES[1]].manifest.private = true; }],
  ["outside product source alias", f => { f.installed[CORE_PACKAGES[1]].insideProduct = false; }],
  ["incompatible DS peer", f => { f.installed[CORE_PACKAGES[1]].manifest.peerDependencies[CORE_PACKAGES[0]] = "2.0.0"; }],
  ["unlocked server contract", f => { f.installed[CORE_PACKAGES[2]].manifest.dependencies[CORE_PACKAGES[1]] = "^1.0.0"; }],
  ["foreign registry", f => { f.lockfile = f.lockfile.replaceAll("npm.pkg.github.com", "other.example"); }],
  ["missing integrity", f => { f.lockfile = f.lockfile.replaceAll("sha512-" + Buffer.alloc(64, 1).toString("base64"), "none"); }],
  ["stale product importer", f => { f.lockfile = f.lockfile.replace("specifier: 1.0.0-rc.0", "specifier: ^1.0.0"); }],
  ["other product lock", f => { f.lockfile = f.lockfile.replace("  portals/app:", "  other/product:"); }],
  ["invalid SHA512 length", f => { f.lockfile = f.lockfile.replaceAll(Buffer.alloc(64, 1).toString("base64"), "AAAA=="); }],
  ["duplicate registry entry", f => { const block = f.lockfile.split("\npackages:\n")[1].split("\nsnapshots:\n")[0]; f.lockfile = f.lockfile.replace("\nsnapshots:\n", block + "\nsnapshots:\n"); }],
  ["incomplete AI pair", f => { f.manifest.dependencies["@vxturestudio/ai-framework"] = "1.0.0-rc.0"; }],
]) test("cohort rejects " + name, () => { const f = fixture(); change(f); assert.equal(validatePackageCohort(f).ready, false); });
test("Windows line endings preserve a valid immutable cohort", () => {
  const f = fixture(); assert.equal(validatePackageCohort({ ...f, lockfile: f.lockfile.replaceAll("\n", "\r\n") }).ready, true);
});
