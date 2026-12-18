import type { DiagnosticObservation, OperationsDiagnosticsSnapshot } from "@vxturestudio/app-framework/contracts";
import { issuerMetadataMatches } from "../../../auth/lib/issuer-health";
import { productPlanes, productRegistrations } from "../../../product-host/runtime";

export const dynamic = "force-dynamic";

const executable = ["c1.registration", "workforce.access", "workforce.members"];
const customerChecks = new Set([
  "c1.session", "c1.exchange", "c2.entitlements", "c3.provisioning", "c3.report",
  "atlas.catalog", "atlas.chat", "atlas.model", "runos.manifest", "runos.execution",
]);

function reply(body: object, status = 200) {
  return Response.json(body, { status, headers: { "cache-control": "private, no-store" } });
}

async function checkRegistration(workforceIssuer: string) {
  const customer = productRegistrations.read("customer");
  if (customer.status !== "ready" || !productPlanes.ready("customer")) return "configuration_incomplete";
  const issuers = new Set([customer.registration.issuer, workforceIssuer]);
  const matches = await Promise.all([...issuers].map(issuer => issuerMetadataMatches(issuer, `${issuer}/oidc/jwks`)));
  if (!productRegistrations.current(customer.registration) || !productPlanes.ready("customer")) return "configuration_unavailable";
  return matches.every(Boolean) ? "registration_verified" : "configuration_unavailable";
}

export async function GET(incoming: Request) {
  const read = productRegistrations.read("workforce");
  if (read.status !== "ready") return reply({ error: "unavailable" }, 503);
  const { registration } = read;
  // Use the registered origin, matching the Framework's mounted BFF routes.
  const request = new Request(new URL("/api/operations/integration", registration.appOrigin), {
    headers: { cookie: incoming.headers.get("cookie") ?? "" },
  });
  try {
    const scope = await productPlanes.workforceIntegrationScope(request, registration);
    if (!scope) return reply({ error: "denied" }, 403);

    const params = new URL(incoming.url).searchParams;
    const check = params.get("check");
    if ([...params.keys()].length > 1 || (params.size && (!check || !executable.includes(check)))) {
      return reply({ error: "invalid_check" }, 400);
    }
    const { PLATFORM_INTEGRATION_CHECKS } = await import("@vxturestudio/app-framework/contracts");
    const ids = check ? [check] : PLATFORM_INTEGRATION_CHECKS.map(item => item.id).filter(id => id !== "provider.visibility");
    const observations = await Promise.all(ids.map(async (id): Promise<DiagnosticObservation> => {
      const observedAt = new Date().toISOString();
      if (id === "workforce.access") return { id, state: "passed", detail: "workforce_access_verified", observedAt };
      if (id === "c1.registration") {
        const detail = await checkRegistration(registration.issuer).catch(() => "configuration_unavailable");
        const state = detail === "registration_verified" ? "passed" : detail === "configuration_incomplete" ? "not_configured" : "failed";
        return { id, state, detail, observedAt };
      }
      if (id === "workforce.members") {
        const result = await productPlanes.checkWorkforceDirectory(request);
        const detail = result === "passed" ? "directory_verified" : result === "denied" ? "policy_denied" : "observation_unavailable";
        return { id, state: result === "passed" ? "passed" : "failed", detail, observedAt };
      }
      if (customerChecks.has(id)) {
        const explicit = id === "c3.report" || id === "atlas.chat" || id === "atlas.model" || id === "runos.execution";
        return { id, state: explicit ? "not_checked" : "not_configured", observedAt: null, detail: explicit
          ? "explicit_verification_required" : id === "c1.exchange" ? "customer_exchange_binding_required" : "customer_identity_binding_required" };
      }
      return { id, state: "not_checked", detail: "verification_planned", observedAt: null };
    }));

    const current = await productPlanes.workforceIntegrationScope(request, registration);
    if (!current) return reply({ error: "denied" }, 403);
    if (current.scopeKey !== scope.scopeKey) return reply({ error: "context_changed" }, 409);
    const uptimeSeconds = Math.floor(process.uptime());
    return reply({
      schemaVersion: 1, ...scope, observedAt: new Date().toISOString(), observations,
      runtime: { startedAt: new Date(Date.now() - uptimeSeconds * 1000).toISOString(), uptimeSeconds,
        pending: null, unknown: null, outbox: null, lastFailure: null },
    } satisfies OperationsDiagnosticsSnapshot);
  } catch {
    return reply({ error: "unavailable" }, 503);
  }
}
