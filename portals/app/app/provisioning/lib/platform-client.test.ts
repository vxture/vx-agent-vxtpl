import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { resetS2STokenCache } from "../../lib/s2s-token";
import { provisioningClient } from "./platform-client";
import { acknowledgeProvisioned } from "./reconcile";
import { InMemoryProvisioningStore } from "./store";

const workspaceId = "00000000-0000-0000-0000-000000000001";
const deliveryId = "00000000-0000-0000-0000-000000000008";
const change = {
  workspaceId, deliveryId, product: "vxtpl", seq: 8,
  status: "provisioned", type: "tenant.provisioned",
} as const;
const boundReceipt = {
  workspace_id: workspaceId, product: "vxtpl", seq: 8, current_seq: 8,
  binding: "bound", release_channel: "stable", acked_at: "2026-12-18T00:00:00Z", replayed: false,
};

function protocol(t: TestContext, channel: "stable" | "beta", stage: "production" | "beta", response: (url: URL, init?: RequestInit) => unknown) {
  const clientId = channel === "stable" ? "vxtpl" : "vxtpl-beta";
  const env = {
    DEPLOY_STAGE: stage, OIDC_ISSUER: "http://127.0.0.1",
    OIDC_CLIENT_ID: clientId, OIDC_CLIENT_SECRET: "fixture",
  };
  for (const [name, value] of Object.entries(env)) {
    const previous = process.env[name];
    process.env[name] = value;
    t.after(() => {
      if (previous === undefined) delete process.env[name];
      else process.env[name] = previous;
    });
  }
  resetS2STokenCache();
  t.after(resetS2STokenCache);
  t.mock.method(globalThis, "fetch", async (input: URL, init?: RequestInit) => {
    if (input.pathname !== "/oidc/token") return Response.json(response(input, init));
    const params = new URLSearchParams(String(init?.body));
    const scope = params.get("scope") ?? "tool:vxture";
    const claims = {
      aud: "vxture", act: { sub: "vxtpl" }, mode: "service", scope,
      workspace_id: params.get("workspace_id"), client_id: clientId, release_channel: channel,
    };
    return Response.json({ access_token: "fixture." + Buffer.from(JSON.stringify(claims)).toString("base64url") + ".fixture" });
  });
  return provisioningClient("http://127.0.0.1");
}

test("C3 sends the bound generation and persists only a matching receipt", async (t) => {
  let response = { ...boundReceipt, binding: "legacy" };
  let acknowledgements = 0;
  const client = protocol(t, "stable", "production", (url, init) => {
    assert.equal(url.pathname, "/provisioning/ack");
    assert.equal(init?.method, "POST");
    assert.deepEqual(JSON.parse(String(init?.body)), {
      workspace_id: workspaceId, product: "vxtpl", status: "ready",
      delivery_id: deliveryId, seq: 8, release_channel: "stable",
    });
    acknowledgements++;
    return response;
  });
  const store = new InMemoryProvisioningStore();
  await store.apply(change);
  await assert.rejects(acknowledgeProvisioned(store, client, change), /Invalid provisioning acknowledgement receipt/);
  assert.equal(await store.hasAcknowledgement(change), false);
  response = { ...boundReceipt, current_seq: 9 };
  await assert.rejects(acknowledgeProvisioned(store, client, change), /Invalid provisioning acknowledgement receipt/);
  response = { ...boundReceipt, replayed: true };
  assert.equal(await acknowledgeProvisioned(store, client, change), true);
  assert.equal(await store.hasAcknowledgement(change), true);
  assert.equal(await acknowledgeProvisioned(store, client, change), false);
  assert.equal(acknowledgements, 3);
});

test("C3 reads the stable generation through reconciliation without a delivery ID", async (t) => {
  const client = protocol(t, "stable", "production", (url, init) => {
    if (url.pathname === "/platform/provisioning") {
      return {
        release_channel: "stable", applicable: true, nextCursor: null,
        items: [{ workspace_id: workspaceId, state: "provisioned", seq: 8 }],
      };
    }
    const body = JSON.parse(String(init?.body));
    assert.equal(Object.hasOwn(body, "delivery_id"), false);
    assert.equal(body.seq, 8);
    return boundReceipt;
  });
  const page = await client.list(null);
  assert.equal(page.nextCursor, null);
  assert.deepEqual(page.items, [{
    workspaceId, product: "vxtpl", seq: 8, status: "provisioned", type: "tenant.provisioned",
  }]);
  await client.acknowledge(page.items[0]!);
});

test("C3 retries the original acknowledgement after local persistence fails", async t => {
  const bodies: unknown[] = [];
  const client = protocol(t, "stable", "production", (url, init) => {
    assert.equal(url.pathname, "/provisioning/ack");
    bodies.push(JSON.parse(String(init?.body)));
    return { ...boundReceipt, replayed: bodies.length > 1 };
  });
  const store = new InMemoryProvisioningStore();
  await store.apply(change);
  const record = store.recordAcknowledgement.bind(store);
  let attempt = 0;
  t.mock.method(store, "recordAcknowledgement", async (...args: Parameters<typeof record>) => {
    if (++attempt === 1) throw Error("fixture write unavailable");
    return record(...args);
  });
  await assert.rejects(acknowledgeProvisioned(store, client, change), /fixture write unavailable/);
  assert.equal(await store.hasAcknowledgement(change), false);
  assert.equal(await acknowledgeProvisioned(store, client, change), true);
  assert.equal(await store.hasAcknowledgement(change), true);
  assert.deepEqual(bodies, [bodies[0], bodies[0]]);
  await store.apply({ ...change, deliveryId: "later", seq: 9, status: "deprovisioned", type: "tenant.deprovisioned" });
  assert.equal(await acknowledgeProvisioned(store, client, change), false);
  assert.equal((await store.instanceEvidence(workspaceId, change.product)).acknowledged, false);
});

test("C3 accepts non-stable diagnostics and rejects accidental commercial data", async (t) => {
  const diagnostic = {
    release_channel: "beta", applicable: false, reason: "commercial_lifecycle_stable_only",
    items: [] as unknown[], nextCursor: null,
  };
  const client = protocol(t, "beta", "beta", (url) => {
    assert.equal(url.pathname, "/platform/provisioning");
    return diagnostic;
  });
  assert.deepEqual(await client.list(null), { items: [], nextCursor: null });
  await assert.rejects(client.acknowledge(change), /current stable generation/);
  diagnostic.items.push({ workspace_id: workspaceId, seq: 8, state: "provisioned" });
  await assert.rejects(client.list(null), /Unexpected commercial provisioning data/);
});

test("C3 prevents a beta deployment from reading with a stable registration", async (t) => {
  const client = protocol(t, "stable", "beta", () => assert.fail("platform data must not be requested"));
  await assert.rejects(client.list(null), /Stable provisioning registration cannot be used on beta/);
});
