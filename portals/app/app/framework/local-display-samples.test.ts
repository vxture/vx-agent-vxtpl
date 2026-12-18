/**
 * Display-only fixture boundaries and navigation consistency.
 * @package @vxtpl/app
 * @layer Presentation
 * @category Tests
 * @author AI-Generated
 * @date 2026-11-30
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import { displayWorkItems, displayWorkResult, localDisplayAllowed, sampleMode } from "./local-display-samples";

test("display samples require local development and stay outside acceptance fixtures", () => {
  assert.equal(localDisplayAllowed({ NODE_ENV: "development" }), true);
  for (const DEPLOY_STAGE of ["production", "beta", "unknown"]) assert.equal(localDisplayAllowed({ NODE_ENV: "development", DEPLOY_STAGE }), false);
  for (const NODE_ENV of ["production", "test", undefined]) assert.equal(localDisplayAllowed({ NODE_ENV }), false);
  assert.equal(localDisplayAllowed({ NODE_ENV: "development", VXTPL_DESIGN_CHECK: "1" }), false);
});

test("sample pagination preserves stable detail IDs and never creates extra records", () => {
  const first = displayWorkResult("full", 12);
  const next = displayWorkResult("full", 12, 12);
  assert.equal(first.status, "ready"); assert.equal(next.status, "ready");
  if (first.status !== "ready" || next.status !== "ready") return;
  assert.equal(first.items.length, 12); assert.equal(first.more, true);
  assert.equal(next.items.length, 4); assert.equal(next.more, false);
  assert.equal(new Set([...first.items, ...next.items].map(item => item.id)).size, 16);
  assert.ok(first.items.every(item => displayWorkItems().some(record => record.id === item.id)));
});

test("display scenarios retain empty, restricted and unavailable states", () => {
  assert.deepEqual(displayWorkResult("empty", 6), { status: "ready", items: [], more: false });
  assert.deepEqual(displayWorkResult("locked", 6), { status: "locked" });
  assert.deepEqual(displayWorkResult("unavailable", 6), { status: "unavailable" });
  assert.equal(sampleMode("arbitrary"), undefined);
  assert.equal(sampleMode("live"), "live");
});
