import { signInFailure } from "@vxturestudio/app-framework/contracts";
import { customerNavigation, productRoutes } from "../framework/product-experience";
import { settingsItems } from "../framework/settings-catalog";
import type { CustomerGateState } from "@vxturestudio/app-framework/gates";

export type { SignInFailure as GateFailure } from "@vxturestudio/app-framework/contracts";
export const gateDestination = customerNavigation.destination;
export const gateLoginHref = customerNavigation.signInHref;
export const gateFailureHref = customerNavigation.failureHref;
export const gateFailure = signInFailure;

const protectedEntryPages = new Set<string>([
  productRoutes.home,
  productRoutes.work,
  productRoutes.activity,
  productRoutes.releaseChecklist,
  productRoutes.consultation,
  productRoutes.assistant,
  productRoutes.settings,
  productRoutes.help,
  productRoutes.play,
  productRoutes.chat,
  productRoutes.entitlementMatrix,
  ...settingsItems.map(item => item.href),
]);

/** Only pages that independently check product access can handle a successful return. */
export function protectedLoginDestination(returnTo: string): string | undefined {
  if (!returnTo.startsWith(productRoutes.gate + "?")) return;
  const gate = new URL(returnTo, "https://product.invalid");
  if (gate.searchParams.has("result")) return;
  const from = gate.searchParams.getAll("from");
  if (from.length !== 1 || gateDestination(from[0]) !== from[0]) return;

  const target = new URL(from[0], gate);
  if (protectedEntryPages.has(target.pathname)) return from[0];
  const record = target.pathname.slice(productRoutes.work.length + 1);
  if (target.pathname.startsWith(productRoutes.work + "/") && /^[A-Za-z0-9_-]{1,128}$/.test(record)) return from[0];
}

export function gateSignInRedirect(
  state: CustomerGateState,
  destination: string,
  params: { enter?: string | string[]; sso?: string | string[] },
  recoveryAttempted = false,
): string | undefined {
  if (state !== "signin") return;
  if (params.enter === "1") return gateLoginHref(destination);
  if (params.sso === "tried" || recoveryAttempted) return;

  return gateSilentLoginHref(destination);
}

export function gateSilentLoginHref(destination: string): string {
  const login = new URL(gateLoginHref(destination), "https://product.invalid");
  const gate = new URL(customerNavigation.gateHref(destination), login);
  gate.searchParams.set("sso", "tried");
  login.searchParams.set("returnTo", gate.pathname + gate.search);
  login.searchParams.set("silent", "1");
  return login.pathname + login.search;
}
