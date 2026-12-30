import { signInFailure } from "@vxturestudio/app-framework/contracts";
import { customerNavigation, productRoutes } from "../framework/product-experience";
import type { CustomerGateState } from "@vxturestudio/app-framework/gates";

export type { SignInFailure as GateFailure } from "@vxturestudio/app-framework/contracts";
export const gateDestination = customerNavigation.destination;
export const gateLoginHref = customerNavigation.signInHref;
export const gateFailureHref = customerNavigation.failureHref;
export const gateFailure = signInFailure;
export const SILENT_LOGIN_DESTINATION_HEADER = "x-vxtpl-silent-login-destination";

const protectedEntryPages = new Set<string>([
  productRoutes.home,
  productRoutes.work,
  productRoutes.activity,
  productRoutes.assistant,
  productRoutes.settings,
  productRoutes.help,
  productRoutes.play,
  productRoutes.chat,
  productRoutes.entitlementMatrix,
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

function gateSilentLoginHref(destination: string): string {
  const login = new URL(gateLoginHref(destination), "https://product.invalid");
  login.searchParams.set("returnTo", gateSilentReturnTo(destination));
  login.searchParams.set("silent", "1");
  return login.pathname + login.search;
}

/** A terminal gate that preserves the intended destination when interaction is required. */
export function gateSilentReturnTo(destination: string): string {
  const gate = new URL(customerNavigation.gateHref(destination), "https://product.invalid");
  gate.searchParams.set("sso", "tried");
  return gate.pathname + gate.search;
}
