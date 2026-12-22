import assert from "node:assert/strict";
import { test } from "node:test";
import { createRecoveringStartup } from "./bootstrap";

test("identity startup schedules a single retry after a transient failure and stops after recovery", async () => {
  const retries: (() => void)[] = [];
  let attempts = 0;
  const start = createRecoveringStartup(async () => ++attempts < 2 ? "unavailable" : "ready",
    retry => retries.push(retry));
  const pending = start();
  assert.equal(start(), pending);
  assert.equal(await pending, false);
  assert.equal(retries.length, 1);
  retries.shift()!();
  assert.equal(await start(), true);
  assert.equal(attempts, 2);
  assert.equal(retries.length, 0);
});

test("identity startup waits for deployment configuration when registration is incomplete", async () => {
  const start = createRecoveringStartup(async () => "unconfigured", () => assert.fail("Unexpected retry"));
  assert.equal(await start(), false);
});
