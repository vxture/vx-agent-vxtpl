import assert from "node:assert/strict";
import { test } from "node:test";
import type { AiAttachment } from "@vxturestudio/ai-framework/contracts";
import type { AiActor, CasValue } from "@vxturestudio/ai-framework-server";
import { BRAND } from "@vxtpl/shared/brand";
import type { ChatExecutionContext, ChatTurnResult } from "../chat/http";
import { CHAT_SCOPE_HEADER, WEB_SEARCH_SKILL } from "../chat/types";
import { handleAssistant } from "./assistant-runtime";

const origin = "https://vxtpl.example";
const actor: AiActor = { principal: "customer", scope: {
  productId: "vxtpl", deploymentId: "isolated", plane: "customer", key: "workspace", generation: 1,
} };

function fixture(background = false, allowedSkill?: string) {
  const scheduled: (() => Promise<void>)[] = [];
  const cells = new Map<string, CasValue>();
  const files = new Map<string, { owner: string; reference: AiAttachment; content: string }>();
  let assigned: AiActor | null = actor;
  let failure: ((execution: ChatExecutionContext) => ChatTurnResult) | undefined;
  const calls: ({ text: string } & ChatExecutionContext)[] = [];
  const ports: Parameters<typeof handleAssistant>[3] = {
    schedule: background ? work => { scheduled.push(work); } : undefined,
    current: async () => assigned && ({ actor: assigned, skillAllowed: code => code === allowedSkill }),
    store: {
      async load(key) { return cells.get(key) ?? null; },
      async compareExchange(key, expected, value) {
        if ((cells.get(key)?.version ?? 0) !== expected) return false;
        cells.set(key, { version: expected + 1, value });
        return true;
      },
    },
    async saveAttachments(owner, inputs) {
      return inputs.map(({ content, ...reference }) => {
        files.set(reference.id, { owner: owner.principal, content, reference });
        return reference;
      });
    },
    async loadAttachments(owner, inputs) {
      const rows = [];
      for (const input of inputs) {
        const row = files.get(input.id);
        if (!row || row.owner !== owner.principal || row.reference.name !== input.name ||
          row.reference.mediaType !== input.mediaType || row.reference.bytes !== input.bytes) return null;
        rows.push({ name: row.reference.name, text: row.content });
      }
      return rows;
    },
    async executeChat(scopeKey, { history }, execution) {
      assert.equal(scopeKey, "fixture");
      calls.push({ text: history.at(-1)!.content, ...execution });
      return failure ? failure(execution) : {
        ok: true,
        reply: { message: { role: "assistant", content: "Fixture answer" }, requestId: "atlas-receipt",
          mode: "mock", modelCode: "fixture", skillCode: null },
      };
    },
  };
  const fetch = (path: string, body?: unknown, source = origin) => handleAssistant(
    new Request(new URL("/api/assistant/" + path, origin), {
      method: body === undefined ? "GET" : "POST", headers: { origin: source,
        "content-type": "application/json", [CHAT_SCOPE_HEADER]: "fixture" },
      body: body === undefined ? undefined : JSON.stringify(body),
    }), path.split("?")[0], origin, ports,
  );
  const execute = (runId: string) => fetch("execute?runId=" + runId, {});
  return { fetch, execute, calls, scheduled, actor: (next: AiActor | null) => { assigned = next; },
    fail: (response: typeof failure) => { failure = response; } };
}
async function submit(owner = actor, id = "intent-1") {
  const { prepareSubmission, editDraft, createDraft } = await import("@vxturestudio/ai-framework/contracts");
  return prepareSubmission(editDraft(createDraft(owner.scope), "Explain today"), id,
    { confirmationMode: "ask_high_risk", skillIds: [] }).command;
}

