import { getOidcConfig } from "../../auth/lib/config";
import { probeDb, probeRedis } from "../../lib/dependency-probes";
import { isDeployedStage } from "../../lib/deploy-stage";
import { customerIdentity, productPlanes } from "../../product-host/runtime";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// Resolve required columns and the service role's read grants without reading product rows.
const SCHEMA_CHECK = "SELECT (SELECT expires_at FROM vxtpl_ai.attachment WHERE false), "
  + "(SELECT next_attempt_at FROM local_usage.raw WHERE false), "
  + "(SELECT version FROM vxtpl_ai.scope_state WHERE false), "
  + "(SELECT revision FROM vxtpl_config.config_profile WHERE false)";

let dependencyProbe: { until: number; result: Promise<boolean> } | undefined;

function dependenciesReady(deployed: boolean): Promise<boolean> {
  if (dependencyProbe && dependencyProbe.until > Date.now()) return dependencyProbe.result;
  const result = Promise.all([
    probeDb(process.env.DATABASE_URL, SCHEMA_CHECK),
    probeRedis(process.env.REDIS_URL),
  ]).then(([db, redis]) => deployed ? db === true && redis === true : db !== false && redis !== false);
  dependencyProbe = { until: Date.now() + 2000, result };
  return result;
}

export async function GET(): Promise<Response> {
  let ready = false;
  try {
    const deployed = isDeployedStage();
    const oidc = getOidcConfig();
    const registered = customerIdentity.selected();
    const customer = registered ? productPlanes.ready("customer")
      : (!deployed && !oidc.enabled) || Boolean(oidc.enabled && oidc.clientSecret && oidc.redirectUri);
    const workforce = process.env.WORKFORCE_OIDC_RP_ENABLED !== "on" || productPlanes.ready("workforce");
    if (customer && workforce) ready = await dependenciesReady(deployed);
  } catch {
    // Return only readiness; diagnostics belong to the operations surface.
  }
  return Response.json({ ready }, {
    status: ready ? 200 : 503, headers: { "cache-control": "no-store" },
  });
}
