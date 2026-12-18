import { test } from "node:test";
import assert from "node:assert/strict";
import { entryActionsFor, entryStatusFor, verifiedAccessHref } from "./entry-policy";
import type { AccessState } from "./types";

const retry = { labels: ["重新检查", "Check again"] as const, onClick: () => {} };
test("subscription presentation distinguishes owner, member, renewal and seat requirement", () => {
  const state = (owner: boolean, cta = "subscribe", seatRequired = false) => ({ status: "authenticated", user: { isWorkspaceOwner: owner }, gates: { cta, seatRequired } }) as AccessState;
  assert.equal(entryStatusFor(state(true)), "subscription");
  assert.equal(entryStatusFor(state(false)), "subscription-member");
  assert.equal(entryStatusFor(state(true, "pay")), "renew");
  assert.equal(entryStatusFor(state(false, "renew")), "renew-member");
  assert.equal(entryStatusFor(state(true, "subscribe", true)), "seat-required");
  assert.equal(verifiedAccessHref(state(false)), undefined);
  assert.equal(verifiedAccessHref(), undefined);
  assert.ok(verifiedAccessHref(state(true))?.startsWith("https://"));
});
test("full gate and recovery share legal actions without fake billing authority", () => {
  assert.deepEqual(entryActionsFor("subscription-member", retry, "/gate"), [retry]);
  assert.deepEqual(entryActionsFor("renew-member", retry, "/gate"), [retry]);
  assert.deepEqual(entryActionsFor("checking", retry, "/gate"), []);
  assert.equal(entryActionsFor("subscription", retry, "/gate")[0].labels[0], "前往开通");
  assert.equal(entryActionsFor("workspace", retry, "/gate")[0].labels[0], "选择工作空间");
});
