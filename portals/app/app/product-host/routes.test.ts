import { test } from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";
import { middleware } from "../../middleware";
import { GET as access } from "../api/operations/access/route";
import { GET as apiGet, POST as apiPost } from "../api/operations/[...action]/route";
import { GET as authGet, POST as authPost } from "../operations/auth/[...action]/route";
import { GET as customerLogin } from "../auth/login/route";
import { GET as customerCallback } from "../auth/callback/route";
import { POST as customerLogout } from "../auth/logout/route";
import { POST as customerBackchannel } from "../auth/backchannel-logout/route";
import { GET as customerEvents } from "../auth/events/route";
import { GET as customerSession } from "../auth/session/route";
import { GET as customerAccess } from "../api/access/route";

test("all mounted operations BFF/auth routes fail closed without a runtime", async () => {
  for (const [handler, path, method] of [
    [access, "/api/operations/access", "GET"], [apiGet, "/api/operations/resources", "GET"],
    [apiPost, "/api/operations/members/mutate", "POST"], [authGet, "/operations/auth/login", "GET"],
    [authGet, "/operations/auth/callback", "GET"], [authPost, "/operations/auth/logout", "POST"],
  ] as const) {
    const response = await handler(new Request("http://127.0.0.1:4000" + path, { method, headers: { cookie: "vx_rp_session=customer-owner" } }));
    assert.equal(response.status, 503); assert.equal(response.headers.get("cache-control"), "no-store");
    assert.equal(response.headers.get("set-cookie"), null);
    assert.equal((await response.json()).plane, "workforce");
  }
});

test("operations navigation never passes through customer silent SSO or cookie gating", () => {
  const previous = process.env.OIDC_RP_ENABLED;
  try {
    process.env.OIDC_RP_ENABLED = "on";
    for (const path of ["/operations", "/operations/auth/login", "/operations/auth/callback"]) {
      const response = middleware(new NextRequest("http://127.0.0.1:4000" + path));
      assert.equal(response.headers.get("location"), null); assert.equal(response.headers.get("x-middleware-next"), "1");
    }
    const customer = middleware(new NextRequest("http://127.0.0.1:4000/home"));
    assert.equal(new URL(customer.headers.get("location")!).pathname, "/gate");
  } finally { if (previous === undefined) delete process.env.OIDC_RP_ENABLED; else process.env.OIDC_RP_ENABLED = previous; }
});

test("actual customer routes and business gate fail closed when selected registered runtime is absent", async () => {
  const previous = process.env.VXTPL_IDENTITY_RUNTIME;
  try {
    process.env.VXTPL_IDENTITY_RUNTIME = "registered";
    for (const [handler, path, method] of [[customerLogin, "/auth/login", "GET"], [customerCallback, "/auth/callback", "GET"], [customerLogout, "/auth/logout", "POST"], [customerBackchannel, "/auth/backchannel-logout", "POST"], [customerEvents, "/auth/events", "GET"]] as const) {
      const response = await handler(new Request("http://127.0.0.1:4000" + path, { method, headers: { cookie: "vx_rp_session=old-owner" } }));
      assert.equal(response.status, 503); assert.equal(response.headers.get("cache-control"), "no-store");
    }
    assert.equal((await customerSession()).status, 503); assert.equal((await customerAccess()).status, 503);
  } finally { if (previous === undefined) delete process.env.VXTPL_IDENTITY_RUNTIME; else process.env.VXTPL_IDENTITY_RUNTIME = previous; }
});
