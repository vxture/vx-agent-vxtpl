import assert from "node:assert/strict";

export async function verifyPostgresStore({ connect, createAiScopeStore, createAiServer, contracts }) {
  const checks = [];
  const passed = name => checks.push({ name, passed: true });
  const firstConnection = connect();
  const primaryStore = createAiScopeStore(firstConnection);
  const secondaryStore = createAiScopeStore(connect());
  const key = "ai:" + "a".repeat(64);
  const missing = "ai:" + "b".repeat(64);
  assert.equal(await primaryStore.load(missing), null);
  for (const revision of [0, 1]) {
    const writes = await Promise.all([
      primaryStore.compareExchange(key, revision, "first"),
      secondaryStore.compareExchange(key, revision, "second"),
    ]);
    assert.deepEqual(writes.sort(), [false, true]);
    assert.equal((await primaryStore.load(key)).version, revision + 1);
  }
  assert.equal(await secondaryStore.compareExchange(key, 1, "stale"), false);
  assert.equal(await primaryStore.load(missing), null);
  await assert.rejects(primaryStore.load("customer"));
  await assert.rejects(primaryStore.compareExchange(key, Number.MAX_SAFE_INTEGER, "unreachable"));
  passed("concurrent initial and versioned CAS, stale updates and invalid records");

  const scope = { productId: "vxtpl", deploymentId: "fixture", plane: "customer", key: "workspace-fixture", generation: 1 };
  const actor = { principal: "fixture-user", scope };
  const { createDraft, editDraft, prepareSubmission } = contracts;
  const command = (text, intent) => prepareSubmission(editDraft(createDraft(scope), text), intent).command;
  const original = command("Review today's progress", "intent-fixture");
  let permitted = true;
  let loseResponse = false;
  let executions = 0;
  const audits = [];
  const create = store => createAiServer({ productId: scope.productId, deploymentId: scope.deploymentId, namespace: "vt05" }, {
    store,
    authorize: async () => permitted,
    audit: async (_actor, entry) => { audits.push(entry.operation); },
    execute: async context => {
      executions++;
      if (loseResponse) throw Error("Simulated lost upstream response");
      await context.emit({ type: "message.upsert", payload: { id: "answer", revision: 1,
        role: "assistant", state: "complete", text: "Fixture reply" } });
      await context.emit({ type: "run.status", payload: { status: "succeeded" } });
    },
  });
  const primary = create(primaryStore);
  const secondary = create(secondaryStore);
  const first = await primary.submit(actor, original);
  assert.deepEqual(await secondary.submit(actor, original), first);
  assert.equal((await primary.snapshot(actor, first.snapshot.runId)).status, "queued");
  permitted = false;
  await assert.rejects(secondary.executeNext(actor), /denied/);
  assert.equal(executions, 0);
  permitted = true;
  const attempts = await Promise.allSettled([primary.executeNext(actor), secondary.executeNext(actor)]);
  assert.equal(attempts.filter(result => result.status === "fulfilled" && result.value).length, 1);
  for (const result of attempts) {
    if (result.status === "rejected") assert.equal(result.reason?.code, "conflict");
  }
  assert.equal(executions, 1);
  passed("duplicate intent, one execution and authorization checked before dispatch");

  await firstConnection.$disconnect();
  const restored = create(createAiScopeStore(connect()));
  const snapshot = await restored.snapshot(actor, first.snapshot.runId);
  assert.equal(snapshot.status, "succeeded");
  assert.equal(snapshot.messages.at(-1).text, "Fixture reply");
  assert.equal((await restored.reconcileSubmission(actor, original)).receipt.outcome, "committed");
  for (const other of [
    { ...actor, principal: "other-user" }, { ...actor, scope: { ...scope, key: "other-workspace" } },
    { ...actor, scope: { ...scope, generation: 2 } }, { ...actor, scope: { ...scope, plane: "workforce" } },
  ]) {
    await assert.rejects(restored.snapshot(other, first.snapshot.runId), /not-found/);
  }
  passed("snapshot and receipt across connections with actor, workspace, generation and plane isolation");

  const pending = await restored.submit(actor, command("Try a second task", "intent-uncertain"));
  loseResponse = true;
  await secondary.executeNext(actor);
  assert.equal((await restored.snapshot(actor, pending.snapshot.runId)).status, "outcome-unknown");
  assert.equal(await restored.executeNext(actor), false);
  assert.equal(executions, 2);
  assert.ok(audits.length > 0);
  passed("ambiguous upstream result retained without replay");
  return checks;
}
