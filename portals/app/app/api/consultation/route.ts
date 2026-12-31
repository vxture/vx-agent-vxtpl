import { getOidcConfig } from "../../auth/lib/config";
import { acceptsBrowserOrigin } from "../../auth/lib/request-origin";
import { readWorkspaceSession } from "../../auth/lib/workspace-session";
import { getAtlasClientConfig } from "../../chat/atlas-client";
import { allowChatTurn } from "../../chat/rate-limit";
import { CHAT_SCOPE_HEADER } from "../../chat/types";
import { CONSULTATION_MAX_LENGTH } from "../../consultation/contracts";
import { answerConsultation } from "../../consultation/service";
import { canUseFeature } from "../../entitlement/capability";
import { hasProductAccess } from "../../entitlement/types";
import { readWorkspaceEntitlement } from "../../entitlement/resolver";
import { hasWorkspaceSeat } from "../../entitlement/workspace-authority";
import { readRequestText, RequestBodyTooLarge } from "../../lib/request-body";

export const dynamic = "force-dynamic";

function reply(body: object, status = 200) {
  return Response.json(body, { status, headers: { "cache-control": "private, no-store" } });
}

export async function POST(request: Request) {
  if (!acceptsBrowserOrigin(request, getOidcConfig().appOrigin)) return reply({ error: "origin" }, 403);
  const session = await readWorkspaceSession();
  if (session.status === "development") return reply({ error: "preview" }, 503);
  if (session.status === "unavailable" || session.status === "unconfigured") return reply({ error: "unavailable" }, 503);
  if (session.status !== "ready") return reply({ error: "access" }, session.status === "anonymous" ? 401 : 403);
  if (request.headers.get(CHAT_SCOPE_HEADER) !== session.scopeKey) return reply({ error: "scope" }, 409);

  let question: string, knowledgeQuery: string, webQuery: string, previousQuestions: string[];
  try {
    const body = JSON.parse(await readRequestText(request, 16 * 1024));
    const text = (input: unknown) => {
      if (typeof input !== "string" || input.length > CONSULTATION_MAX_LENGTH) throw Error("Invalid text");
      return input.trim();
    };
    question = text(body.question);
    knowledgeQuery = text(body.knowledgeQuery ?? "") || question;
    webQuery = text(body.webQuery ?? "");
    const prior = body.previousQuestions ?? [];
    if (!question || !Array.isArray(prior) || prior.length > 3) return reply({ error: "question" }, 400);
    previousQuestions = prior.map(text);
  } catch (error) {
    return reply({ error: "question" }, error instanceof RequestBodyTooLarge ? 413 : 400);
  }

  const atlas = getAtlasClientConfig();
  if (!atlas || !process.env.KARDA_API_URL) return reply({ error: "configuration" }, 503);
  try {
    const entitlement = await readWorkspaceEntitlement(session);
    if (!hasProductAccess(entitlement) || !await hasWorkspaceSeat(session)) return reply({ error: "access" }, 403);
    if (webQuery && !canUseFeature(entitlement, "skill:web-search")) return reply({ error: "webAccess" }, 403);
    if (!allowChatTurn(`consultation:${session.workspaceId}:${session.sub}`).allowed) return reply({ error: "rate" }, 429);
    const result = await answerConsultation(atlas, session, entitlement, question, previousQuestions, knowledgeQuery, webQuery);
    const current = await readWorkspaceSession();
    if (current.status !== "ready" || current.scopeKey !== session.scopeKey) return reply({ error: "scope" }, 409);
    return reply(result);
  } catch {
    return reply({ error: "unavailable" }, 503);
  }
}
