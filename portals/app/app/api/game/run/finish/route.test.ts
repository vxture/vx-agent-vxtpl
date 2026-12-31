import assert from "node:assert/strict";
import { test } from "node:test";
import { InMemoryGameStore, setGameStore } from "../../../../game/store";
import { POST } from "./route";

test("finish acknowledges the stored score when statistics fail and on matching retries", async (t) => {
  const env = process.env;
  process.env = { ...env, DEPLOY_STAGE: "dev", OIDC_RP_ENABLED: "off", VXTPL_IDENTITY_RUNTIME: "legacy" };
  t.after(() => { process.env = env; });
  const store = new InMemoryGameStore();
  setGameStore(store);
  t.after(() => setGameStore(null));

  const player = { workspaceId: "ws_local_dev", sub: "usr_local_dev", seed: "test" };
  const run = await store.createRun(player);
  const foreignRun = await store.createRun({ ...player, workspaceId: "another-workspace" });
  const finish = (scoreMs: number, runId = run.id) => POST(new Request("http://localhost/api/game/run/finish", {
    method: "POST",
    body: JSON.stringify({ runId, scoreMs }),
  }));

  const findBest = store.bestFinished.bind(store);
  const getRun = store.getRun.bind(store);
  const bothRead = Promise.withResolvers<void>();
  let startedReads = 0;
  t.mock.method(store, "getRun", async (id: string) => {
    const row = await getRun(id);
    if (row?.status !== "started" || id !== run.id) return row;
    const snapshot = { ...row };
    if (++startedReads === 2) bothRead.resolve();
    await bothRead.promise;
    return snapshot;
  });
  const save = t.mock.method(store, "finishRun");
  const best = t.mock.method(store, "bestFinished", async (workspaceId: string, sub: string, n: number, since?: Date) => {
    if (!since) throw new Error("all-time best unavailable");
    return findBest(workspaceId, sub, n, since);
  });
  const [first, retry] = await Promise.all([finish(1000), finish(1000)]);
  assert.equal(save.mock.callCount(), 2);
  const stored = await store.getRun(run.id);
  for (const response of [first, retry]) {
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), {
      outcome: "hit",
      scoreMs: 1000,
      isPersonalBest: false,
      seasonBest: { scoreMs: 1000, achievedAt: stored?.finishedAt?.toISOString() },
    });
  }
  assert.equal(stored?.status, "finished");

  best.mock.restore();
  const recovered = await finish(1000);
  assert.equal(recovered.status, 200);
  assert.equal((await recovered.json()).isPersonalBest, true);
  assert.equal((await finish(1001)).status, 409);
  assert.equal((await finish(1000, foreignRun.id)).status, 404);
  assert.equal(save.mock.callCount(), 2);
  assert.equal((await store.getRun(run.id))?.scoreMs, 1000);
  assert.equal((await store.getRun(run.id))?.finishedAt, stored?.finishedAt);
});
