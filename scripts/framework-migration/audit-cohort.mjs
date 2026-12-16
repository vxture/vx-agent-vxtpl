import { readFile, mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { usesFramework } from "./package-cohort.mjs";
import { inspectInstalledCohort } from "./installed-cohort.mjs";
const root = resolve(import.meta.dirname, "../.."), app = resolve(root, "portals/app");
const manifest = JSON.parse(await readFile(resolve(app, "package.json"), "utf8"));
if (process.argv.includes("--if-framework") && !usesFramework(manifest)) {
  console.log("Framework dependency audit skipped: the app has no Framework package declarations.");
  process.exit(0);
}
const result = await inspectInstalledCohort(root, manifest, process.argv.includes("--stable") ? "stable" : "rc");
const at = process.argv.indexOf("--output");
if (at !== -1) { if (!process.argv[at + 1]) throw Error("Missing output path"); const file = resolve(root, process.argv[at + 1]); await mkdir(resolve(file, ".."), { recursive: true }); await writeFile(file, JSON.stringify(result, null, 2) + "\n"); }
process.stdout.write(JSON.stringify(result, null, 2) + "\n");
if (process.argv.includes("--strict") && !result.ready) process.exitCode = 1;
