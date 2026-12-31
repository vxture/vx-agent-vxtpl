import assert from "node:assert/strict";
import test from "node:test";
import { loginServerTiming } from "./server-timing";

test("login timing reports only phase durations and retains existing response headers", async () => {
  const timing = loginServerTiming();
  const secret = "test-only-code";
  assert.equal(await timing.measure("state-read", async () => secret), secret);
  await assert.rejects(timing.measure("code-exchange", async () => { throw Error(secret); }));

  const response = new Response(null, { status: 303, headers: { "cache-control": "no-store" } });
  timing.apply(response);

  assert.equal(response.status, 303);
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.match(response.headers.get("server-timing") ?? "",
    /^state-read;dur=\d+, code-exchange;dur=\d+, vxtpl-auth;dur=\d+$/);
});
