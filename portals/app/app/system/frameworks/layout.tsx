/**
 * Exposes framework samples only on local development stages.
 * @package @vxtpl/app
 * @layer Presentation
 * @category Layout
 * @author AI-Generated
 * @date 2026-11-25
 */

import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { SessionExit } from "../../access/session-exit";
import { readWorkspaceSession } from "../../auth/lib/workspace-session";
import { readWorkspaceEntitlement } from "../../entitlement/resolver";
import { AssistantFrame } from "../../chat/assistant-frame";
import { isDeployedStage } from "../../lib/deploy-stage";

export const dynamic = "force-dynamic";

export default async function FrameworksLayout({ children }: { children: ReactNode }) {
  if (isDeployedStage()) notFound();
  const session = await readWorkspaceSession();
  const localWorkspace = session?.status === "development" ? { tier: (await readWorkspaceEntitlement(session)).tier } : null;
  return <AssistantFrame developerPreview localWorkspace={localWorkspace}><SessionExit />{children}</AssistantFrame>;
}
