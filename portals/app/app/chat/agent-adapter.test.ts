import assert from "node:assert/strict";
import test from "node:test";
import { createChatAgentAdapter, CHAT_AGENT_SUPPORT, type ChatAgentBinding } from "./agent-adapter";
import { createAgentSessionStore } from "../framework/agent-session";
import { ChatRequestError, type ChatContext } from "./client";
const scope = { actorId: "a", workspaceId: "w", contextVersion: "1" };
const context: ChatContext = { scopeKey: "verified", tier: "pro", productAccess: true, models: [], skills: [] };
const reply = { message: { role: "assistant" as const, content: "reply" }, mode: "atlas" as const, modelCode: "model", skillCode: null, requestId: "request" };
test("adapter uses existing context and transport; no unsupported execution claims", async () => {
  const store = createAgentSessionStore(); store.setDraft(scope, "c", "question");
  let calls = 0; let evidence;
  const adapter = createChatAgentAdapter({ store, binding: () => ({ scope, scopeKey: "verified" }), options: () => ({ modelCode: "model" }), onInvalidate: () => assert.fail(), onEvidence: (_, value) => { evidence = value; }, transport: { context: async () => context, turn: async (history, key) => { calls++; assert.equal(key, "verified"); assert.equal(history.at(-1)?.content, "question"); return reply; } } });
  await adapter.send({ scope, conversationId: "c", draft: "question" });
  assert.equal(calls, 1); assert.equal(store.read(scope, "c").messages.length, 2);
  assert.deepEqual(evidence, { provenance: "live", requestId: "request", taskId: undefined, skill: undefined });
  assert.equal(CHAT_AGENT_SUPPORT.cancellation, false); assert.equal(CHAT_AGENT_SUPPORT.runReceipts, false);
});
test("changed verified context prevents writes and clears cached data", async () => {
  const store = createAgentSessionStore(); store.setDraft(scope, "c", "private"); let invalidated = 0;
  const adapter = createChatAgentAdapter({ store, binding: () => ({ scope, scopeKey: "verified" }), options: () => ({}), onInvalidate: () => { invalidated++; }, transport: { context: async () => ({ ...context, scopeKey: "other" }), turn: async () => assert.fail("must not write") } });
  await assert.rejects(adapter.send({ scope, conversationId: "c", draft: "private" }));
  assert.equal(invalidated, 1); assert.equal(store.read(scope, "c").draft, "");
});
test("late scope response does not reach UI or evidence", async () => {
  const store = createAgentSessionStore(); let active: ChatAgentBinding = { scope, scopeKey: "verified" };
  const adapter = createChatAgentAdapter({ store, binding: () => active, options: () => ({}), onInvalidate: () => {}, onEvidence: () => assert.fail("stale evidence"), transport: { context: async () => context, turn: async () => { active = { scope: { ...scope, workspaceId: "other" }, scopeKey: "other" }; return reply; } } });
  await adapter.send({ scope, conversationId: "c", draft: "question" });
  assert.equal(store.read(scope, "c").messages.length, 0); assert.equal(store.read(scope, "c").dispatch, "failed");
});
test("authorization failure clears cache; read recovery never replays a turn", async () => {
  const store = createAgentSessionStore(); let writes = 0;
  const adapter = createChatAgentAdapter({ store, binding: () => ({ scope, scopeKey: "verified" }), options: () => ({}), onInvalidate: () => {}, transport: { context: async () => context, turn: async () => { writes++; throw new ChatRequestError(403, "DENIED", "Denied"); } } });
  await assert.rejects(adapter.send({ scope, conversationId: "c", draft: "question" }));
  await adapter.readContext(); assert.equal(writes, 1); assert.equal(store.read(scope, "c").messages.length, 0);
});
