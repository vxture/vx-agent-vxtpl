import { readWorkspaceSession } from "../../../../auth/lib/workspace-session";
import { ProductHeader } from "../../../../framework/product-chrome";
import { ProductContent } from "../../../../framework/product-content";
import { AgentLiveVerification } from "./verification";

export default async function AgentLivePage() {
  const session = await readWorkspaceSession();
  return <div className="product-framework"><ProductHeader workspace /><ProductContent>
    <h1 className="text-heading-1">Authorized agent service verification</h1>
    {session.status === "ready" ? <AgentLiveVerification binding={{ scope: { actorId: session.sub, workspaceId: session.workspaceId, contextVersion: session.scopeKey }, scopeKey: session.scopeKey }} />
      : <p role="status">Real verification requires a configured, signed-in workspace. Current session: {session.status}. No service call has been made.</p>}
  </ProductContent></div>;
}
