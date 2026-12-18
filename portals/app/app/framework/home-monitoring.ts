/**
 * Read-only workspace monitoring contract for the home page.
 * @package @vxtpl/app
 * @layer Presentation
 * @category Model
 * @author AI-Generated
 * @date 2026-11-28
 */

import type { Check, PlatformReport } from "../platform-demo/types";

export interface HomeMonitoring {
  readonly checkedAt: string;
  readonly checks: Pick<PlatformReport["checks"], "atlas" | "runos" | "provisioning">;
}

export function monitoringStatus(checks: readonly Check[]): Check["state"] {
  if (checks.some(({ state }) => state === "unavailable")) return "unavailable";
  if (checks.some(({ state }) => state === "blocked")) return "blocked";
  return checks.length > 0 && checks.every(({ state }) => state === "verified") ? "verified" : "waiting";
}
