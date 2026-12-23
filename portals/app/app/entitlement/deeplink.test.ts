import { test } from "node:test";
import assert from "node:assert/strict";
import { manageSubscriptionUrl, subscribeUrl, workspaceSelectionUrl } from "./deeplink";

test("conversion starts on website pricing with the product as its only parameter", () => {
  const u = new URL(subscribeUrl());
  assert.equal(u.pathname, "/pricing");
  assert.deepEqual([...u.searchParams.keys()], ["product"]);
  assert.ok(u.searchParams.get("product"));
});

test("renewal and upgrade retain the console intent and product context", () => {
  const renew = new URL(manageSubscriptionUrl("renew"));
  assert.equal(renew.pathname, "/subscribe");
  assert.equal(renew.searchParams.get("product"), new URL(subscribeUrl()).searchParams.get("product"));
  assert.deepEqual([...renew.searchParams.keys()], ["product", "intent"]);
  assert.equal(renew.searchParams.get("intent"), "renew");
  const upgrade = new URL(manageSubscriptionUrl("upgrade", "starter"));
  assert.equal(upgrade.searchParams.get("intent"), "upgrade");
  assert.equal(upgrade.searchParams.get("target_tier"), "starter");
  assert.equal(new URL(workspaceSelectionUrl()).pathname, "/workspaces");
});
