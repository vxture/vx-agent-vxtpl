// Run from portals/app with node --import tsx and VT06_FIXTURE_URL.
// Provision the renamed product's DDL in a dedicated loopback PostgreSQL first.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { writeSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import { BRAND } from "@vxtpl/shared/brand";
import { attachDraft, createDraft, editDraft, prepareSubmission, type SubmitCommand } from "@vxturestudio/ai-framework/contracts";
import type { AiActor } from "@vxturestudio/ai-framework-server";
import { CHAT_SCOPE_HEADER } from "../app/chat/types";
import { loadAiAttachments, saveAiAttachments } from "../app/product-host/ai-attachments";
import { createAiScopeStore } from "../app/product-host/ai-store";
import { handleAssistant } from "../app/product-host/assistant-runtime";

const origin = "https://fixture.example";
const product = BRAND.productCode;
const role = product.replaceAll("-", "_") + "_svc";
const database = "vt06_" + product.replaceAll("-", "_") + "_fixture";
const connection = new URL(process.env.VT06_FIXTURE_URL ?? "");
assert.equal(connection.protocol, "postgresql:");
assert.equal(connection.hostname, "127.0.0.1");
assert.equal(connection.pathname, "/" + database);
assert.equal(connection.username, role);
assert.ok(connection.port && !connection.search && !connection.hash);
const attachmentText = "重启后读取同一份附件。";
const attachmentName = "restart.md";
const exitDuringDispatch = 31;

type Phase = "queue" | "resume" | "crash" | "check";
type Input = { actor: AiActor; command?: SubmitCommand; runId?: string };

function child(phase: Phase, input: Input) {
  const result = spawnSync(process.execPath, ["--import", "tsx", fileURLToPath(import.meta.url), phase], {
    input: JSON.stringify(input), encoding: "utf8", timeout: 30000, windowsHide: true,
  });
  assert.ifError(result.error);
  assert.equal(result.status, phase === "crash" ? exitDuringDispatch : 0, result.stderr);
  return JSON.parse(result.stdout);
}

function verify() {
  const newActor = (): AiActor => ({
    principal: "restart-fixture",
    scope: { productId: product.replaceAll("_", "-"), deploymentId: "fixture", plane: "customer",
      key: randomUUID(), generation: 1 },
  });
  const actor = newActor();
  const { command, ...queued } = child("queue", { actor });
  const resumed = child("resume", { actor, command, runId: queued.runId });
  const interruptedActor = newActor();
  const pending = child("queue", { actor: interruptedActor });
  const interrupted = { actor: interruptedActor, command: pending.command, runId: pending.runId };
  const dispatched = child("crash", interrupted);
  const recovered = child("check", interrupted);
  assert.equal(recovered.lastRecord, "原执行任务号 " + dispatched.taskId);
  assert.equal(recovered.runId, pending.runId);
  console.log(JSON.stringify({ product, database, upstream: "fixture", queued, resumed, dispatched, recovered }, null, 2));
}

async function run(phase: Phase, input: Input) {
  const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: connection.href }) });
  let { actor } = input;
  let scheduled = 0;
  const calls: { taskId: string; attachments?: string }[] = [];
  const ports: Parameters<typeof handleAssistant>[3] = {
    store: createAiScopeStore(db),
    current: async () => ({ actor, skillAllowed: () => false }),
    loadAttachments: (owner, files) => loadAiAttachments(db, owner, files),
    saveAttachments: (owner, files) => saveAiAttachments(db, owner, files),
    schedule: phase === "queue" ? () => { scheduled++; } : undefined,
    async executeChat(_scopeKey, _input, execution) {
      calls.push(execution);
      if (phase === "crash") {
        writeSync(process.stdout.fd, JSON.stringify({ taskId: execution.taskId }));
        process.exit(exitDuringDispatch);
      }
      return { ok: true, reply: { message: { role: "assistant", content: "Fixture reply" }, requestId: "fixture-receipt",
        mode: "mock", modelCode: "fixture", skillCode: null } };
    },
  };
  async function call(path: string, body?: unknown, status = 200) {
    const request = new Request(new URL("/api/assistant/" + path, origin), {
      method: body === undefined ? "GET" : "POST",
      headers: { origin, "content-type": "application/json", [CHAT_SCOPE_HEADER]: "restart-fixture" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const response = await handleAssistant(request, path.split("?")[0], origin, ports);
    const data = await response.json();
    assert.equal(response.status, status, JSON.stringify(data));
    return data;
  }

  try {
    const [identity] = await db.$queryRaw<{ database: string; role: string }[]>`
      SELECT current_database() AS database, current_user AS role
    `;
    assert.deepEqual(identity, { database, role });
    if (phase === "queue") {
      const files = await call("attachments", [
        { name: attachmentName, data: Buffer.from(attachmentText).toString("base64") },
      ], 201);
      const draft = attachDraft(editDraft(createDraft(actor.scope), "Read the attachment"), files);
      const { command } = prepareSubmission(draft, randomUUID(), { confirmationMode: "ask_high_risk", skillIds: [] });
      const { snapshot } = await call("submit", command);
      assert.equal(snapshot.status, "queued");
      assert.equal(scheduled, 1);
      assert.equal(calls.length, 0);
      return { runId: snapshot.runId, status: snapshot.status, command };
    }

    const { runId, command } = input;
    assert.ok(runId && command);
    const { receipt, snapshot } = await call("reconcile", command);
    assert.equal(receipt.outcome, "committed");
    assert.equal(snapshot.runId, runId);
    const history = await call("history");
    assert.ok(JSON.stringify(history).includes(runId));
    assert.equal(calls.length, 0);
    const reference = command.attachments;
    assert.ok(reference?.length === 1);
    assert.equal(await loadAiAttachments(db, { ...actor, principal: "other" }, reference), null);
    const execute = "execute?runId=" + runId;
    if (phase === "resume") {
      assert.equal(snapshot.status, "queued");
      const completed = await call(execute, {});
      assert.equal(completed.status, "succeeded");
      assert.equal(completed.messages.at(-1)?.text, "Atlas 回执 fixture-receipt");
      await call(execute, {});
      assert.deepEqual(calls, [{
        taskId: product + "-" + runId, attachments: JSON.stringify([{ name: attachmentName, text: attachmentText }]),
      }]);
      const owner = actor;
      actor = { ...owner, principal: "other" };
      await call("snapshot?runId=" + runId, undefined, 404);
      return { status: completed.status, dispatches: calls.length, attachmentRestored: true, scopeIsolated: true };
    }
    const result = await call(execute, {});
    assert.equal(phase, "check", "The crash fixture must exit inside the upstream call");
    assert.equal(snapshot.status, "running");
    assert.equal(result.status, snapshot.status);
    assert.equal(result.revision, snapshot.revision);
    assert.equal(calls.length, 0);
    return { runId, status: result.status, dispatches: calls.length, lastRecord: result.messages.at(-1)?.text };
  } finally {
    await db.$disconnect();
  }
}

const phase = process.argv[2] as Phase | undefined;
if (phase) {
  const chunks: Buffer[] = [];
  for await (const chunk of process.stdin) chunks.push(chunk);
  console.log(JSON.stringify(await run(phase, JSON.parse(Buffer.concat(chunks).toString("utf8")))));
} else {
  verify();
}
