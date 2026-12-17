/** Exercise the product store with an installed AI RC pair and disposable PostgreSQL. */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import { mkdir, mkdtemp, readFile, realpath, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { basename, dirname, isAbsolute, relative, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { verifyPostgresStore } from "./vt05-postgres-cases.mjs";

const root = resolve(import.meta.dirname, "../..");
const consumer = await realpath(process.env.FW_INSTALLED_AI_CONSUMER ?? "");
const output = resolve(process.env.VT05_OUTPUT ?? resolve(root, "output/vt05"));
const manifests = ["@vxturestudio/ai-framework", "@vxturestudio/ai-framework-server"];
const application = resolve(root, "portals/app");
const fromApp = createRequire(resolve(application, "package.json"));
const consumerPackage = JSON.parse(await readFile(resolve(consumer, "package.json"), "utf8"));
const digest = bytes => createHash("sha256").update(bytes).digest("hex");
const store = resolve(application, "app/product-host/ai-store.ts");
const ddl = await readFile(resolve(root, "deploy/database/ddl/incr/0005_ai_scope_state.sql"));
const installed = [];

for (const name of manifests) {
  const dependency = consumerPackage.dependencies?.[name];
  assert.ok(typeof dependency === "string" && dependency.startsWith("file:"), "AI packages must be installed from explicit archives");
  const archive = dependency.slice("file:".length);
  assert.ok(isAbsolute(archive));
  const directory = await realpath(resolve(consumer, "node_modules", name));
  const insideConsumer = relative(consumer, directory);
  assert.ok(insideConsumer.startsWith("node_modules") && !isAbsolute(insideConsumer), "Installed AI package escaped its consumer");
  const bytes = await readFile(resolve(directory, "package.json"));
  const archived = execFileSync("tar", ["-xOf", archive, "package/package.json"], { windowsHide: true });
  assert.deepEqual(bytes, archived, "Installed package manifest differs from the archive");
  const metadata = JSON.parse(bytes);
  assert.equal(metadata.name, name);
  assert.equal(metadata.private, false);
  assert.match(metadata.version, /^\d+\.\d+\.\d+-rc\.\d+$/);
  assert.equal(basename(archive), name.slice(1).replace("/", "-") + "-" + metadata.version + ".tgz");
  installed.push({ name, version: metadata.version, file: basename(archive), sha256: digest(await readFile(archive)), directory, metadata });
}
const [core, server] = installed;
assert.equal(server.version, core.version);
assert.equal(server.metadata.dependencies?.[core.name], core.version);
const coreEntry = resolve(core.directory, core.metadata.exports["./contracts"].import);
const serverEntry = resolve(server.directory, server.metadata.exports["."].node.import);
const coreLookup = createRequire(serverEntry).resolve.paths(core.name);
assert.ok(coreLookup.length > 0);
let serverCore;
for (const directory of coreLookup) {
  try {
    serverCore = await realpath(resolve(directory, core.name));
    break;
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
}
assert.equal(serverCore, core.directory, "Server must resolve the same installed AI core");
const contracts = await import(pathToFileURL(coreEntry).href);
const { createAiServer } = await import(pathToFileURL(serverEntry).href);
const { createAiScopeStore } = await import(pathToFileURL(store).href);

const fixture = await mkdtemp(resolve(consumer, "vt05-types-"));
try {
  await writeFile(resolve(fixture, "store.mts"), [
    'import type { AiStore } from "@vxturestudio/ai-framework-server";',
    'import { createAiScopeStore } from "@vxtpl-fixture/ai-store";',
    'const store: AiStore = createAiScopeStore(null!);',
  ].join("\n"));
  await writeFile(resolve(fixture, "tsconfig.json"), JSON.stringify({
    compilerOptions: { target: "ES2022", module: "NodeNext", moduleResolution: "NodeNext",
      strict: true, noEmit: true, skipLibCheck: false, types: ["node"],
      typeRoots: [dirname(dirname(fromApp.resolve("@types/node/package.json")))],
      paths: { "@vxtpl-fixture/ai-store": [store.replaceAll("\\", "/")] } },
    files: ["store.mts"],
  }));
  execFileSync(process.execPath, [fromApp.resolve("typescript/bin/tsc"), "-p", resolve(fixture, "tsconfig.json")], { windowsHide: true });
} finally {
  await rm(fixture, { recursive: true, force: true });
}

const adminUrl = new URL(process.env.VT05_POSTGRES_FIXTURE_URL ?? "");
assert.equal(adminUrl.protocol, "postgresql:");
assert.equal(adminUrl.hostname, "127.0.0.1", "Use a dedicated loopback PostgreSQL fixture");
assert.equal(adminUrl.pathname, "/postgres");
assert.equal(adminUrl.username, "postgres");
assert.ok(adminUrl.port && !adminUrl.search && !adminUrl.hash);
const { Client } = fromApp("pg");
const { PrismaPg } = fromApp("@prisma/adapter-pg");
const { PrismaClient } = fromApp("@prisma/client");
const database = "vt05_ai_" + randomBytes(8).toString("hex");
const password = randomBytes(24).toString("hex");
const admin = new Client({ connectionString: adminUrl.href });
const databaseUrl = new URL(adminUrl);
databaseUrl.pathname = "/" + database;
const dbAdmin = new Client({ connectionString: databaseUrl.href });
const serviceUrl = new URL(databaseUrl);
serviceUrl.username = "vxtpl_svc";
serviceUrl.password = password;
const clients = [];
const connect = () => {
  const client = new PrismaClient({ adapter: new PrismaPg({ connectionString: serviceUrl.href }) });
  clients.push(client);
  return client;
};
let roleCreated = false;
let databaseCreated = false;
let dbConnected = false;
await admin.connect();
try {
  // This exact role is in the real DDL. CREATE ROLE fails if the fixture already has it.
  await admin.query("CREATE ROLE vxtpl_svc LOGIN PASSWORD '" + password + "'");
  roleCreated = true;
  await admin.query("CREATE DATABASE " + database);
  databaseCreated = true;
  await dbAdmin.connect();
  dbConnected = true;
  await dbAdmin.query(ddl.toString());
  await dbAdmin.query(ddl.toString());
  const service = new Client({ connectionString: serviceUrl.href });
  await service.connect();
  try {
    for (const sql of [
      "DELETE FROM vxtpl_ai.scope_state",
      "UPDATE vxtpl_ai.scope_state SET scope_key='ai:'||repeat('f',64)",
      "ALTER TABLE vxtpl_ai.scope_state ADD COLUMN fixture TEXT",
      "CREATE TABLE vxtpl_ai.unauthorized (id INT)",
    ]) await assert.rejects(service.query(sql), { code: "42501" });
  } finally {
    await service.end();
  }
  const checks = await verifyPostgresStore({ connect, createAiScopeStore, createAiServer, contracts });
  checks.unshift({ name: "idempotent product DDL and least-privilege service grants", passed: true });
  const result = { passed: true, scope: "synthetic-postgres-not-production",
    packages: installed.map(({ name, version, file, sha256 }) => ({ name, version, file, sha256 })),
    inputs: { store: digest(await readFile(store)), ddl: digest(ddl) },
    typecheck: { strict: true, skipLibCheck: false, sourceAliases: false }, checks };
  await mkdir(output, { recursive: true });
  await writeFile(resolve(output, "candidate.json"), JSON.stringify(result, null, 2) + "\n");
  console.log("Installed AI RC PostgreSQL acceptance passed (" + checks.length + " checks).");
} finally {
  try {
    await Promise.allSettled(clients.map(client => client.$disconnect()));
    if (dbConnected) await dbAdmin.end();
    if (databaseCreated) await admin.query("DROP DATABASE " + database + " WITH (FORCE)");
    if (roleCreated) await admin.query("DROP ROLE vxtpl_svc");
  } finally {
    await admin.end();
  }
}
