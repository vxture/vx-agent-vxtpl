import { NextResponse } from "next/server";
import { readCustomerAccess } from "../../access/customer-access.server";

// GET /api/access is used when a customer explicitly rechecks access.
// The initial gate and protected pages resolve the same decision on the server.
// A recheck combines session and entitlement instead of asking for them separately.

export const dynamic = "force-dynamic";

export async function GET(): Promise<Response> {
  const state = await readCustomerAccess();
  const status = state.status === "unavailable" ? 503 : 200;
  return NextResponse.json(state, { status, headers: { "cache-control": "no-store" } });
}
