import assert from "node:assert/strict";
import test from "node:test";
import { createAgentSessionStore } from "./agent-session";
const scope = { actorId: "a", workspaceId: "w", contextVersion: "1" };
test("drafts are isolated by identity, workspace, context and conversation", () => {
  const store = createAgentSessionStore(); store.setDraft(scope, "c", "private");
  for (const other of [{ ...scope, actorId: "b" }, { ...scope, workspaceId: "v" }, { ...scope, contextVersion: "2" }])
    assert.equal(store.read(other, "c").draft, "");
  assert.equal(store.read(scope, "d").draft, "");
  assert.equal(store.read(scope, "c").draft, "private");
});
test("dispatch is locked; completion preserves newer edits and rejects duplicates", () => {
  const store = createAgentSessionStore(); store.setDraft(scope, "c", "sent");
  const ticket = store.begin(scope, "c")!; assert.equal(store.begin(scope, "c"), undefined);
  store.setDraft(scope, "c", "next draft");
  assert.equal(store.settle(scope, "c", ticket, { messages: [], submittedDraft: "sent" }), true);
  assert.equal(store.read(scope, "c").draft, "next draft");
  assert.equal(store.settle(scope, "c", ticket, { error: "old" }), false);
});
test("reset invalidates late events and failures never resend", () => {
  const store = createAgentSessionStore(); store.setDraft(scope, "c", "kept");
  const first = store.begin(scope, "c")!;
  store.settle(scope, "c", first, { error: "offline" });
  assert.equal(store.read(scope, "c").draft, "kept");
  const pending = store.begin(scope, "c")!; store.clear();
  assert.equal(store.settle(scope, "c", pending, { messages: [], submittedDraft: "kept" }), false);
  assert.equal(store.read(scope, "c").messages.length, 0);
});