test("assistant attachments send directly in confirm-each mode and retain scoped receipts", async () => {
  const f = fixture();
  const { attachDraft, createDraft, editDraft, prepareSubmission } =
    await import("@vxturestudio/ai-framework/contracts");
  const upload = [{ name: "context.txt", data: Buffer.from("reference only").toString("base64") }];
  assert.equal((await f.fetch("attachments", upload, "https://other.example")).status, 403);
  assert.equal((await f.fetch("attachments", [{ ...upload[0], name: "context.exe" }])).status, 400);
  const stored = await f.fetch("attachments", upload);
  assert.equal(stored.status, 201);
  const files = await stored.json() as AiAttachment[];
  const other = { ...actor, principal: "other-customer" };
  f.actor(other);
  assert.equal((await f.fetch("submit", { ...await submit(other), attachments: files })).status, 403);
  f.actor(actor);
  assert.equal((await f.fetch("submit", { ...await submit(), attachments: [{ ...files[0], bytes: 40 }] })).status, 403);
  const draft = attachDraft(editDraft(createDraft(actor.scope), "Read this"), files);
  const command = prepareSubmission(draft, "intent-confirm", { confirmationMode: "ask_always", skillIds: [] }).command;
  const { snapshot: queued } = await (await f.fetch("submit", command)).json();
  assert.equal(queued.status, "queued");
  assert.equal(f.calls.length, 0);
  const done = await (await f.execute(queued.runId)).json();
  assert.equal(done.status, "succeeded");
  assert.equal(done.confirmation ?? null, null);
  assert.equal(done.messages.at(-1).text, "Atlas 回执 atlas-receipt");
  assert.match(f.calls[0].attachments ?? "", /reference only/);
  await f.execute(queued.runId);
  const receipt = await (await f.fetch("reconcile", command)).json();
  assert.equal(receipt.receipt.outcome, "committed");
  assert.equal(receipt.snapshot.runId, queued.runId);
  assert.equal(f.calls.length, 1);
  f.actor(other);
  assert.equal((await f.fetch("snapshot?runId=" + queued.runId)).status, 404);
  f.actor(null);
  assert.equal((await f.fetch("history")).status, 401);
});

test("assistant sends text in either enabled mode and requires confirmation for selected capabilities", async () => {
  const f = fixture(false, "summarize");
  const command = await submit();
  const disabled = { ...command, options: { confirmationMode: "autonomous", skillIds: [] } };
  assert.equal((await f.fetch("submit", disabled)).status, 403);
  assert.equal(f.calls.length, 0);

  for (const confirmationMode of ["ask_always", "ask_high_risk"] as const) {
    const { snapshot } = await (await f.fetch("submit", {
      ...command, intentId: confirmationMode, text: "hi", options: { confirmationMode, skillIds: [] },
    })).json();
    const done = await (await f.execute(snapshot.runId)).json();
    assert.equal(done.status, "succeeded");
    assert.equal(done.confirmation ?? null, null);
  }
  assert.deepEqual(f.calls.map(call => call.text), ["hi", "hi"]);

  const skill = { ...await submit(actor, "intent-skill"), options: { confirmationMode: "ask_high_risk", skillIds: ["summarize"] } };
  const { snapshot: highRisk } = await (await f.fetch("submit", skill)).json();
  const waiting = await (await f.execute(highRisk.runId)).json();
  assert.equal(waiting.status, "awaiting-confirmation");
  assert.equal(f.calls.length, 2);
  const { createRunProjection, createConfirmationCommand } = await import("@vxturestudio/ai-framework/contracts");
  const approval = createConfirmationCommand(createRunProjection(waiting), "approve", Date.now());
  assert.equal((await f.fetch("confirm", approval)).status, 200);
  assert.equal((await (await f.execute(highRisk.runId)).json()).status, "succeeded");
  assert.equal(f.calls.length, 3);
  assert.equal(f.calls[2].approvedSkill, "summarize");
});

test("fixed read-only skills run directly even in confirm-each mode", async () => {
  const f = fixture(false, WEB_SEARCH_SKILL);
  const command = await submit();
  const { snapshot } = await (await f.fetch("submit", {
    ...command, options: { confirmationMode: "ask_always", skillIds: [WEB_SEARCH_SKILL] },
  })).json();
  const done = await (await f.execute(snapshot.runId)).json();
  assert.equal(done.status, "succeeded");
  assert.equal(done.confirmation ?? null, null);
  assert.equal(f.calls.length, 1);
  assert.equal(f.calls[0].approvedSkill, undefined);
});

