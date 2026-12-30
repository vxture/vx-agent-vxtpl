// Keep subject, organization and workspace identifiers out of display labels.

export interface DisplayIdentity {
  sub?: string | null;
  displayName?: string | null;
  email?: string | null;
  picture?: string | null;
  realNameVerified?: boolean | null;
  activeWorkspace?: string | null;
  activeWorkspaceName?: string | null;
  activeOrg?: string | null;
  activeOrgName?: string | null;
  activeOrgType?: string | null;
}

function clean(v: string | null | undefined): string {
  return typeof v === "string" ? v.trim() : "";
}

/** A candidate that is the sub, or any slice of it long enough to read as an
 * identifier. Case-insensitive: uuids get rendered both ways. */
export function leaksIdentifier(value: string, sub: string | null | undefined): boolean {
  const v = clean(value).toLowerCase();
  const s = clean(sub).toLowerCase();
  if (!v || !s) return false;
  if (v === s) return true;
  return v.length >= 6 && (s.includes(v) || v.includes(s));
}

/** Use the email local part as a fallback display name. */
export function emailLocalPart(email: string | null | undefined): string {
  const e = clean(email);
  const at = e.indexOf("@");
  return at > 0 ? e.slice(0, at) : "";
}

/** Select the first available display name, email name or caller fallback. */
export function displayNameFor(user: DisplayIdentity | null | undefined, fallback = ""): string {
  const u = user ?? {};
  for (const candidate of [clean(u.displayName), emailLocalPart(u.email), clean(fallback)]) {
    if (!candidate) continue;
    if (leaksIdentifier(candidate, u.sub)) continue;
    return candidate;
  }
  return "";
}

/** The fuller "who am I signed in as" line for a menu or tooltip: name and
 * email, whichever exist. Never the sub - an account with neither gets an
 * empty line, and the caller shows nothing. */
export function contactLineFor(user: DisplayIdentity | null | undefined): string {
  const u = user ?? {};
  return [clean(u.displayName), clean(u.email)].filter(Boolean).join(" - ");
}

/** The workspace, if the token gave us a NAME for it. The id alone is not a
 * label, so it renders as nothing at all. */
export function workspaceLabelFor(user: DisplayIdentity | null | undefined): string {
  return clean(user?.activeWorkspaceName);
}

/** Avatar monogram for the no-picture case. */
export function avatarInitial(name: string): string {
  const n = clean(name);
  return n ? n.charAt(0).toUpperCase() : "?";
}
