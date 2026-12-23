import assert from "node:assert/strict";
import { test } from "node:test";
import { readOrganizationShortName } from "./scope-presentation";

const issuer = "https://accounts.example";
const read = () => readOrganizationShortName(issuer, "session-token", "org", "workspace");
const item = (organization: string, workspace: string, shortName: string, fullName = "Example Holdings") => ({
  tenant_id: organization, workspace: { id: workspace }, name: fullName, display_name: shortName,
});

test("the header uses only the verified current membership's separate short name", async t => {
  const fetch = t.mock.method(globalThis, "fetch", async (url: URL, init: RequestInit) => {
    assert.equal(url.origin, issuer);
    assert.equal(url.pathname, "/oidc/tenant-context/options");
    assert.equal(new Headers(init.headers).get("authorization"), "Bearer session-token");
    assert.equal(init.redirect, "error");
    const secondPage = url.searchParams.get("cursor") === "next";
    return Response.json({
      authorization: "membership_only",
      items: secondPage ? [item("org", "workspace", "Example")] :
        [item("other", "workspace", "Wrong tenant"), item("org", "other", "Wrong workspace")],
      nextCursor: secondPage ? null : "next",
    });
  });
  assert.equal(await read(), "Example");
  assert.equal(fetch.mock.callCount(), 2);
});

test("a full name returned as the display fallback stays out of the header trigger", async t => {
  t.mock.method(globalThis, "fetch", async () => Response.json({
    authorization: "membership_only",
    items: [item("org", "workspace", "Example Holdings")],
    nextCursor: null,
  }));
  assert.equal(await read(), null);
});
