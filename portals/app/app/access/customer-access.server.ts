import { readWorkspaceSession } from "../auth/lib/workspace-session";
import { readWorkspaceGates } from "../entitlement/workspace-authority";
import type { AccessState } from "./types";

/** Resolve the same access decision for the gate UI and protected pages. */
export async function readCustomerAccess(): Promise<AccessState> {
  const session = await readWorkspaceSession();
  if (session.status === "development") return { status: "open", reason: "dev-no-oidc" };
  if (session.status === "unavailable") return { status: "unavailable", reason: "session" };
  if (session.status !== "ready") return session;

  try {
    const { entitlement, gates } = await readWorkspaceGates(session);
    return { status: "authenticated", user: session.user, entitlement, gates };
  } catch {
    return { status: "unavailable", reason: "entitlement" };
  }
}
