import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { runtimeProblems } from "./runtime-contract.mjs";

const root = resolve(import.meta.dirname, "../..");
const read = name => readFile(resolve(root, name), "utf8");
const [manifest, versionFile, dockerfile, workflow] = await Promise.all([
  read("package.json"), read(".node-version"), read("portals/app/Dockerfile"), read(".github/workflows/ci.yml"),
]);
const problems = runtimeProblems({ engine: JSON.parse(manifest).engines?.node, versionFile, dockerfile, workflow, runtimeVersion: process.versions.node });
if (problems.length) {
  process.stderr.write(problems.join("\n") + "\n");
  process.exitCode = 1;
} else process.stdout.write("Node 24 runtime contract passed: local, manifest, CI build/test and container.\n");
