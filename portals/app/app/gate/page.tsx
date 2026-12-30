import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { BRAND } from "@vxtpl/shared/brand";
import { readCustomerAccess } from "../access/customer-access.server";
import { customerGateState } from "../access/customer-gate-state";
import { gateDestination, gateFailure, gateSignInRedirect } from "../access/destination";
import { customerSessionCookieName } from "../auth/lib/session-cookie-name";
import { ssoAttemptCookieName } from "../auth/lib/sso";
import { EntryShell } from "../access/entry-shell";
import { productRoutes, showTenantPlatformOverview } from "../framework/product-experience";

// Resolve product access after sign-in and display any user action it requires.
export const metadata = {
  title: `${BRAND.displayName} - 璁块棶楠岃瘉`,
};

export default async function GatePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const raw = params.from;
  // Where the visitor was actually going before the middleware intercepted
  // them. Validated with the same whitelist the login round trip uses, so a
  // crafted `?from=` cannot turn the gate into an open redirect.
  const destination = gateDestination(typeof raw === "string" ? raw : undefined);

  const failure = gateFailure(params.result);
  const overview = showTenantPlatformOverview &&
    new URL(destination, "https://product.invalid").pathname === productRoutes.platformCheck;
  if (failure) return <EntryShell destination={destination} failure={failure} overview={overview} />;

  const state = customerGateState(await readCustomerAccess(), overview);
  if (state === null) redirect(destination);
  const recoveryAttempted = state === "signin" &&
    (await cookies()).has(ssoAttemptCookieName(customerSessionCookieName(process.env)));
  const signIn = gateSignInRedirect(state, destination, params, recoveryAttempted);
  if (signIn) redirect(signIn);
  return <EntryShell destination={destination} initialState={state} overview={overview} />;
}
