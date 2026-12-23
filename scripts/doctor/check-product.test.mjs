import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { createServer } from "node:http";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { test } from "node:test";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";

const execute = promisify(execFile);
const doctor = fileURLToPath(new URL("./check-product.mjs", import.meta.url));
const brand = await readFile(new URL("../../portals/packages/shared/src/brand.ts", import.meta.url), "utf8");
const product = /productCode:\s*"([^"]+)"/.exec(brand)[1];

test("doctor verifies candidate stage and available commit identity", async t => {
  const directory = await mkdtemp(join(tmpdir(), "product-doctor-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const config = join(directory, "fixture.env");
  await writeFile(config, "OIDC_RP_ENABLED=on\n");
  let stage = "beta";
  let gitSha = "abcde123";
  const version = "beta-fixture";
  const server = createServer((request, response) => {
    response.setHeader("content-type", "application/json");
    if (request.url === "/api/health") response.end(JSON.stringify({ status: "ok", product, stage, gitSha, version }));
    else { response.statusCode = 404; response.end("{}"); }
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const url = "http://127.0.0.1:" + server.address().port;
  const probe = (...args) => execute(process.execPath, [
    doctor, "--env", config, "--url", url, "--expect-version", version, "--json", ...args,
  ]);
  const sha = gitSha + "a".repeat(32);
  await probe("--stage", "beta", "--expect-sha", sha);
  stage = "production";
  await assert.rejects(probe("--stage", "beta", "--expect-sha", sha), error =>
    error.code === 1 && JSON.parse(error.stdout).checks.some(item => item.section === "Runtime stage" && item.state === "failed"));
  await probe();
  gitSha = "00000000";
  await assert.rejects(probe("--stage", "production", "--expect-sha", sha), error =>
    error.code === 1 && JSON.parse(error.stdout).checks.some(item => item.section === "Runtime source" && item.state === "failed"));
});
