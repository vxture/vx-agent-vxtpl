import { after } from "next/server";
import { getOidcConfig } from "../../../auth/lib/config";
import { readWorkspaceSession } from "../../../auth/lib/workspace-session";
import { findSkill } from "../../../chat/catalog";
import { executeChatTurn } from "../../../chat/http";
import { CHAT_SCOPE_HEADER } from "../../../chat/types";
import { canUseFeature } from "../../../entitlement/capability";
import { readWorkspaceEntitlement } from "../../../entitlement/resolver";
import { hasProductAccess } from "../../../entitlement/types";
import { hasWorkspaceSeat } from "../../../entitlement/workspace-authority";
import { getPrismaClient, prismaEnabled } from "../../../lib/db";
import { isDeployedStage } from "../../../lib/deploy-stage";
import { loadAiAttachments, saveAiAttachments } from "../../../product-host/ai-attachments";
import { createAiScopeStore } from "../../../product-host/ai-store";
import { assistantJson, handleAssistant } from "../../../product-host/assistant-runtime";
import { assistantConfiguration, assistantScope } from "../../../product-host/assistant-scope";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 240;

async function assistant(request: Request, { params }: { params: Promise<{ operation: string }> }) {
  const persisted = prismaEnabled();
  const cfg = getOidcConfig();
  const development = !persisted && !isDeployedStage() && (await readWorkspaceSession()).status === "development";
  const configuration = assistantConfiguration(persisted, development, cfg.appOrigin);
  if ("error" in configuration) return assistantJson({ error: configuration.error }, 503);

  try {
    const { operation } = await params;
    const storage: Pick<Parameters<typeof handleAssistant>[3], "store" | "loadAttachments" | "saveAttachments"> =
      configuration.local ?? await postgresAssistantStorage();
    const origin = cfg.appOrigin ? new URL(cfg.appOrigin).origin : localRequestOrigin(request);
    return await handleAssistant(request, operation, origin, {
      ...storage,
      async current() {
        const session = await readWorkspaceSession();
        if (session.status === "unavailable") throw Error("Workspace session unavailable");
        if (session.status !== "ready" && session.status !== "development" ||
          request.headers.get(CHAT_SCOPE_HEADER) !== session.scopeKey) return null;
        const entitlement = await readWorkspaceEntitlement(session);
        if (!hasProductAccess(entitlement) || !await hasWorkspaceSeat(session)) return null;
        const key = session.scopeKey;
        const scope = assistantScope(configuration, key);
        if (!scope) return null;
        return {
          actor: { principal: "customer:" + key, scope },
          skillAllowed(code) {
            const skill = findSkill(code);
            return Boolean(skill && canUseFeature(entitlement, skill.featureKey));
          },
        };
      },
      executeChat: executeChatTurn,
      schedule: after,
    });
  } catch {
    return assistantJson({ error: "assistant-unavailable" }, 503);
  }
}

function localRequestOrigin(request: Request) {
  const url = new URL(request.url);
  const host = request.headers.get("host");
  // The local Next server may normalize its internal URL to localhost.
  if (host && /^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d{1,5})?$/i.test(host)) url.host = host;
  return url.origin;
}

async function postgresAssistantStorage(): Promise<Pick<Parameters<typeof handleAssistant>[3], "store" | "loadAttachments" | "saveAttachments">> {
  const database = await getPrismaClient();
  return {
    store: createAiScopeStore(database),
    loadAttachments: (actor, files) => loadAiAttachments(database, actor, files),
    saveAttachments: (actor, files) => saveAiAttachments(database, actor, files),
  };
}

export const GET = assistant;
export const POST = assistant;
