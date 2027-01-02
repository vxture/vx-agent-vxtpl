import { BRAND } from "@vxtpl/shared/brand";
import type { WorkspaceSession } from "../auth/lib/workspace-session";
import { assertInternalTarget } from "../lib/internal-target";
import { mintS2S } from "../lib/s2s-token";
import type { ConsultationSource, RetrievalStatus } from "./contracts";
import { knowledgeSources } from "./evidence";

export function knowledgeSupplyOrigin() {
  return process.env.KARDA_API_URL?.trim() || undefined;
}

export async function searchKnowledge(session: Extract<WorkspaceSession, { status: "ready" }>, query: string, requestId: string, signal: AbortSignal): Promise<{ status: RetrievalStatus; sources: ConsultationSource[] }> {
  const origin = knowledgeSupplyOrigin();
  if (!origin) throw Error("Knowledge endpoint unavailable");
  const { token, claims } = await mintS2S("karda", { subjectToken: session.accessToken, signal });
  if (claims.aud !== "karda" || claims.scope !== "tool:karda" || claims.mode !== "obo" ||
      claims.act?.sub !== BRAND.productCode || claims.sub !== session.sub || claims.workspace_id !== session.workspaceId) {
    throw Error("Knowledge ticket scope mismatch");
  }
  const url = assertInternalTarget(`${origin.replace(/\/$/, "")}/api/tools/knowledge_supply`);
  const bundleId = process.env.VXTPL_CONSULTATION_KARDA_BUNDLE_ID?.trim();
  const response = await fetch(url, {
    method: "POST", cache: "no-store", redirect: "error", signal: AbortSignal.any([signal, AbortSignal.timeout(12_000)]),
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({
      action: "invoke",
      invocation: { requestId, action: "search", query, topK: 6, ...(bundleId ? { bundleId } : {}) },
    }),
  });
  if (!response.ok) {
    if (response.status === 403) {
      const failure = await response.json().catch(() => null);
      const status = failure?.error === "supply_scope_required" ? "not_configured" : "denied";
      return { status, sources: [] };
    }
    return { status: "unavailable", sources: [] };
  }
  const body = await response.json();
  if (body?.requestId !== requestId) throw Error("Knowledge response request mismatch");
  const sources = knowledgeSources(body);
  return { status: sources.length ? "found" : "empty", sources };
}
