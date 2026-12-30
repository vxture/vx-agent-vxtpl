import type { SessionSnapshot } from "@vxturestudio/app-framework/contracts";
import type { AuthUser, IdProfile } from "./claims";
import { displayNameFor, leaksIdentifier, workspaceLabelFor, type DisplayIdentity } from "./display";

type VerifiedIdentity = AuthUser & IdProfile;

function snapshotLabel(value: string | null | undefined): string | null {
  return value?.replace(/[\u0000-\u001f]+/g, " ").trim().slice(0, 256).trim() || null;
}

export function customerShellSnapshot(user: VerifiedIdentity, scopeKey: string, shortName: string | null = null) {
  return {
    schemaVersion: 1,
    plane: "customer",
    status: "authenticated",
    scopeKey,
    person: { displayName: snapshotLabel(displayNameFor(user)) ?? "\u5df2\u767b\u5f55" },
    workspace: user.activeWorkspace ? {
      organizationName: snapshotLabel(user.activeOrgName),
      organizationShortName: snapshotLabel(shortName),
      workspaceName: snapshotLabel(workspaceLabelFor(user)),
    } : null,
  } satisfies SessionSnapshot;
}

function customerShellIdentity(user: VerifiedIdentity): DisplayIdentity {
  const email = user.email && !leaksIdentifier(user.email, user.sub) ? user.email : null;
  return {
    displayName: displayNameFor(user),
    picture: user.picture,
    email,
    activeOrg: user.activeOrg,
    activeOrgType: user.activeOrgType,
    activeWorkspace: user.activeWorkspace,
  };
}

export function customerShellPresentation(user: VerifiedIdentity, scopeKey: string) {
  return {
    authenticated: true,
    user: customerShellIdentity(user),
    shellSnapshot: customerShellSnapshot(user, scopeKey),
  };
}
