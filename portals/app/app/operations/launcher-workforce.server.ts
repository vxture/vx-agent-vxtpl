import { createHash } from "node:crypto";
import type { ProductRegistration } from "../product-host/registration";
import { productPlanes, productRegistrations } from "../product-host/runtime";
import { launcherConfigurationPath, launcherTarget } from "./launcher-settings";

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
