import assert from "node:assert/strict";
import { test } from "node:test";
import { registrationEnvironment } from "../../portals/app/app/product-host/registration.fixture";
import { inspectIdentityConfiguration } from "./identity-preflight.mts";

test("empty environment reports both registrations pending and preserves legacy mode", () => {
  assert.deepEqual(inspectIdentityConfiguration({}), {
    registrations: { customer: "unconfigured", workforce: "unconfigured" },
    customerMode: "legacy",
    redis: "unconfigured",
  });
});

test("reports configured planes without serializing credential or connection values", () => {
  const env = { ...registrationEnvironment(), VXTPL_IDENTITY_RUNTIME: "registered", REDIS_URL: "rediss://local:example@redis.example/1" };
  const report = inspectIdentityConfiguration(env);
  assert.deepEqual(report, {
    registrations: { customer: "ready", workforce: "ready" },
    customerMode: "registered",
    redis: "configured",
  });
  const output = JSON.stringify(report);
  assert.ok(!output.includes(env.REDIS_URL));
  assert.ok(!output.includes(env.OIDC_CLIENT_SECRET!));
  assert.ok(!output.includes(env.WORKFORCE_OIDC_CLIENT_SECRET!));
});

test("invalid customer mode and separate workforce misconfiguration remain visible", () => {
  const env = registrationEnvironment();
  assert.deepEqual(inspectIdentityConfiguration({
    ...env,
    WORKFORCE_OIDC_CLIENT_ID: env.OIDC_CLIENT_ID,
    VXTPL_IDENTITY_RUNTIME: "register",
    REDIS_URL: "https://redis.example",
  }), {
    registrations: { customer: "ready", workforce: "invalid" },
    customerMode: "invalid",
    redis: "invalid",
  });
});

test("reports invalid database and credential syntax without creating a connection", () => {
  for (const redis of ["redis://host/-1", "redis://host/1/2", "redis://u:%xx@host", "redis://u@host", "redis://host?db=3"]) {
    assert.equal(inspectIdentityConfiguration({ REDIS_URL: redis }).redis, "invalid");
  }
});
