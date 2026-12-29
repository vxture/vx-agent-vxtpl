import { createHash } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import type { SessionSnapshot } from "@vxturestudio/app-framework/contracts";
import { getOidcConfig } from "../lib/config";
import { displayNameFor, workspaceLabelFor } from "../lib/display";
import { readRealNameVerification } from "../lib/oidc";
import { readOrganizationShortName } from "../lib/scope-presentation";
import { getAuthContext } from "../lib/session";
import { customerIdentity } from "../../product-host/runtime";

// GET /auth/session (080-rp section 2.2): read the cookie, resolve the RP session
// (silent-refreshing a near-expiry access token), return the bootstrap claims.
// Never returns tokens to the browser. Anonymous is a 200 with authenticated:false.
// Display fields follow the verified access-token scope.
export const dynamic = "force-dynamic";
const noStore = { headers: { "cache-control": "no-store" } };

function snapshotLabel(value: string | null | undefined): string | null {
  return value?.replace(/[\u0000-\u001f]+/g, " ").trim().slice(0, 256).trim() || null;
}

export async function GET(): Promise<Response> {
  const cfg = getOidcConfig();
  let cookieName: string;
  try {
    cookieName = customerIdentity.cookieName() ?? cfg.cookieName;
  } catch {
    return NextResponse.json({ reason: "session_unavailable" }, { ...noStore, status: 503 });
  }
  const jar = await cookies();
  const rpsid = jar.get(cookieName)?.value;
  if (!rpsid) return NextResponse.json({ authenticated: false }, noStore);

  let ctx;
  try {
    ctx = await getAuthContext(cfg, rpsid);
  } catch {
    return NextResponse.json({ reason: "session_unavailable" }, { status: 503, headers: { "cache-control": "no-store" } });
  }
  if (!ctx) return NextResponse.json({ authenticated: false }, noStore);

  // account_status gate (080-rp section 2.6): non-active is treated as no session.
  if (ctx.user.accountStatus && ctx.user.accountStatus !== "active") {
    return NextResponse.json({ authenticated: false, reason: "account_inactive" }, noStore);
  }
  const { activeOrg, activeWorkspace, sub } = ctx.user;
  const [shortName, realNameVerified] = await Promise.all([
    activeOrg && activeWorkspace
      ? readOrganizationShortName(cfg.issuer, ctx.accessToken, activeOrg, activeWorkspace)
      : null,
    readRealNameVerification(cfg, ctx.accessToken, sub),
  ]);
  const user = { ...ctx.user, ...ctx.profile, realNameVerified };
  const shellSnapshot = {
    schemaVersion: 1,
    plane: "customer",
    status: "authenticated",
    // A signed-in account can have no active workspace. Keep its display
    // scope opaque without treating it as a workspace membership.
    scopeKey: ctx.scopeKey ?? createHash("sha256").update(`shell-session:${rpsid}`).digest("base64url"),
    person: { displayName: snapshotLabel(displayNameFor(user)) ?? "已登录" },
    workspace: user.activeWorkspace ? {
      organizationName: snapshotLabel(user.activeOrgName),
      organizationShortName: snapshotLabel(shortName),
      workspaceName: snapshotLabel(workspaceLabelFor(user)),
    } : null,
  } satisfies SessionSnapshot;
  return NextResponse.json({ authenticated: true, user, shellSnapshot }, noStore);
}
