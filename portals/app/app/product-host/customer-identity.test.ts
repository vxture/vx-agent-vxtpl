import { test } from "node:test";
import assert from "node:assert/strict";
import { createProductRegistrationSource } from "./registration";
import { createProductPlaneHost } from "./plane-host";
import { createCustomerIdentity } from "./customer-identity";
import { registrationEnvironment } from "./registration.fixture";

function fixture() {
  const env = registrationEnvironment(), source = createProductRegistrationSource("vxtpl", () => env), host = createProductPlaneHost(source);
  let mode: string | undefined = "registered";
  const identity = createCustomerIdentity({ source, host, mode: () => mode });
  return { env, source, host, identity, mode: (value: string | undefined) => { mode = value; } };
}
test("explicit registered customer never falls back to legacy when runtime/configuration is absent", async () => {
  const f = fixture();
  for (const path of ["/auth/login", "/auth/callback", "/auth/logout", "/auth/events", "/auth/backchannel-logout"]) {
    const response = await f.identity.route(new Request("http://127.0.0.1:4000" + path));
    assert.equal(response?.status, 503); assert.equal(response?.headers.get("cache-control"), "no-store");
  }
  assert.throws(() => f.identity.cookieName()); await assert.rejects(f.identity.context("old-customer-session"));
  f.mode("legacy"); assert.equal(await f.identity.context("old-customer-session"), undefined);
  assert.equal(await f.identity.route(new Request("http://127.0.0.1:4000/auth/login")), null);
  f.mode("typo"); assert.equal((await f.identity.route(new Request("http://127.0.0.1:4000/auth/login")))?.status, 503);
  assert.throws(() => f.identity.cookieName());
});
test("registered customer projects only verified server claims and keeps tokens server side", async () => {
  const f = fixture(), read = f.source.read("customer"); if (read.status !== "ready") throw Error();
  const id = "a".repeat(43); let forged = false;
  const release = f.host.mount(read.registration, { owns: () => true, dispose() {}, async handleMounted() { return new Response(null, { status: 204 }); }, async serverContext(request) {
    assert.equal(request.headers.get("cookie"), "customer_session=" + id);
    return { id, session: { subject: forged ? "opr_11111111-1111-4111-8111-111111111111" : "usr_fixture", accessToken: "server-only-access", idToken: "server-only-id", sid: "fixture" }, claims: { sub: forged ? "opr_11111111-1111-4111-8111-111111111111" : "usr_fixture", active_org: "org_fixture", active_workspace: "ws_fixture", roles: ["workspace:owner"], account_status: "active", name: "Fixture" } };
  } });
  assert.equal(f.identity.cookieName(), "customer_session");
  const context = await f.identity.context(id); assert.equal(context?.user.sub, "usr_fixture"); assert.equal(context?.profile.displayName, "Fixture"); assert.ok(context?.scopeKey);
  assert.ok(!JSON.stringify(context?.user).includes("server-only"));
  forged = true; await assert.rejects(f.identity.context(id));
  f.env.CONFIG_GENERATION = "2"; assert.throws(() => f.identity.cookieName()); await assert.rejects(f.identity.context(id));
  release();
});
test("late registered customer context is discarded after credential rotation", async () => {
  const f = fixture(), read = f.source.read("customer"); if (read.status !== "ready") throw Error();
  f.host.mount(read.registration, { owns: () => true, dispose() {}, async handleMounted() { return new Response(); }, async serverContext() { f.env.OIDC_CLIENT_SECRET = "rotated-test-credential"; return null; } });
  await assert.rejects(f.identity.context("a".repeat(43)), /changed/);
});
