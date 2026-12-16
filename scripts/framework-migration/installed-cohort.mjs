import { readFile, realpath } from "node:fs/promises";
import { isAbsolute, relative, resolve } from "node:path";
import { AI_PACKAGES, CORE_PACKAGES, validatePackageCohort } from "./package-cohort.mjs";

export async function inspectInstalledCohort(root, manifest, channel) {
  const app = resolve(root, "portals/app");
  const virtualStore = resolve(root, "node_modules/.pnpm");
  const installed = {};
  for (const name of [...CORE_PACKAGES, ...AI_PACKAGES]) {
    try {
      const path = await realpath(resolve(app, "node_modules", name, "package.json"));
      const rel = relative(await realpath(virtualStore), path);
      installed[name] = {
        manifest: JSON.parse(await readFile(path, "utf8")),
        insideProduct: !!rel && !rel.startsWith("..") && !isAbsolute(rel),
      };
    } catch { /* Missing packages fail the existing cohort checks. */ }
  }
  const lockfile = await readFile(resolve(root, "pnpm-lock.yaml"), "utf8");
  return validatePackageCohort({ manifest, installed, lockfile, channel });
}
