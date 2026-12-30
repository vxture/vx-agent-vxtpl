import { signInFailure } from "@vxturestudio/app-framework/contracts";
import { customerNavigation } from "../framework/product-experience";
import type { CustomerGateState } from "@vxturestudio/app-framework/gates";

export type { SignInFailure as GateFailure } from "@vxturestudio/app-framework/contracts";
export const gateDestination = customerNavigation.destination;
export const gateLoginHref = customerNavigation.signInHref;
export const gateFailureHref = customerNavigation.failureHref;
export const gateFailure = signInFailure;

export function gateSignInRedirect(
  state: CustomerGateState,
  destination: string,
  params: { enter?: string | string[]; sso?: string | string[] },
): string | undefined {
  if (state !== "signin") return;
  if (params.enter === "1") return gateLoginHref(destination);
  if (params.sso === "tried") return;

  // Return to a terminal gate URL when Accounts requires interaction.
  const login = new URL(gateLoginHref(destination), "https://product.invalid");
  const gate = new URL(customerNavigation.gateHref(destination), login);
  gate.searchParams.set("sso", "tried");
  login.searchParams.set("returnTo", gate.pathname + gate.search);
  login.searchParams.set("silent", "1");
  return login.pathname + login.search;
}
