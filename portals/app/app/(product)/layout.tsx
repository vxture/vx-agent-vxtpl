import type { ReactNode } from "react";
import { AssistantFrame } from "../chat/assistant-frame";
import { SessionExit } from "../access/session-exit";
import { readWorkspaceSession } from "../auth/lib/workspace-session";
import { readWorkspaceEntitlement } from "../entitlement/resolver";
import { readWorkspaceGates } from "../entitlement/workspace-authority";
import { customerShellPresentation } from "../auth/lib/shell-presentation";
import { readLauncherRecommendation } from "../operations/launcher-configuration.server";

export const dynamic = "force-dynamic";

async function readShellSession() {
  const session = await readWorkspaceSession();
  const localWorkspace = session.status === "development" ? { tier: (await readWorkspaceEntitlement(session)).tier } : null;
  const initialSession = session.status === "ready"
    ? customerShellPresentation({ ...session.user, ...session.profile }, session.scopeKey)
    : undefined;
  const initialTier = session.status === "ready"
    ? await readWorkspaceGates(session).then(({ gates, entitlement }) => ({
      scopeKey: session.scopeKey, tier: gates.dataAccess ? entitlement.tier : null,
    })).catch(() => undefined)
    : undefined;
  return { localWorkspace, initialSession, initialTier };
}

export default async function ProductLayout({ children }: { children: ReactNode }) {
  const [session, recommendation] = await Promise.all([readShellSession(), readLauncherRecommendation()]);
  return (
    <AssistantFrame {...session} recommendation={recommendation}>
      <SessionExit workspace={!session.localWorkspace} />
      {children}
    </AssistantFrame>
  );
}
