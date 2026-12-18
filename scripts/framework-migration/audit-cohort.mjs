import { readFile, realpath, mkdir, writeFile } from "node:fs/promises";
import { resolve, relative, isAbsolute } from "node:path";
import { CORE_PACKAGES, validatePackageCohort } from "./package-cohort.mjs";
const root = resolve(import.meta.dirname, "../.."), app = resolve(root, "portals/app");
const manifest = JSON.parse(await readFile(resolve(app, "package.json"), "utf8")), installed = {};
for (const name of [...CORE_PACKAGES, "@vxturestudio/ai-framework", "@vxturestudio/ai-framework-server"]) {
  try {
    const path = await realpath(resolve(app, "node_modules", name, "package.json")), rel = relative(await realpath(root), path);
    installed[name] = { manifest: JSON.parse(await readFile(path, "utf8")), insideProduct: !rel.startsWith("..") && !isAbsolute(rel) };
  } catch { /* Missing package remains an explicit failed check. */ }
}
const result = validatePackageCohort({ manifest, installed, lockfile: await readFile(resolve(root, "pnpm-lock.yaml"), "utf8"), channel: process.argv.includes("--stable") ? "stable" : "rc" });
const at = process.argv.indexOf("--output");
if (at !== -1) { if (!process.argv[at + 1]) throw Error("Missing output path"); const file = resolve(root, process.argv[at + 1]); await mkdir(resolve(file, ".."), { recursive: true }); await writeFile(file, JSON.stringify(result, null, 2) + "\n"); }
process.stdout.write(JSON.stringify(result, null, 2) + "\n");
if (process.argv.includes("--strict") && !result.ready) process.exitCode = 1;
