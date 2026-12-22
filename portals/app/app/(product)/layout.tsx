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
import { isDeployedStage } from "../lib/deploy-stage";

export default async function ProductLayout({ children }: { children: ReactNode }) {
  const localWorkspace = !isDeployedStage() && (await readWorkspaceSession()).status === "development";
  return (
    <AssistantFrame localWorkspace={localWorkspace}>
      <SessionExit />
      {children}
    </AssistantFrame>
  );
}
