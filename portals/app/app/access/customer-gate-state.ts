import type { CustomerGateState } from "@vxturestudio/app-framework/gates";
import { isThrough, type AccessState } from "./types";

/** Convert the product API's existing decision into a Framework display state. */
export function customerGateState(state: AccessState, overview = false): CustomerGateState | null {
  if (isThrough(state) || (overview && state.status === "authenticated")) return null;

  switch (state.status) {
    case "anonymous": return "signin";
    case "no-workspace": return "workspace";
    case "inactive-account": return "inactive";
    case "unconfigured": return "unconfigured";
    case "authenticated": {
      if (state.gates.seatRequired) return "seat-required";
      const renew = state.gates.cta === "renew" || state.gates.cta === "pay";
      if (state.user.isWorkspaceOwner) return renew ? "renew" : "subscription";
      return renew ? "renew-member" : "subscription-member";
    }
    default: return "unavailable";
  }
}
