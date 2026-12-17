import type { WorkforceGateState } from "@vxturestudio/app-framework/gates";
import { handleWorkforceRoute, productRegistrations } from "../product-host/runtime";

export async function readWorkforceEntryGate(cookie: string | null): Promise<WorkforceGateState | null> {
  const registration = productRegistrations.read("workforce");
  if (registration.status !== "ready") {
    return registration.status === "unconfigured" ? "unconfigured" : "unavailable";
  }

  const request = new Request(new URL("/api/operations/access", registration.registration.appOrigin), {
    headers: cookie ? { cookie } : undefined,
  });
  const response = await handleWorkforceRoute(request);
  if (!response.ok && response.status !== 401) return "unavailable";

  try {
    const [{ entryGateSelection }, { decision }] = await Promise.all([
      import("@vxturestudio/app-framework/gates"),
      response.json(),
    ]);
    if (decision == null) return "unavailable";
    const gate = entryGateSelection("workforce", decision);
    if (response.status === 401 && gate?.state !== "signin") return "unavailable";
    return gate === null ? null : gate.plane === "workforce" ? gate.state : "unavailable";
  } catch {
    return "unavailable";
  }
}
