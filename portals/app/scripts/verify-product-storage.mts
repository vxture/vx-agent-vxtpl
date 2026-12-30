import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import type { AiActor } from "@vxturestudio/ai-framework-server";
import { PrismaGameStore } from "../app/game/prisma-store";
import { getPrismaClient } from "../app/lib/db";
import { assistantAttachmentOwner, loadAiAttachments, saveAiAttachments } from "../app/product-host/ai-attachments";

const serviceUrl = new URL(process.env.DATABASE_URL ?? "");
const adminUrl = new URL(process.env.TEST_ADMIN_DATABASE_URL ?? "");
for (const url of [serviceUrl, adminUrl]) {
  assert.equal(url.protocol, "postgresql:");
  assert.equal(url.hostname, "127.0.0.1");
  assert.equal(url.password, "fixture-only");
}
assert.equal(serviceUrl.username, "vxtpl_svc");
assert.equal(adminUrl.username, "postgres");
assert.equal(serviceUrl.host + serviceUrl.pathname, adminUrl.host + adminUrl.pathname);

test("PostgreSQL admits only the last available run and keeps the first settlement", async () => {
  const store = new PrismaGameStore();
  const player = { workspaceId: randomUUID(), sub: "fixture", seed: "fixture" };
  const admitted = await Promise.all(Array.from({ length: 8 }, () => store.startRun(player, 1)));
  const [run] = admitted.flatMap(result => result.run ? [result.run] : []);
  assert.ok(run);
  assert.equal(admitted.filter(result => result.run).length, 1);
  assert.ok(admitted.every(result => result.usedToday === 1));
  const owner = { id: run.id, workspaceId: player.workspaceId, sub: player.sub };
  const patch = { outcome: "hit" as const, scoreMs: 12, finishedAt: new Date() };
  assert.equal(await store.finishRun({ ...owner, sub: "other" }, patch), false);
  const settlements = await Promise.all([12, 30, 50].map(scoreMs => store.finishRun(owner, { ...patch, scoreMs })));
  assert.equal(settlements.filter(Boolean).length, 1);
  assert.equal((await store.getRun(run.id))?.scoreMs, [12, 30, 50][settlements.indexOf(true)]);
  assert.ok((await store.startRun(player, -1)).run);
});

test("PostgreSQL attachment reads and expiry cleanup respect ownership and retain fresh files", async () => {
  const { Client } = await import("pg");
  const admin = new Client({ connectionString: adminUrl.href });
  await admin.connect();
  try {
    const db = await getPrismaClient();
    const actor: AiActor = { principal: randomUUID(), scope: {
      productId: "vxtpl", deploymentId: "fixture", plane: "customer", key: "fixture", generation: 1,
    } };
    const upload = (name: string) => saveAiAttachments(db, actor, [{
      id: randomUUID(), name, mediaType: "text/plain", bytes: 1, content: "x",
    }]);
    const fresh = await upload("fresh.txt");
    const expired = await upload("expired.txt");
    await admin.query("UPDATE vxtpl_ai.attachment SET expires_at = now() - interval '1 minute' WHERE id = $1", [expired[0].id]);
    assert.equal(await loadAiAttachments(db, actor, expired), null);
    assert.equal(await loadAiAttachments(db, { ...actor, principal: randomUUID() }, fresh), null);
    await upload("new.txt");
    assert.deepEqual(await loadAiAttachments(db, actor, fresh), [{ name: "fresh.txt", text: "x" }]);
    assert.equal(await db.aiAttachment.count({ where: { ownerKey: assistantAttachmentOwner(actor) } }), 2);
    const { rows } = await admin.query("SELECT has_table_privilege('vxtpl_svc', 'vxtpl_ai.attachment', 'DELETE') AS allowed");
    assert.equal(rows[0].allowed, false);
  } finally {
    await admin.end();
  }
});
