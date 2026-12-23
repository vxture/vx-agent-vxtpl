import { readWorkspaceSession } from "../../auth/lib/workspace-session";
import { isDeployedStage } from "../../lib/deploy-stage";
import { VerificationWorkspace } from "../verification-workspace";

export default async function VerificationPage() {
  const localWorkspace = !isDeployedStage() && (await readWorkspaceSession()).status === "development";
  return <VerificationWorkspace localWorkspace={localWorkspace} />;
}
