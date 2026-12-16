import assert from "node:assert/strict";
import { test } from "node:test";
import { runtimeProblems } from "./runtime-contract.mjs";

const valid = {
  engine: ">=24 <25", versionFile: "24\n", runtimeVersion: "24.14.0",
  dockerfile: "FROM node:24-alpine AS base\nFROM base AS builder\nFROM base AS runner\n",
  workflow: "build:\n  node-version: 24\ntest:\n  node-version: 24\n",
};
test("agrees across the local runtime, manifest, build, tests and runner", () => {
  assert.deepEqual(runtimeProblems(valid), []);
});
test("rejects a runner-only downgrade even when build still uses Node 24", () => {
  assert.match(runtimeProblems({ ...valid, dockerfile: valid.dockerfile + "FROM node:22-alpine AS alternate\n" }).join(" "), /Docker/);
});
test("rejects a CI test downgrade independently of build", () => {
  assert.match(runtimeProblems({ ...valid, workflow: "build:\n  node-version: 24\ntest:\n  node-version: 22\n" }).join(" "), /CI/);
});
test("rejects a different local major and mismatched manifest", () => {
  assert.equal(runtimeProblems({ ...valid, engine: ">=22", runtimeVersion: "25.0.0" }).length, 2);
});
