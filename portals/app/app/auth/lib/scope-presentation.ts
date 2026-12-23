type ScopeChoice = {
  tenant_id?: unknown;
  workspace?: { id?: unknown };
  display_name?: unknown;
  name?: unknown;
};

/** Presentation-only lookup for the current verified customer context. */
export async function readOrganizationShortName(
  issuer: string,
  accessToken: string,
  organizationId: string,
  workspaceId: string,
): Promise<string | null> {
  const signal = AbortSignal.timeout(1_500);
  const cursors = new Set<string>();
  let cursor: string | undefined;

  try {
    const endpoint = new URL(issuer + "/oidc/tenant-context/options");
    endpoint.searchParams.set("limit", "200");
    do {
      if (cursor) endpoint.searchParams.set("cursor", cursor);
      signal.throwIfAborted();
      const response = await fetch(endpoint, {
        headers: { authorization: "Bearer " + accessToken },
        cache: "no-store", redirect: "error", signal,
      });
      if (!response.ok) return null;
      const page = await response.json() as {
        authorization?: unknown;
        items?: (ScopeChoice | null)[];
        nextCursor?: unknown;
      } | null;
      if (page?.authorization !== "membership_only" || !Array.isArray(page.items)) return null;

      const match = page.items.find(item =>
        item?.tenant_id === organizationId && item.workspace?.id === workspaceId);
      if (match) {
        const shortName = typeof match.display_name === "string" ? match.display_name.trim() : "";
        const fullName = typeof match.name === "string" ? match.name.trim() : "";
        return shortName && fullName && shortName !== fullName ? shortName : null;
      }

      cursor = typeof page.nextCursor === "string" && page.nextCursor.length <= 512 ? page.nextCursor : undefined;
      if (!cursor || cursors.has(cursor)) return null;
      cursors.add(cursor);
    } while (cursor);
  } catch {
    // A display lookup cannot make an otherwise verified session unavailable.
  }
  return null;
}
