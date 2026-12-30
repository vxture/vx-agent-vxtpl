import assert from "node:assert/strict";
import { test } from "node:test";
import { buildStatus, statusMode } from "./status";

test("status exposes only public build identity and simple dependency state", () => {
  const status = buildStatus({
    DATABASE_URL: "postgresql://sensitive-user:fixture-password@db.internal/fixture-db",
    REDIS_URL: "redis://redis.internal",
    ATLAS_API_URL: "https://atlas.internal",
    OIDC_CLIENT_SECRET: "fixture-client-secret",
  }, "fixture-time", true, false);
  assert.deepEqual(status.data, { database: { reachable: true }, redis: { reachable: false } });
  assert.deepEqual(status.chat, { atlasApiConfigured: true });
  assert.deepEqual(status.capability, { runosApiConfigured: false });
  assert.equal(status.identity.time, "fixture-time");
  assert.doesNotMatch(JSON.stringify(status), /internal|fixture-password|fixture-client-secret|sensitive-user|fixture-db/);
});

test("status modes preserve default, disabled and authenticated behavior", () => {
  assert.equal(statusMode({}), "public");
  assert.equal(statusMode({ STATUS_PAGE: "off" }), "off");
  assert.equal(statusMode({ STATUS_PAGE: "AUTHED" }), "authed");
  assert.equal(statusMode({ STATUS_PAGE: "invalid" }), "public");
});
