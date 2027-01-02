import { cache } from "react";
import { readWorkspaceEntitlement, type ActiveWorkspace } from "./resolver";
import { ctaFor, hasDataAccess, hasProductAccess } from "./types";
import { productAuthority } from "./product-authority";

// The gate and page data readers share a verified session during server rendering.
export const hasWorkspaceSeat = cache(async function hasWorkspaceSeat(session: ActiveWorkspace): Promise<boolean> {
  if (session.status === "development") return true;
  const baseUrl = process.env.PLATFORM_API_URL;
  if (!baseUrl) throw new Error("Platform authority is not configured");
  return (await productAuthority(baseUrl, session)).allowed();
});

export const readWorkspaceGates = cache(async function readWorkspaceGates(session: ActiveWorkspace) {
  const entitlement = await readWorkspaceEntitlement(session);
  const entitledToData = hasDataAccess(entitlement);
  const assigned = entitledToData && await hasWorkspaceSeat(session);
  return { entitlement, gates: {
    productAccess: assigned && hasProductAccess(entitlement),
    dataAccess: assigned,
    seatRequired: entitledToData && !assigned,
    cta: ctaFor(entitlement),
  } };
});
