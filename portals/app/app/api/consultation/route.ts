import { getOidcConfig } from "../../auth/lib/config";
import { acceptsBrowserOrigin } from "../../auth/lib/request-origin";
import { responseServerTiming } from "../../auth/lib/server-timing";
import { readWorkspaceSession } from "../../auth/lib/workspace-session";
import { getAtlasClientConfig } from "../../chat/atlas-client";
import { allowChatTurn } from "../../chat/rate-limit";
import { CHAT_SCOPE_HEADER } from "../../chat/types";
import { CONSULTATION_MAX_LENGTH } from "../../consultation/contracts";
import { knowledgeSupplyOrigin } from "../../consultation/karda.server";
import { answerConsultation, type ConsultationTiming } from "../../consultation/service";
import { canUseFeature } from "../../entitlement/capability";
import { hasProductAccess } from "../../entitlement/types";
import { readWorkspaceEntitlement } from "../../entitlement/resolver";
import { hasWorkspaceSeat } from "../../entitlement/workspace-authority";
import { readRequestText, RequestBodyTooLarge } from "../../lib/request-body";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const timing: ConsultationTiming = responseServerTiming("vxtpl-consultation");
  function reply(body: object, status = 200) {
    const response = Response.json(body, { status, headers: { "cache-control": "private, no-store" } });
    timing.apply(response);
    return response;
  }

  if (!acceptsBrowserOrigin(request, getOidcConfig().appOrigin)) return reply({ error: "origin" }, 403);
  const session = await timing.measure("session", readWorkspaceSession);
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
  if (!atlas || !knowledgeSupplyOrigin()) return reply({ error: "configuration" }, 503);
  try {
    const entitlement = await timing.measure("access", async () => {
      const current = await readWorkspaceEntitlement(session);
      return hasProductAccess(current) && await hasWorkspaceSeat(session) ? current : null;
    });
    if (!entitlement) return reply({ error: "access" }, 403);
    if (webQuery && !canUseFeature(entitlement, "skill:web-search")) return reply({ error: "webAccess" }, 403);
    if (!allowChatTurn(`consultation:${session.workspaceId}:${session.sub}`).allowed) return reply({ error: "rate" }, 429);
    const result = await answerConsultation(atlas, session, entitlement,
      { question, previousQuestions, knowledgeQuery, webQuery }, request.signal, timing);
    const current = await timing.measure("scope", readWorkspaceSession);
    if (current.status !== "ready" || current.scopeKey !== session.scopeKey) return reply({ error: "scope" }, 409);
    return reply(result);
  } catch {
    return reply({ error: "unavailable" }, 503);
  }
}
