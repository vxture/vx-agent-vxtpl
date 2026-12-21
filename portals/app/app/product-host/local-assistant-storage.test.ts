import assert from "node:assert/strict";
import { test } from "node:test";
import type { AiActor } from "@vxturestudio/ai-framework-server";
import { parseAssistantFiles } from "./ai-attachments";
import { localAssistantStorage } from "./local-assistant-storage";

test("the local assistant shares task state and scopes attachment references", async () => {
  const local = localAssistantStorage();
  assert.equal(local, localAssistantStorage());
  assert.equal(await local.store.compareExchange("local-task", 0, "first"), true);
  assert.equal(await local.store.compareExchange("local-task", 0, "stale"), false);
  assert.deepEqual(await local.store.load("local-task"), { version: 1, value: "first" });

  const owner: AiActor = {
    principal: "fixture",
    scope: { productId: "vxtpl", deploymentId: local.deploymentId, plane: "customer", key: "workspace", generation: 1 },
  };
  const files = await parseAssistantFiles([{ name: "notes.txt", data: Buffer.from("Scoped notes").toString("base64") }]);
  const references = await local.saveAttachments(owner, files);
  assert.deepEqual(await local.loadAttachments(owner, references), [{ name: "notes.txt", text: "Scoped notes" }]);
  const otherScope = { ...owner, scope: { ...owner.scope, key: "different-workspace" } };
  assert.equal(await local.loadAttachments(otherScope, references), null);
  assert.equal(await local.loadAttachments(owner, [{ ...references[0], name: "other.txt" }]), null);
});
