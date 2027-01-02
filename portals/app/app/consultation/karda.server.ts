import { BRAND } from "@vxtpl/shared/brand";
import type { WorkspaceSession } from "../auth/lib/workspace-session";
import { assertInternalTarget } from "../lib/internal-target";
import { mintS2S } from "../lib/s2s-token";
import { knowledgeSources } from "./evidence";

export async function searchKnowledge(session: Extract<WorkspaceSession, { status: "ready" }>, query: string, requestId: string, signal: AbortSignal) {
  const origin = process.env.KARDA_API_URL;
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
    body: JSON.stringify({ action: "search", requestId, query, topK: 6, ...(bundleId ? { bundleId } : {}) }),
  });
  if (!response.ok) return { status: response.status === 403 ? "denied" as const : "unavailable" as const, sources: [] };
  const sources = knowledgeSources(await response.json());
  return { status: sources.length ? "found" as const : "empty" as const, sources };
}
