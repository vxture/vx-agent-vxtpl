import type { ReactNode } from "react";
import { AssistantFrame } from "../chat/assistant-frame";
import { SessionExit } from "../access/session-exit";
import { readWorkspaceSession } from "../auth/lib/workspace-session";
import { readWorkspaceEntitlement } from "../entitlement/resolver";
import { customerShellPresentation } from "../auth/lib/shell-presentation";
import { readLauncherRecommendation } from "../operations/launcher-configuration.server";

export const dynamic = "force-dynamic";

export default async function ProductLayout({ children }: { children: ReactNode }) {
  const [session, recommendation] = await Promise.all([readWorkspaceSession(), readLauncherRecommendation()]);
  const localWorkspace = session.status === "development" ? { tier: (await readWorkspaceEntitlement(session)).tier } : null;
  const initialSession = session.status === "ready"
    ? customerShellPresentation({ ...session.user, ...session.profile }, session.scopeKey)
    : undefined;
  return (
    <AssistantFrame localWorkspace={localWorkspace} initialSession={initialSession} recommendation={recommendation}>
      <SessionExit workspace={!localWorkspace} />
      {children}
    </AssistantFrame>
  );
}
