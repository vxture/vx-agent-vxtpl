import { redirect } from "next/navigation";
import { BRAND } from "@vxtpl/shared/brand";
import { readCustomerAccess } from "../access/customer-access.server";
import { customerGateState } from "../access/customer-gate-state";
import { gateDestination, gateFailure, gateSignInRedirect } from "../access/destination";
import { EntryShell } from "../access/entry-shell";
import { productRoutes, showTenantPlatformOverview } from "../framework/product-experience";

// /gate - the product front door.
//
// It is a route rather than something bolted onto `/` so that the entry check
// has an address: `/auth/login?returnTo=/gate` comes back here, the gate
// re-runs, and the visitor lands inside with entitlement already resolved.
// Middleware sends an unverified visitor here from anywhere in the product.
export const metadata = {
  title: `${BRAND.displayName} - 访问验证`,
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
  const signIn = gateSignInRedirect(state, destination, params);
  if (signIn) redirect(signIn);
  return <EntryShell destination={destination} initialState={state} overview={overview} />;
}
