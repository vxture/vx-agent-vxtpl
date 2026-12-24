import { customerIdentity } from "../../product-host/runtime";
import { NextResponse } from "next/server";
import { SESSION_NAVIGATION_MEDIA } from "@vxturestudio/app-framework/contracts";
import { getOidcConfig } from "../lib/config";
import { authBindingCookieName, sessionCookieOptions } from "../lib/cookie";
import { makePkce, randomToken } from "../lib/pkce";
import { acceptsBrowserOrigin } from "../lib/request-origin";
import { safeReturnTo } from "../lib/return-to";
import { AUTH_STATE_TTL, getSession, putAuthState } from "../lib/session-store";
import { tenantScopeOidc } from "../lib/tenant-scope";
import { readWorkspaceSession } from "../lib/workspace-session";

export const dynamic = "force-dynamic";
const scopeId = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const noStore = { "cache-control": "no-store" };

function navigate(request: Request, location: string) {
  return request.headers.get("accept") === SESSION_NAVIGATION_MEDIA
    ? NextResponse.json({ location }, { headers: { ...noStore, "content-type": SESSION_NAVIGATION_MEDIA } })
    : new NextResponse(null, { status: 303, headers: { ...noStore, location } });
}

export async function POST(request: Request): Promise<Response> {
  const registered = await customerIdentity.route(request);
  if (registered) return registered;
  const reject = (status: number) => new Response(null, { status, headers: noStore });
  const cfg = getOidcConfig();
  const origin = request.headers.get("origin");
  if ((!origin && request.headers.get("sec-fetch-site") !== "same-origin") || !acceptsBrowserOrigin(request, cfg.appOrigin)) return reject(403);
  if (new URL(request.url).search) return reject(400);
  if (request.headers.get("content-type")?.split(";")[0].trim() !== "application/x-www-form-urlencoded") return reject(415);
  const reader = request.body?.getReader();
  if (!reader) return reject(400);
  let body = "";
  let size = 0;
  const decoder = new TextDecoder();
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 2048) {
        await reader.cancel();
        return reject(413);
      }
      body += decoder.decode(value, { stream: true });
    }
    body += decoder.decode();
  } catch {
    return reject(400);
  }
  const params = new URLSearchParams(body);
  const organizationId = params.get("organizationId") ?? "";
  const workspaceId = params.get("workspaceId") ?? "";
  if (!scopeId.test(organizationId) || !scopeId.test(workspaceId) ||
      [...params.keys()].some(key => !["organizationId", "workspaceId", "returnTo"].includes(key) || params.getAll(key).length !== 1)) return reject(400);
  const session = await readWorkspaceSession();
  if (session.status !== "ready") return reject(session.status === "unavailable" || session.status === "unconfigured" ? 503 : 401);
  const returnTo = safeReturnTo(params.get("returnTo"));
  try {
    const oidc = await tenantScopeOidc(cfg);
    const choices = await oidc.customerScopeChoices(session.accessToken);
    if (!choices.some(choice => choice.organizationId === organizationId && choice.workspaceId === workspaceId)) return reject(403);
    const current = await getSession(cfg.clientId, session.sessionId);
    if (current?.accessToken !== session.accessToken || current.sub !== session.sub || !current.sid) return reject(409);
    if (session.user.activeOrg === organizationId && session.workspaceId === workspaceId) return navigate(request, returnTo);
    const { verifier, challenge } = makePkce();
    const state = randomToken(), nonce = randomToken(), browserBinding = randomToken();
    const location = await oidc.authorize({ state, nonce, challenge, prompt: "none", scopeHint: { organizationId, workspaceId } });
    await putAuthState(cfg.clientId, state, { verifier, nonce, browserBinding, returnTo, scopeSwitch: {
      organizationId, workspaceId, subject: session.sub, sid: current.sid, previousId: session.sessionId,
    } });
    const res = navigate(request, location);
    res.cookies.set(authBindingCookieName(cfg, state), browserBinding, { ...sessionCookieOptions(cfg), maxAge: AUTH_STATE_TTL });
    return res;
  } catch {
    return reject(503);
  }
}
