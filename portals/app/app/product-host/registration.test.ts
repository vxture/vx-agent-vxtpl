import { test } from "node:test";
import assert from "node:assert/strict";
import { createProductRegistrationSource } from "./registration";

import { registrationEnvironment } from "./registration.fixture";

test("registrations are isolated, immutable and do not serialize raw credentials", async () => {
  const env = registrationEnvironment(), source = createProductRegistrationSource("vxtpl", () => env);
  const c = source.read("customer"), w = source.read("workforce");
  assert.equal(c.status, "ready"); assert.equal(w.status, "ready"); if (c.status !== "ready" || w.status !== "ready") return;
  assert.notEqual(c.registration.namespace, w.registration.namespace);
  assert.ok(Object.isFrozen(w.registration));
  assert.ok(!JSON.stringify([c, w]).includes("test-credential"));
  assert.notEqual(await source.authorization(c.registration), await source.authorization(w.registration));
  assert.equal(source.current({ ...w.registration }), false);
  await assert.rejects(() => source.authorization({ ...w.registration }), /unavailable/);
});
test("credential rotation revokes only the corresponding plane even without a manual generation bump", async () => {
  const env = registrationEnvironment(), source = createProductRegistrationSource("vxtpl", () => env);
  const c = source.read("customer"), w = source.read("workforce"); if (c.status !== "ready" || w.status !== "ready") throw Error();
  env.WORKFORCE_OIDC_CLIENT_SECRET = "rotated-operator-test-credential";
  assert.equal(source.current(c.registration), true); assert.equal(source.current(w.registration), false);
  await assert.rejects(() => source.authorization(w.registration), /unavailable/);
});
test("missing operator registration never borrows customer credentials", () => {
  const env = registrationEnvironment(); delete env.WORKFORCE_OIDC_CLIENT_SECRET;
  const source = createProductRegistrationSource("vxtpl", () => env);
  assert.equal(source.read("workforce").status, "unconfigured"); assert.equal(source.read("customer").status, "ready");
});

test("secure deployments use separate host-only cookies and invalidate on generation or deployment changes", () => {
  const env = registrationEnvironment();
  Object.assign(env, { DEPLOY_STAGE: "production", NEXT_PUBLIC_APP_URL: "https://vxtpl.example", OIDC_REDIRECT_URI: "https://vxtpl.example/auth/callback", OIDC_POST_LOGOUT_REDIRECT_URI: "https://vxtpl.example/", WORKFORCE_OIDC_REDIRECT_URI: "https://vxtpl.example/operations/auth/callback", WORKFORCE_OIDC_POST_LOGOUT_REDIRECT_URI: "https://vxtpl.example/operations" });
  delete env.RP_SESSION_COOKIE_NAME; delete env.WORKFORCE_RP_SESSION_COOKIE_NAME;
  const source = createProductRegistrationSource("vxtpl", () => env), c = source.read("customer"), w = source.read("workforce");
  if (c.status !== "ready" || w.status !== "ready") throw Error("Valid secure registrations required");
  assert.equal(c.registration.cookieName, "__Host-vx_rp_session"); assert.equal(w.registration.cookieName, "__Host-vx_vxtpl_workforce");
  env.WORKFORCE_CONFIG_GENERATION = "2";
  assert.equal(source.current(c.registration), true); assert.equal(source.current(w.registration), false);
  env.VXTPL_DEPLOYMENT_ID = "other-deployment"; assert.equal(source.current(c.registration), false);
});
for (const key of ["WORKFORCE_OIDC_CLIENT_ID", "WORKFORCE_OIDC_CLIENT_SECRET", "WORKFORCE_RP_SESSION_COOKIE_NAME"] as const) test("rejects shared plane field " + key, () => {
  const env = registrationEnvironment(); env[key] = env[key.replace("WORKFORCE_", "")];
  assert.equal(createProductRegistrationSource("vxtpl", () => env).read("workforce").status, "invalid");
});
test("registration rejects foreign callbacks, mixed logout plane, insecure deployed origin and invalid generations", () => {
  for (const changed of [{ WORKFORCE_OIDC_REDIRECT_URI: "https://other.example/operations/auth/callback" }, { WORKFORCE_OIDC_POST_LOGOUT_REDIRECT_URI: "http://127.0.0.1:4000/home" }, { WORKFORCE_CONFIG_GENERATION: "0" }, { DEPLOY_STAGE: "production" }, { WORKFORCE_PRODUCT_ID: "not-a-uuid" }]) {
    const env = { ...registrationEnvironment(), ...changed };
    assert.equal(createProductRegistrationSource("vxtpl", () => env).read("workforce").status, "invalid");
  }
});
