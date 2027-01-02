import assert from "node:assert/strict";
import { test } from "node:test";
import { BRAND } from "@vxtpl/shared/brand";
import { EMPTY_PROFILE } from "../auth/lib/claims";
import type { WorkspaceSession } from "../auth/lib/workspace-session";
import { responseServerTiming } from "../auth/lib/server-timing";
import { makeEntitlement } from "../entitlement/resolver";
import { resetS2STokenCache } from "../lib/s2s-token";
import { answerConsultation, type ConsultationTiming } from "./service";

test("consultation skips model calls without evidence and keeps evidence when generation fails", async t => {
  const environment = {
    OIDC_ISSUER: "http://accounts.internal", OIDC_CLIENT_ID: BRAND.productCode,
    OIDC_CLIENT_SECRET: "fixture-only", KARDA_API_URL: "http://karda.internal",
    VXTPL_CONSULTATION_KARDA_BUNDLE_ID: "",
  };
  for (const [name, value] of Object.entries(environment)) {
    const original = process.env[name];
    process.env[name] = value;
    t.after(() => original === undefined ? delete process.env[name] : process.env[name] = original);
  }
  t.after(resetS2STokenCache);
  const workspaceId = "consultation-fixture";
  const subject = "reader-fixture";
  const claims = { aud: "karda", scope: "tool:karda", mode: "obo", sub: subject, act: { sub: BRAND.productCode }, workspace_id: workspaceId };
  const token = ["fixture", Buffer.from(JSON.stringify(claims)).toString("base64url"), "signature"].join(".");
  const session: Extract<WorkspaceSession, { status: "ready" }> = {
    status: "ready", workspaceId, sub: subject, scopeKey: "scope-fixture", accessToken: "subject-fixture", sessionId: "session-fixture",
    user: {
      sub: subject, roles: [], activeOrg: null, activeOrgType: null, activeOrgName: null,
      activeWorkspace: workspaceId, activeWorkspaceName: null, accountStatus: "active", canManage: false, isWorkspaceOwner: false,
    },
    profile: EMPTY_PROFILE,
  };
  let knowledgeFound = false;
  let knowledgeFailure: string | undefined;
  let mismatchedReceipt = false;
  let expectedBundle: string | undefined;
  let catalogReady = false;
  let completionValid = false;
  const toolCalls: string[] = [];
  t.mock.method(globalThis, "fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input));
    init?.signal?.throwIfAborted();
    toolCalls.push(url.pathname);
    switch (url.pathname) {
      case "/oidc/token":
        return Response.json({ access_token: token, expires_in: 300 });
      case "/api/tools/knowledge_supply": {
        assert.equal(new Headers(init?.headers).get("authorization"), "Bearer " + token);
        const body = JSON.parse(String(init?.body));
        const requestId = body.invocation?.requestId;
        assert.match(requestId, /^[a-f0-9-]{36}$/);
        assert.deepEqual(body, {
          action: "invoke", invocation: {
            action: "search", requestId, query: "Inspection", topK: 6,
            ...(expectedBundle ? { bundleId: expectedBundle } : {}),
          },
        });
        if (knowledgeFailure) return Response.json({ error: knowledgeFailure, requestId }, { status: 403 });
        return Response.json({
          requestId: mismatchedReceipt ? "unexpected-request" : requestId,
          format: "karda-knowledge-supply/v1",
          items: knowledgeFound ? [{ verificationState: "reviewed_release", releaseId: "release-fixture", body: "Supplier inspection" }] : [],
        });
      }
      case "/v1/model-routes":
        return catalogReady ? Response.json({ endpoints: [{ endpointCode: "chat/default", category: "chat", state: "active" }] })
          : Response.json({ code: "PROVIDER_UNAVAILABLE" }, { status: 503 });
      case "/v1/chat":
        return Response.json({ message: { content: JSON.stringify({
          paragraphs: [{ text: "Review supplier inspection.", citations: [completionValid ? "K1" : "W1"] }], gaps: [],
        }) } });
      default: throw Error("Unexpected provider call");
    }
  });

  const entitlement = makeEntitlement(workspaceId, BRAND.productCode, { tier: "pro", status: "active" });
  const query = (signal: AbortSignal = new AbortController().signal) => {
    const timing: ConsultationTiming = responseServerTiming("consultation-fixture");
    return answerConsultation({ baseUrl: "http://atlas.internal" }, session, entitlement,
      { question: "Inspect the supplier", previousQuestions: [], knowledgeQuery: "Inspection", webQuery: "" }, signal, timing);
  };

  assert.equal((await query()).retrieval.knowledge, "empty");
  assert.ok(!toolCalls.includes("/v1/model-routes"));
  knowledgeFailure = "supply_scope_required";
  assert.equal((await query()).retrieval.knowledge, "not_configured");
  knowledgeFailure = "supply_scope_denied";
  assert.equal((await query()).retrieval.knowledge, "denied");
  knowledgeFailure = undefined;

  knowledgeFound = true;
  mismatchedReceipt = true;
  const mismatched = await query();
  assert.equal(mismatched.retrieval.knowledge, "unavailable");
  assert.deepEqual(mismatched.sources, []);
  assert.ok(!toolCalls.includes("/v1/model-routes"));
  mismatchedReceipt = false;

  expectedBundle = "01111111-1111-4111-8111-111111111111";
  process.env.VXTPL_CONSULTATION_KARDA_BUNDLE_ID = expectedBundle;
  const noCatalog = await query();
  assert.equal(noCatalog.sources[0]?.id, "K1");
  assert.deepEqual(noCatalog.paragraphs, []);
  assert.ok(!toolCalls.includes("/v1/chat"));

  catalogReady = true;
  const invalidCitation = await query();
  assert.equal(invalidCitation.sources[0]?.id, "K1");
  assert.deepEqual(invalidCitation.paragraphs, []);
  completionValid = true;
  assert.deepEqual((await query()).paragraphs[0]?.citations, ["K1"]);

  const calls = toolCalls.length;
  const controller = new AbortController();
  controller.abort();
  await assert.rejects(query(controller.signal), /aborted/i);
  assert.equal(toolCalls.length, calls);
});
