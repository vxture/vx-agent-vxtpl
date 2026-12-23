import { NextResponse } from "next/server";
import { readCustomerAccess } from "../../access/customer-access.server";

// GET /api/access - the one call a product front door makes.
//
// It exists because the two facts a gate needs live in different places by
// design: identity comes from the RP session and entitlement is never in the
// token (D12 - always fetched via C2). A client fetching /auth/session and
// /api/entitlement in parallel would be reading the same session twice. Those
// two reads used to race on the ROTATING refresh token; session.ts now
// single-flights the refresh, so that is fixed at the root for every caller.
//
// Resolving once server-side still halves the Redis and JWKS work, and lets the
// gate render a single decision instead of reconciling two.
export const dynamic = "force-dynamic";

export async function GET(): Promise<Response> {
  const state = await readCustomerAccess();
  const status = state.status === "unavailable" ? 503 : 200;
  return NextResponse.json(state, { status, headers: { "cache-control": "no-store" } });
}
