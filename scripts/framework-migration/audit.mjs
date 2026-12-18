/** Read-only consumer inventory. Never reads environment files, credentials or runtime stores. */
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readFile, readdir, mkdir, writeFile } from "node:fs/promises";
import { resolve, relative, sep } from "node:path";

const root = resolve(import.meta.dirname, "../..");
const packages = ["@vxturestudio/app-framework", "@vxturestudio/app-framework-server", "@vxturestudio/ai-framework", "@vxturestudio/ai-framework-server"];
async function collect(directory) {
  const rows = [];
  for (const entry of (await readdir(directory, { withFileTypes: true })).sort((a, b) => a.name.localeCompare(b.name, "en"))) {
    if (entry.isSymbolicLink() || ["node_modules", ".next", "coverage"].includes(entry.name)) continue;
    const file = resolve(directory, entry.name);
    if (entry.isDirectory()) rows.push(...await collect(file));
    else if (/\.(?:ts|tsx|css|mjs)$/.test(entry.name)) {
      const bytes = await readFile(file), text = bytes.toString("utf8");
      const imports = [...text.matchAll(/(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s*)["'](@vxturestudio\/(?:app-framework|ai-framework)(?:-server)?(?:\/[^"']*)?)["']/g)].map(match => match[1]);
      rows.push({ file: relative(root, file).split(sep).join("/"), sha256: createHash("sha256").update(bytes).digest("hex"), frameworkImports: [...new Set(imports)].sort() });
    }
  }
  return rows;
}
const [app, candidate, manifestText] = await Promise.all([
  collect(resolve(root, "portals/app/app")), collect(resolve(root, "scripts/framework-candidate")),
  readFile(resolve(root, "portals/app/package.json"), "utf8"),
]);
const manifest = JSON.parse(manifestText), dependencies = { ...manifest.dependencies, ...manifest.devDependencies };
const source = app.filter(row => !/\.test\.tsx?$/.test(row.file));
const runtime = source.filter(row => row.frameworkImports.length);
const record = {
  schemaVersion: 1,
  product: "vxtpl",
  baseSha: execFileSync("git", ["rev-parse", "HEAD"], { cwd: root, encoding: "utf8" }).trim(),
  scope: "Current product source and unmounted candidate only; not production acceptance",
  source: { files: source.length, pages: source.filter(row => /\/page\.tsx$/.test(row.file)).length, routeHandlers: source.filter(row => /\/route\.ts$/.test(row.file)).length, frameworkImportingFiles: runtime.length, filesWithFrameworkImports: runtime },
  dependencies: { designSystem: dependencies["@vxture/design-system"] ?? null, framework: Object.fromEntries(packages.map(name => [name, dependencies[name] ?? null])) },
  candidate: { files: candidate.length, frameworkImportingFiles: candidate.filter(row => row.frameworkImports.length).length, runtimeMounted: false, inputs: candidate },
  inputFiles: app,
  formalDependencyAdopted: packages.some(name => !!dependencies[name]),
  productionAccepted: false,
};
const outputArg = process.argv.indexOf("--output");
if (outputArg >= 0) {
  const output = process.argv[outputArg + 1];
  if (!output) throw Error("--output requires a path");
  const file = resolve(root, output);
  await mkdir(resolve(file, ".."), { recursive: true });
  await writeFile(file, JSON.stringify(record, null, 2) + "\n");
  process.stdout.write(JSON.stringify({ file: relative(root, file), sourceFiles: source.length, frameworkImportingFiles: runtime.length, formalDependencyAdopted: record.formalDependencyAdopted }) + "\n");
} else process.stdout.write(JSON.stringify(record, null, 2) + "\n");
