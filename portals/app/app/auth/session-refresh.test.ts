import assert from "node:assert/strict";
import { test } from "node:test";
import { createSessionRefresh } from "./session-refresh";

test("revocation cancels session reads and a late response cannot restore identity", async () => {
  const refresh = createSessionRefresh();
  const staleSession = Promise.withResolvers<string>();
  let state = "authenticated";
  const read = refresh.read(signal => {
    signal.addEventListener("abort", () => { state = "revoked"; }, { once: true });
    return staleSession.promise;
  }, value => { state = value; }, assert.fail);
  refresh.cancel();
  staleSession.resolve("authenticated");
  await read;
  assert.equal(state, "revoked");
});

test("a new workspace read survives both a late error and a concurrent refresh", async () => {
  const refresh = createSessionRefresh();
  const oldScope = Promise.withResolvers<string>();
  const newScope = Promise.withResolvers<string>();
  const results: string[] = [];
  const apply = (value: string) => { results.push(value); };
  const original = refresh.read(() => oldScope.promise, apply, assert.fail);
  refresh.cancel();
  const replacement = refresh.read(() => newScope.promise, apply, assert.fail);
  oldScope.reject(Error("Old workspace unavailable"));
  await original;
  await refresh.read(() => assert.fail("The active workspace read must not be duplicated"), apply, assert.fail);
  newScope.resolve("new workspace");
  await replacement;
  assert.deepEqual(results, ["new workspace"]);

  await refresh.read(() => Promise.resolve("refreshed workspace"), apply, assert.fail);
  assert.deepEqual(results, ["new workspace", "refreshed workspace"]);
});
