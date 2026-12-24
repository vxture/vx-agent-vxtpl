import { customerIdentity } from "../../../product-host/runtime";
import { getOidcConfig } from "../../../auth/lib/config";
import { getSession } from "../../../auth/lib/session-store";
import { tenantScopeOidc } from "../../../auth/lib/tenant-scope";
import { readWorkspaceSession } from "../../../auth/lib/workspace-session";

export const dynamic = "force-dynamic";

export async function GET(request: Request): Promise<Response> {
  const registered = await customerIdentity.route(request);
  if (registered) return registered;
  const headers = { "cache-control": "private, no-store" };
  const reject = (status: number) => new Response(null, { status, headers });
  const session = await readWorkspaceSession();
  if (session.status !== "ready" || !session.user.activeOrg) {
    return reject(session.status === "unavailable" || session.status === "unconfigured" ? 503 : 401);
  }
  const cfg = getOidcConfig();
  try {
    const oidc = await tenantScopeOidc(cfg);
    const choices = await oidc.customerScopeChoices(session.accessToken);
    const current = await getSession(cfg.clientId, session.sessionId);
    if (current?.accessToken !== session.accessToken || current.sub !== session.sub) return reject(409);
    return Response.json({ choices, active: {
      organizationId: session.user.activeOrg, workspaceId: session.workspaceId,
    } }, { headers });
  } catch {
    return reject(503);
  }
}