test("assistant mount preserves unknown results and can cancel a queued run without dispatch", async () => {
  const f = fixture();
  const { createRunProjection, requestCancellation } = await import("@vxturestudio/ai-framework/contracts");
  const { snapshot: first } = await (await f.fetch("submit", await submit())).json();
  f.fail(({ taskId }) => ({
    ok: false, status: 502, body: {
      error: "upstream unavailable",
      evidence: { taskId, atlasRequestId: "atlas-failed-1", skill: {
        code: "summarize", capabilityId: null, status: "failed", callId: "runos-call-1", detail: "excluded",
      } },
    },
  }));
  const unknown = await (await f.execute(first.runId)).json();
  const taskId = `${BRAND.productCode}-${first.runId}`;
  assert.equal(unknown.status, "outcome-unknown");
  assert.deepEqual(unknown.messages.filter((message: { role: string }) => message.role === "system")
    .map((message: { text: string }) => message.text), [
    `原执行任务号 ${taskId}`, "结果待确认。\nAtlas 回执 atlas-failed-1\nRunos 回执 runos-call-1",
  ]);
  const restored = await (await f.fetch("snapshot?runId=" + first.runId)).json();
  assert.deepEqual(restored.messages, unknown.messages);
  assert.equal(f.calls[0].taskId, taskId);
  await f.execute(first.runId);
  assert.equal(f.calls.length, 1);
  const { snapshot: second } = await (await f.fetch("submit", await submit(actor, "intent-2"))).json();
  const { command } = requestCancellation(createRunProjection(second), "cancel-2");
  assert.equal((await f.fetch("cancel", command)).status, 200);
  assert.equal((await (await f.execute(second.runId)).json()).status, "cancelled");
  assert.equal(f.calls.length, 1);
});

test("assistant keeps its original task reference when upstream evidence is missing, malformed or mismatched", async () => {
  const f = fixture();
  const replies: NonNullable<Parameters<typeof f.fail>[0]>[] = [
    () => ({ ok: false, status: 502, body: { error: "unavailable" } }),
    ({ taskId }) => ({ ok: false, status: 502, body: { error: "unavailable",
      evidence: { taskId, atlasRequestId: "invalid\nheader", skill: {
        code: "summarize", capabilityId: null, status: "failed", callId: "x".repeat(161), detail: "",
      } },
    } }),
    () => ({ ok: false, status: 502, body: { error: "unavailable",
      evidence: { taskId: "other-task", atlasRequestId: "other-receipt" },
    } }),
  ];
  for (const [index, response] of replies.entries()) {
    f.fail(response);
    const { snapshot } = await (await f.fetch("submit", await submit(actor, "invalid-evidence-" + index))).json();
    const result = await (await f.execute(snapshot.runId)).json();
    assert.equal(result.status, "outcome-unknown");
    assert.equal(result.messages.at(-1).text, `原执行任务号 ${BRAND.productCode}-${snapshot.runId}`);
  }
});


test("accepted writes schedule execution after acknowledgement, recheck access, and never replay completed work", async () => {
  const f = fixture(true, "summarize");
  const { createRunProjection, createConfirmationCommand } = await import("@vxturestudio/ai-framework/contracts");
  const draft = { ...await submit(), options: { confirmationMode: "ask_always", skillIds: ["summarize"] } };
  const { snapshot } = await (await f.fetch("submit", draft)).json();
  assert.equal(snapshot.status, "queued");
  assert.equal(f.scheduled.length, 1);
  assert.equal(f.calls.length, 0);
  await f.fetch("history");
  await f.fetch("reconcile", draft);
  assert.equal(f.scheduled.length, 1);
  f.actor(null);
  await f.scheduled.shift()!();
  assert.equal(f.calls.length, 0);

  f.actor(actor);
  assert.equal((await (await f.execute(snapshot.runId)).json()).status, "queued");
  await f.scheduled.shift()!();
  const read = async () => (await f.fetch("snapshot?runId=" + snapshot.runId)).json();
  const pending = await read();
  assert.equal(pending.status, "awaiting-confirmation");
  assert.equal(f.calls.length, 0);
  const confirmation = createConfirmationCommand(createRunProjection(pending), "approve", Date.now());
  assert.equal((await f.fetch("confirm", confirmation)).status, 200);
  // A second wake-up can arrive after refresh. The framework claim fences one execution.
  await f.execute(snapshot.runId);
  assert.equal(f.scheduled.length, 2);
  await Promise.all(f.scheduled.splice(0).map(run => run()));
  assert.equal((await read()).status, "succeeded");
  assert.equal(f.calls.length, 1);
});

test("a newer accepted run wakes the verified scope queue even when an older task is waiting", async () => {
  const f = fixture(true);
  await f.fetch("submit", await submit(actor, "older-intent"));
  const { snapshot } = await (await f.fetch("submit", await submit(actor, "newer-intent"))).json();
  await f.scheduled[1]();
  assert.equal((await (await f.fetch("snapshot?runId=" + snapshot.runId)).json()).status, "succeeded");
  assert.equal(f.calls.length, 2);
  await f.scheduled[0]();
  assert.equal(f.calls.length, 2);
});
