import { createHash } from "node:crypto";
import type { ProductRegistration } from "../product-host/registration";
import { productPlanes, productRegistrations } from "../product-host/runtime";
import type { OperationsOverviewSnapshot } from "@vxturestudio/app-framework/contracts";
import { readLauncherProfile } from "./launcher-configuration.server";
import { hasLauncherRecommendation, launcherConfigurationPath, launcherTarget } from "./launcher-settings";

export function launcherWorkflowContext(registration: ProductRegistration, sessionId: string, subject: string) {
  const scopeKey = createHash("sha256").update(JSON.stringify([registration.namespace, sessionId, subject, launcherTarget.scope])).digest("hex");
  return { plane: "workforce", scopeKey, generation: registration.generation } as const;
}

export async function readLauncherWorkflow(cookie: string | null) {
  const read = productRegistrations.read("workforce");
  if (read.status !== "ready") return null;
  const { registration } = read;
  const request = new Request(new URL(launcherConfigurationPath, registration.appOrigin), { headers: cookie ? { cookie } : undefined });
  const access = await productPlanes.workforceConfigurationAccess(request, "configuration.read", launcherTarget.scope);
  return access ? launcherWorkflowContext(registration, access.sessionId, access.subject) : null;
}

export async function readLauncherOverview(cookie: string | null, registration: ProductRegistration): Promise<OperationsOverviewSnapshot["configuration"]> {
  if (!hasLauncherRecommendation) return { state: "not_configured", observedAt: null, data: null };
  try {
    const request = new Request(new URL(launcherConfigurationPath, registration.appOrigin), { headers: cookie ? { cookie } : undefined });
    const read = () => productPlanes.workforceConfigurationAccess(request, "configuration.read", launcherTarget.scope);
    const access = await read();
    if (!access) return { state: "denied", observedAt: null, data: null };
    const row = await readLauncherProfile(registration);
    const current = await read();
    if (!current || current.subject !== access.subject || current.sessionId !== access.sessionId || current.stamp !== access.stamp) {
      return { state: "denied", observedAt: null, data: null };
    }
    if (!productRegistrations.current(registration)) return { state: "unavailable", observedAt: null, data: null };
    const revision = row ? Number(row.revision) : 0;
    if (!Number.isSafeInteger(revision) || revision < 0) throw Error("Invalid configuration revision");
    return { state: "ready", observedAt: new Date().toISOString(), data: { revision } };
  } catch {
    return { state: "unavailable", observedAt: null, data: null };
  }
}
