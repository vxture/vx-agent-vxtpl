import assert from "node:assert/strict";
import { test } from "node:test";
import { makeEntitlement } from "../entitlement/resolver";
import { readGameContext } from "./read-context";
import { InMemoryGameStore, setGameStore } from "./store";

test("challenge summary starts both scoped score reads while quota is pending", async (t) => {
  const now = new Date("2026-08-31T12:00:00Z");
  t.mock.timers.enable({ apis: ["Date"], now });
  const store = new InMemoryGameStore();
  setGameStore(store);
  t.after(() => setGameStore(null));

  const player = { workspaceId: "workspace-a", sub: "player-a" };
  const previousSeason = new Date("2026-06-30T12:00:00Z");
  for (const [owner, time, scoreMs] of [
    [player, previousSeason, 19_000],
    [player, now, 12_000],
    [{ ...player, sub: "player-b" }, now, 20_000],
    [{ ...player, workspaceId: "workspace-b" }, now, 20_000],
  ] as const) {
    const run = await store.createRun({ ...owner, startedAt: time, seed: "test" });
    await store.finishRun({ id: run.id, ...owner }, { outcome: "hit", scoreMs, finishedAt: time });
  }

  const quota = Promise.withResolvers<number>();
  const count = t.mock.method(store, "countStartedSince", () => quota.promise);
  const best = t.mock.method(store, "bestFinished");
  const result = readGameContext({
    ...player,
    entitlement: makeEntitlement(player.workspaceId, "vxtpl", { tier: "pro", status: "active" }),
  });
  quota.resolve(1);

  assert.deepEqual(count.mock.calls.map(({ arguments: args }) => args), [
    [player.workspaceId, player.sub, new Date("2026-08-31T00:00:00Z")],
  ]);
  assert.deepEqual(best.mock.calls.map(({ arguments: args }) => args), [
    [player.workspaceId, player.sub, 1],
    [player.workspaceId, player.sub, 1, new Date("2026-07-01T00:00:00Z")],
  ]);

  const summary = await result;
  assert.equal(summary.quota.usedToday, 1);
  assert.equal(summary.quota.resetsAt, "2026-09-01T00:00:00.000Z");
  assert.deepEqual(summary.best, { scoreMs: 19_000, achievedAt: previousSeason.toISOString() });
  assert.deepEqual(summary.seasonBest, { scoreMs: 12_000, achievedAt: now.toISOString() });
});
