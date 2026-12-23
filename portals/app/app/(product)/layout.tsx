/**
 * Application chrome for workspace routes.
 * @package @vxtpl/app
 * @layer Presentation
 * @category Layout
 * @author AI-Generated
 * @date 2026-11-25
 */

import type { ReactNode } from "react";
import { AssistantFrame } from "../chat/assistant-frame";
import { SessionExit } from "../access/session-exit";
import { readWorkspaceSession } from "../auth/lib/workspace-session";
import { readWorkspaceEntitlement } from "../entitlement/resolver";
import { isDeployedStage } from "../lib/deploy-stage";

export const dynamic = "force-dynamic";

export default async function ProductLayout({ children }: { children: ReactNode }) {
  const session = !isDeployedStage() ? await readWorkspaceSession() : null;
  const localWorkspace = session?.status === "development" ? { tier: (await readWorkspaceEntitlement(session)).tier } : null;
  return (
    <AssistantFrame localWorkspace={localWorkspace}>
      <SessionExit workspace={!localWorkspace} />
      {children}
    </AssistantFrame>
  );
}
