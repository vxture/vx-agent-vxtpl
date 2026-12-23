import { BRAND } from "@vxtpl/shared/brand";
import type { Tier } from "./types";

const consoleOrigin = process.env.NEXT_PUBLIC_CONSOLE_URL || "https://console.vxture.com";

// The website selects locale and routes the user to the appropriate plan.

export function subscribeUrl(): string {
  const u = new URL("/pricing", process.env.NEXT_PUBLIC_WEBSITE_URL || "https://vxture.com");
  u.searchParams.set("product", BRAND.productCode);
  return u.toString();
}

export function manageSubscriptionUrl(intent: "renew" | "upgrade", targetTier?: Tier): string {
  const url = new URL("/subscribe", consoleOrigin);
  url.searchParams.set("product", BRAND.productCode);
  url.searchParams.set("intent", intent);
  if (targetTier) url.searchParams.set("target_tier", targetTier);
  return url.href;
}

export function workspaceSelectionUrl(): string {
  return new URL("/workspaces", consoleOrigin).href;
}
