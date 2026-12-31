import assert from "node:assert/strict";
import { test } from "node:test";
import { resetChatRate } from "../../chat/rate-limit";
import { executeChatTurn } from "../../chat/http";
import { resetChatResolver } from "../../chat/resolver";
import { CHAT_SCOPE_HEADER } from "../../chat/types";
import { resetS2STokenCache } from "../../lib/s2s-token";
import { GET as GET_ASSISTANT } from "../assistant/[operation]/route";
import { GET, POST } from "./route";

// Route flow

test("chat discovers a new Atlas route, rechecks it at send time, and fails closed", async (t) => {
  const environment = {
    DEPLOY_STAGE: "dev",
    OIDC_RP_ENABLED: "off",
    OIDC_ISSUER: "http://accounts.internal",
    OIDC_CLIENT_ID: "vxtpl",
    OIDC_CLIENT_SECRET: "fixture-only",
    ATLAS_API_URL: "http://atlas.internal",
    MOCK_TIER: "pro",
    DATABASE_URL: "",
  };
  const original = Object.entries(environment).map(([key]) => [key, process.env[key]] as const);
  Object.assign(process.env, environment);
  t.after(() => {
    for (const [key, value] of original) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    resetChatRate();
    resetChatResolver();
    resetS2STokenCache();
  });

  const newRoute = "workspace-dialogue";
  const chatCalls: { endpointCode?: string; modelCode?: string }[] = [];
  const directCode = "granted-chat-model";
  const grantedModel = {
    modelCode: directCode, modelName: "Granted chat model", provider: "fixture",
    protocol: "openai", capabilities: [], state: "active", modelType: "chat", deprecatedAt: null,
  };
  const jwt = Buffer.from(JSON.stringify({ workspace_id: "ws_local_dev" })).toString("base64url");
  const token = `fixture.${jwt}.signature`;
  let granted = true;
  let directlyGranted = true;
  let readable = true;
  let catalogCalls = 0;
  let inferenceUnavailable = false;
  let inferenceRateLimited = false;
  let failedTaskId: string | undefined;
  t.mock.method(globalThis, "fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
    switch (String(input)) {
      case "http://accounts.internal/oidc/token":
        return Response.json({ access_token: token, expires_in: 300 });
      case "http://atlas.internal/v1/model-routes":
        catalogCalls++;
        assert.equal(new Headers(init?.headers).get("authorization"), `Bearer ${token}`);
        return readable ? Response.json({ endpoints: [
          { endpointCode: "chat/default", category: "chat", state: "inactive" },
          { endpointCode: "chat/documents", category: "embedding", state: "active" },
          { endpointCode: "chat/ghost", category: null, state: "missing" },
          ...(granted ? [{ endpointCode: newRoute, category: "chat", state: "active" }] : []),
        ] }) : Response.json({ code: "TEMPORARY_ERROR" }, { status: 503 });
      case "http://atlas.internal/v1/models?scope=caller":
        catalogCalls++;
        assert.equal(new Headers(init?.headers).get("authorization"), `Bearer ${token}`);
        return Response.json(directlyGranted ? [grantedModel,
          { ...grantedModel, modelCode: "embedding-fixture", modelType: "embedding" },
        ] : []);
      case "http://atlas.internal/v1/chat": {
        assert.equal(new Headers(init?.headers).get("authorization"), `Bearer ${token}`);
        const { endpointCode, modelCode, taskId } = JSON.parse(String(init?.body));
        chatCalls.push(modelCode ? { modelCode } : { endpointCode });
        assert.ok(Boolean(modelCode) !== Boolean(endpointCode));
        if (inferenceRateLimited) {
          return Response.json({ code: "RATE_LIMITED", message: "slow down", retryable: true, retryAfterMs: 1500 }, { status: 429 });
        }
        if (inferenceUnavailable) {
          failedTaskId = taskId;
          return Response.json({ code: "PROVIDER_UNAVAILABLE", requestId: "failed-receipt" }, { status: 502 });
        }
        return Response.json({ message: { role: "assistant", content: "Reply" }, modelCode: "serving-model", id: "receipt" });
      }
      default:
        throw new Error(`Unexpected request: ${String(input)}`);
    }
  });

  // Catalog and turn assertions

  const turn = (modelCode?: string, target?: { modelCode?: string; endpointCode?: string }) => new Request("http://localhost/api/chat", {
    method: "POST",
    headers: { [CHAT_SCOPE_HEADER]: "development" },
    body: JSON.stringify({ history: [{ role: "user", content: "Hello" }], modelCode, target, taskId: "untrusted-id" }),
  });
  const send = (...args: Parameters<typeof turn>) => POST(turn(...args));

  const readCatalog = () => GET(new Request("http://localhost/api/chat"));
  const assistantResponse = await GET(new Request("http://localhost/api/chat?view=assistant"));
  assert.equal(assistantResponse.status, 200);
  assert.equal(assistantResponse.headers.get("cache-control"), "no-store");
  const assistant = await assistantResponse.json();
  assert.deepEqual(Object.keys(assistant).sort(), ["assistantScope", "atlasSource", "productAccess", "scopeKey", "skills"]);
  assert.equal(assistant.assistantScope.key, "scope:development");
  assert.equal(assistant.assistantScope.plane, "customer");
  assert.match(assistant.assistantScope.deploymentId, /^local-assistant-/);
  const crossOriginBootstrap = await GET(new Request("http://localhost/api/chat?view=assistant", {
    headers: { "sec-fetch-site": "cross-site" },
  }));
  assert.equal(crossOriginBootstrap.status, 403);
  const legacyAssistant = await GET_ASSISTANT(new Request("http://localhost/api/assistant/context", {
    headers: { [CHAT_SCOPE_HEADER]: "development" },
  }), { params: Promise.resolve({ operation: "context" }) });
  assert.equal(legacyAssistant.status, 200);
  assert.deepEqual((await legacyAssistant.json()).scope, assistant.assistantScope);

  delete process.env.MOCK_TIER;
  const blockedAssistant = await (await GET(new Request("http://localhost/api/chat?view=assistant"))).json();
  assert.equal(blockedAssistant.productAccess, false);
  assert.equal(blockedAssistant.assistantScope, null);
  process.env.MOCK_TIER = "pro";
  assert.equal(assistant.scopeKey, "development");
  assert.equal(assistant.productAccess, true);
  assert.equal(assistant.atlasSource, "live");
  assert.equal(catalogCalls, 0);

  const catalog = await (await readCatalog()).json();
  assert.deepEqual(assistant.skills, catalog.skills);
  assert.equal(catalogCalls, 2);
  assert.deepEqual(catalog.models, [{ code: newRoute, label: newRoute, allowed: true, requiredTier: "pro" }]);
  assert.equal(catalog.defaultModelCode, newRoute);
  assert.equal(catalog.atlasSource, "live");
  assert.deepEqual(catalog.atlasDirectModels, [{ code: directCode, name: grantedModel.modelName, provider: grantedModel.provider }]);
  const callsBeforeSkillCheck = catalogCalls;
  const crossSite = await POST(new Request("http://localhost/api/chat", { method: "POST",
    headers: { "sec-fetch-site": "cross-site" }, body: "{}" }));
  assert.equal(crossSite.status, 403);
  const tooLarge = await POST(new Request("http://localhost/api/chat", { method: "POST",
    body: JSON.stringify({ oversized: "x".repeat(64 * 1024) }) }));
  assert.equal(tooLarge.status, 413);
  resetChatRate();
  const skill = await POST(new Request("http://localhost/api/chat", {
    method: "POST",
    headers: { [CHAT_SCOPE_HEADER]: "development" },
    body: JSON.stringify({ history: [{ role: "user", content: "Summarize this" }],
      skillCode: "summarize", taskId: "fake-task", approvedSkill: "summarize" }),
  }));
  assert.equal(skill.status, 403);
  assert.equal((await skill.json()).code, "SKILL_CONFIRMATION_REQUIRED");
  assert.equal(catalogCalls, callsBeforeSkillCheck);
  assert.deepEqual(chatCalls, []);
  resetChatRate();
  assert.equal((await send("chat/documents")).status, 403);
  assert.equal((await (await send()).json()).message.content, "Reply");
  assert.equal((await send(newRoute)).status, 200);

  process.env.MOCK_TIER = "starter";
  const starter = await (await readCatalog()).json();
  assert.equal(starter.defaultModelCode, null);
  assert.deepEqual(starter.atlasDirectModels, []);
  assert.equal(starter.atlasDirectRequiredTier, "pro");
  assert.equal((await send(newRoute)).status, 403);
  process.env.MOCK_TIER = "pro";

  granted = false;
  assert.deepEqual((await (await readCatalog()).json()).models, []);
  const denied = await send(newRoute);
  assert.equal(denied.status, 403);
  assert.equal((await denied.json()).code, "MODEL_NOT_GRANTED");

  readable = false;
  const unavailable = await send();
  assert.equal(unavailable.status, 503);
  assert.equal((await unavailable.json()).code, "MODEL_CATALOG_UNAVAILABLE");
  resetChatRate();
  const directOnly = await (await readCatalog()).json();
  assert.equal(directOnly.atlasRouteCatalogAvailable, false);
  assert.equal(directOnly.atlasDirectModels[0].code, directCode);
  assert.equal((await send(undefined, { modelCode: directCode })).status, 200);
  process.env.MOCK_TIER = "starter";
  assert.equal((await send(undefined, { modelCode: directCode })).status, 403);
  process.env.MOCK_TIER = "pro";
  assert.equal((await send(undefined, { modelCode: "embedding-fixture" })).status, 403);
  assert.equal((await send(undefined, { modelCode: directCode, endpointCode: newRoute })).status, 400);
  directlyGranted = false;
  assert.equal((await send(undefined, { modelCode: directCode })).status, 403);
  assert.deepEqual(chatCalls, [{ endpointCode: newRoute }, { endpointCode: newRoute }, { modelCode: directCode }]);

  directlyGranted = true;
  inferenceUnavailable = true;
  resetChatRate();
  const failure = await send(undefined, { modelCode: directCode });
  assert.equal(failure.status, 502);
  const { evidence } = await failure.json();
  assert.ok(failedTaskId);
  assert.notEqual(failedTaskId, "untrusted-id");
  assert.equal(evidence.taskId, failedTaskId);
  assert.equal(evidence.atlasRequestId, "failed-receipt");
  assert.equal(evidence.atlasErrorCode, "PROVIDER_UNAVAILABLE");

  const taskId = "vxtpl-00000000-0000-4000-8000-000000000001";
  const input = { history: [{ role: "user" as const, content: "Hello" }], target: { modelCode: directCode } };
  const callsBeforeScopeCheck = chatCalls.length;
  const wrongScope = await executeChatTurn("different-scope", input, { taskId });
  assert.equal(wrongScope.ok, false);
  assert.equal(wrongScope.status, 409);
  assert.equal(wrongScope.body.code, "WORKSPACE_CHANGED");
  assert.equal(chatCalls.length, callsBeforeScopeCheck);

  const durableFailure = await executeChatTurn("development", input, { taskId });
  assert.equal(durableFailure.ok, false);
  assert.equal(durableFailure.status, 502);
  assert.equal(failedTaskId, taskId);
  assert.equal(durableFailure.body.evidence?.taskId, taskId);
  assert.equal(durableFailure.body.evidence?.atlasRequestId, "failed-receipt");

  resetChatRate();
  inferenceRateLimited = true;
  const limited = await send(undefined, { modelCode: directCode });
  assert.equal(limited.status, 429);
  assert.equal(limited.headers.get("retry-after"), "2");
  assert.equal(limited.headers.get("cache-control"), "no-store");
  assert.equal((await limited.json()).retryAfterMs, 1500);
});
