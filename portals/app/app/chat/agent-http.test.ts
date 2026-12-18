import assert from "node:assert/strict";
import test from "node:test";
import { GET, POST } from "../api/chat/route";
import { createChatAgentAdapter } from "./agent-adapter";
import { ChatRequestError, readChatContext, requestChatTurn } from "./client";
import { resetChatResolver } from "./resolver";
import { resetChatRate } from "./rate-limit";
import { CHAT_SCOPE_HEADER } from "./types";
import { createAgentSessionStore } from "../framework/agent-session";

/** Real consumer client and route, with an explicitly offline local resolver.
 * This proves integration and fail-closed behavior, never live platform success.
 */
test("agent HTTP contract integrates client, route and store without external credentials", async t => {
  const env = { DEPLOY_STAGE: "dev", OIDC_RP_ENABLED: "off", ATLAS_API_URL: "", DATABASE_URL: "", MOCK_TIER: "pro" };
  const previous = Object.entries(env).map(([k]) => [k, process.env[k]] as const); Object.assign(process.env, env);
  t.after(() => { for (const [k,v] of previous) { if (v === undefined) delete process.env[k]; else process.env[k] = v; } resetChatResolver(); resetChatRate(); });
  resetChatResolver(); resetChatRate();
  let postCalls = 0; let stale = false;
  t.mock.method(globalThis, "fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
    assert.equal(input, "/api/chat", "offline fixture must not contact an external service");
    if (init?.method === "POST") {
      postCalls++;
      const headers = new Headers(init.headers);
      if (stale) headers.set(CHAT_SCOPE_HEADER, "old-workspace");
      return POST(new Request("http://localhost/api/chat", { ...init, headers }));
    }
    return GET();
  });
  const scope = { actorId: "local-test", workspaceId: "ws_local_dev", contextVersion: "development" };
  const store = createAgentSessionStore(); let invalidations = 0; let provenance: "live" | "mock" | undefined;
  const adapter = createChatAgentAdapter({ store, binding: () => ({ scope, scopeKey: "development" }), options: () => ({ modelCode: "chat/default" }),
    onInvalidate: () => { invalidations++; }, onEvidence: (_, evidence) => { provenance = evidence.provenance; } });
  await t.test("offline reply is explicitly mock and does not claim real execution", async () => {
    const context = await readChatContext(); assert.equal(context.atlasSource, "mock");
    store.setDraft(scope, "c", "Contract check");
    await adapter.send({ scope, conversationId: "c", draft: "Contract check" });
    assert.equal(provenance, "mock"); assert.equal(store.read(scope, "c").messages.length, 2); assert.equal(postCalls, 1);
  });
  await t.test("server rejects a stale workspace header and adapter invalidates memory", async () => {
    stale = true;
    await assert.rejects(adapter.send({ scope, conversationId: "c", draft: "Do not execute" }), e => e instanceof ChatRequestError && e.status === 409);
    assert.equal(invalidations, 1); assert.equal(store.read(scope, "c").messages.length, 0);
    stale = false;
  });
  await t.test("read recovery does not replay a POST", async () => {
    const count = postCalls; await adapter.readContext(); assert.equal(postCalls, count);
  });
  await t.test("deployed stage refuses the unconfigured development fallback", async () => {
    process.env.DEPLOY_STAGE = "production";
    await assert.rejects(readChatContext(), e => e instanceof ChatRequestError && e.status === 503);
    process.env.DEPLOY_STAGE = "dev";
  });
});

test("network parsing rejects malformed scope and reply provenance", async t => {
  t.mock.method(globalThis, "fetch", async () => Response.json({ scopeKey: { invalid: true }, productAccess: true, models: [], skills: [] }));
  await assert.rejects(readChatContext(), e => e instanceof ChatRequestError && e.code === "SESSION_UNAVAILABLE");
  t.mock.restoreAll();
  t.mock.method(globalThis, "fetch", async () => Response.json({ message: { role: "assistant", content: "unverified" }, modelCode: "m", mode: "unknown" }));
  await assert.rejects(requestChatTurn([{ role: "user", content: "hello" }], "scope", {}), e => e instanceof ChatRequestError && e.code === "EMPTY_MODEL_REPLY");
});
