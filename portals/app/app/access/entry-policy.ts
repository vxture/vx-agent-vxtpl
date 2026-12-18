import type { AccessState } from "./types";
import type { EntryStatus } from "./entry-copy";
import type { EntryAction } from "./entry-card";
import { subscribeUrl } from "../entitlement/deeplink";

export function entryStatusFor(state: AccessState): EntryStatus {
  if (state.status === "anonymous") return "signin";
  if (state.status === "no-workspace") return "workspace";
  if (state.status === "inactive-account") return "inactive";
  if (state.status === "unconfigured") return "unconfigured";
  if (state.status !== "authenticated") return "unavailable";
  if (state.gates.seatRequired) return "seat-required";
  const renew = state.gates.cta === "renew" || state.gates.cta === "pay";
  return renew ? state.user.isWorkspaceOwner ? "renew" : "renew-member"
    : state.user.isWorkspaceOwner ? "subscription" : "subscription-member";
}

/** Same next step on full gates and recovery layers. Unknown authority goes to the gate, never billing. */
export function entryActionsFor(status: EntryStatus, recheck: EntryAction, accessHref: string): EntryAction[] {
  switch (status) {
    case "subscription": return [{ labels: ["前往开通", "Activate product"], href: accessHref }, recheck];
    case "renew": return [{ labels: ["处理订阅", "Review subscription"], href: accessHref }, recheck];
    case "workspace": return [{ labels: ["选择工作空间", "Choose workspace"], href: (process.env.NEXT_PUBLIC_CONSOLE_URL ?? "https://console.vxture.com").replace(/\/$/, "") }, recheck];
    case "checking": return [];
    default: return [recheck];
  }
}

export function verifiedAccessHref(state?: AccessState): string | undefined {
  return state?.status === "authenticated" && state.user.isWorkspaceOwner ? subscribeUrl() : undefined;
}
