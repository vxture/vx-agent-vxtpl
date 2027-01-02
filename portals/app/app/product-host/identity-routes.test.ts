import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
import { NextRequest } from "next/server";
import { Pool } from "pg";
import { config as middlewareConfig, middleware } from "../../middleware";
import { GET as tenantScopeOptions } from "../api/tenant-context/options/route";
import { POST as tenantScopeSwitch } from "../auth/switch-tenant/route";
import { GET as customerAccess } from "../api/access/route";
import { requireProductPage } from "../access/require-product-page";
import { GET as workforceAccess } from "../api/operations/access/route";
import { GET as workforceIntegration } from "../api/operations/integration/route";
import { GET as sampleReport, POST as sampleExecute } from "../api/operations/integration/sample/route";
import { GET as workforceResources } from "../api/operations/[...action]/route";
import { GET as authedStatus } from "../api/status/route";
import { POST as customerBackchannel } from "../auth/backchannel-logout/route";
import { GET as customerCallback } from "../auth/callback/route";
import { GET as customerEvents } from "../auth/events/route";
import { GET as customerLogin } from "../auth/login/route";
import { POST as customerLogout } from "../auth/logout/route";
import { GET as customerSession } from "../auth/session/route";
import { GET as workforceAuth, POST as workforceAuthPost } from "../operations/auth/[...action]/route";
import { readWorkforceEntryGate } from "../operations/entry-access";
import { operationsPaths, operationsSections } from "../operations/catalog";
import { hasLauncherRecommendation, launcherConfigurationPath } from "../operations/launcher-settings";
import { operationsSampleHref } from "../operations/integration/check-bindings";
import { registrationEnvironment } from "./registration.fixture";
import { productPlanes, productRegistrations } from "./runtime";

function environment(t: TestContext, values: Record<string, string | undefined>) {
  for (const [key, value] of Object.entries(values)) {
    const previous = process.env[key];
    t.after(() => {
      if (previous === undefined) delete process.env[key];
      else process.env[key] = previous;
    });
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
}

const origin = "http://127.0.0.1:4000";
const request = (path: string, method = "GET") => new Request(origin + path, {
  method,
  headers: { cookie: "customer_session=opaque; operator_session=opaque" },
});

test("workforce auth bypasses the customer page gate without widening the matcher to sibling routes", () => {
  for (const url of ["/favicon-operations.ico", "/platform-check", ...Object.values(operationsPaths),
    ...operationsSections.map(page => page.href), "/operations/integration/verification?check=c3.report",
    "/operations/auth/login", "/operations/auth/callback", "/api/operations/access"]) {
    assert.equal(unstable_doesMiddlewareMatch({ config: middlewareConfig, url }), false, url);
  }
  for (const url of ["/workspace", "/operations-extra", "/operations/configuration", "/operations/integration-extra", "/operations/help-extra", "/operations/authentication"]) {
    assert.equal(unstable_doesMiddlewareMatch({ config: middlewareConfig, url }), true, url);
  }
});

test("anonymous document navigations skip the gate before silent login", t => {
  environment(t, {
    OIDC_RP_ENABLED: "on",
    VXTPL_IDENTITY_RUNTIME: "legacy",
    OIDC_CLIENT_SECRET: "fixture",
    OIDC_REDIRECT_URI: origin + "/auth/callback",
    RP_SESSION_COOKIE_NAME: "customer_session",
  });
  const url = origin + "/home/work?page=3&filter=a%26b";
  const document = (cookie?: string) => new NextRequest(url, {
    headers: { "sec-fetch-mode": "navigate", ...(cookie ? { cookie } : {}) },
  });

  const initial = middleware(document());
  assert.equal(initial.status, 307);
  assert.equal(initial.headers.get("cache-control"), "no-store");
  const login = new URL(initial.headers.get("location")!);
  assert.equal(login.pathname, "/auth/login");
  assert.equal(login.searchParams.get("silent"), "1");
  const gate = new URL(login.searchParams.get("returnTo")!, origin);
  assert.equal(gate.searchParams.get("sso"), "tried");
  assert.equal(gate.searchParams.get("from"), "/home/work?page=3&filter=a%26b");

  assert.equal(middleware(document("customer_session=opaque")).headers.get("x-middleware-next"), "1");
  const expectGate = (response: Response) => {
    const redirect = new URL(response.headers.get("location")!);
    assert.equal(response.status, 307);
    assert.equal(redirect.origin, document().nextUrl.origin);
    assert.equal(redirect.pathname, "/gate");
    assert.equal(redirect.searchParams.get("from"), "/home/work?page=3&filter=a%26b");
  };
  expectGate(middleware(document("vx_sso_tried=1")));
  expectGate(middleware(new NextRequest(url, { headers: { rsc: "1", "sec-fetch-mode": "cors" } })));
  delete process.env.OIDC_CLIENT_SECRET;
  expectGate(middleware(document()));
});

test("unmounted registered routes fail closed with no cookie or redirect", async t => {
  environment(t, { ...registrationEnvironment(), VXTPL_IDENTITY_RUNTIME: "registered", STATUS_PAGE: "authed" });
  const responses = await Promise.all([
    workforceAuth(request("/operations/auth/login")),
    workforceAuth(request("/operations/auth/callback")),
    workforceAuthPost(request("/operations/auth/backchannel-logout", "POST")),
    workforceAccess(request("/api/operations/access")),
    workforceResources(request("/api/operations/resources")),
    customerLogin(request("/auth/login")),
    tenantScopeOptions(request("/api/tenant-context/options")),
    tenantScopeSwitch(request("/auth/switch-tenant", "POST")),
    customerCallback(request("/auth/callback")),
    customerLogout(request("/auth/logout", "POST")),
    customerBackchannel(request("/auth/backchannel-logout", "POST")),
    customerEvents(request("/auth/events")),
    customerSession(request("/auth/session")),
    customerAccess(),
    authedStatus(),
  ]);
  for (const response of responses) {
    assert.equal(response.status, 503);
    assert.equal(response.headers.get("cache-control"), "no-store");
    assert.equal(response.headers.get("location"), null);
    assert.equal(response.headers.get("set-cookie"), null);
  }
  assert.equal((await responses[0].json()).plane, "workforce");
});

test("a protected page returns to the gate with its destination when the customer session service is unavailable", async t => {
  environment(t, { ...registrationEnvironment(), VXTPL_IDENTITY_RUNTIME: "registered", DEPLOY_STAGE: "production" });
  await assert.rejects(
    requireProductPage("/home/work", Promise.resolve({ page: "2", filter: ["active", "recent"] })),
    { digest: "NEXT_REDIRECT;replace;/gate?from=%2Fhome%2Fwork%3Fpage%3D2%26filter%3Dactive%26filter%3Drecent;307;" },
  );
  const response = await customerAccess();
  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), { status: "unavailable", reason: "session" });
});

test("only the local development workspace can open a product page without OIDC", async t => {
  environment(t, { VXTPL_IDENTITY_RUNTIME: undefined, OIDC_RP_ENABLED: "off", DEPLOY_STAGE: "dev" });
  await requireProductPage("/home");

  process.env.DEPLOY_STAGE = "production";
  await assert.rejects(requireProductPage("/home"), { digest: "NEXT_REDIRECT;replace;/gate?from=%2Fhome;307;" });
  assert.deepEqual(await (await customerAccess()).json(), { status: "unconfigured" });
});

test("legacy tenant scope routes require an authenticated member and same-origin switch", async t => {
  environment(t, { VXTPL_IDENTITY_RUNTIME: "legacy", OIDC_RP_ENABLED: "off", DEPLOY_STAGE: "dev" });
  const options = await tenantScopeOptions(request("/api/tenant-context/options"));
  assert.equal(options.status, 401);
  assert.equal(options.headers.get("cache-control"), "private, no-store");
  const body = new URLSearchParams({
    organizationId: "10000000-0000-4000-a000-000000000200",
    workspaceId: "10000000-0000-4000-a000-000000000210",
    returnTo: "/home",
  });
  const choose = (source: string, value: URLSearchParams) => tenantScopeSwitch(new Request(origin + "/auth/switch-tenant", {
    method: "POST", headers: { origin: source }, body: value,
  }));
  assert.equal((await choose("https://other.example", body)).status, 403);
  const anonymous = await choose(origin, body);
  assert.equal(anonymous.status, 401);
  assert.equal(anonymous.headers.get("set-cookie"), null);
  body.append("workspaceId", body.get("workspaceId")!);
  assert.equal((await choose(origin, body)).status, 400);
});

test("with a trusted mount each Next route dispatches to its own plane", async t => {
  environment(t, { ...registrationEnvironment(), VXTPL_IDENTITY_RUNTIME: "registered" });
  for (const plane of ["customer", "workforce"] as const) {
    const read = productRegistrations.read(plane);
    assert.equal(read.status, "ready");
    t.after(productPlanes.mount(read.registration, {
      owns: () => true,
      async handleMounted(incoming) {
        return Response.json({ plane, path: new URL(incoming.url).pathname, method: incoming.method });
      },
      dispose() {},
    }));
  }
  const customer = await customerLogin(request("/auth/login?plane=workforce"));
  const choices = await tenantScopeOptions(request("/api/tenant-context/options"));
  const change = await tenantScopeSwitch(request("/auth/switch-tenant", "POST"));
  assert.deepEqual(await choices.json(), { plane: "customer", path: "/api/tenant-context/options", method: "GET" });
  assert.deepEqual(await change.json(), { plane: "customer", path: "/auth/switch-tenant", method: "POST" });
  const staff = await workforceAuth(request("/operations/auth/callback?plane=customer"));
  const access = await workforceAccess(request("/api/operations/access"));
  const revoke = await workforceAuthPost(request("/operations/auth/backchannel-logout", "POST"));
  assert.deepEqual(await customer.json(), { plane: "customer", path: "/auth/login", method: "GET" });
  assert.deepEqual(await staff.json(), { plane: "workforce", path: "/operations/auth/callback", method: "GET" });
  assert.deepEqual(await access.json(), { plane: "workforce", path: "/api/operations/access", method: "GET" });
  assert.deepEqual(await revoke.json(), { plane: "workforce", path: "/operations/auth/backchannel-logout", method: "POST" });
});

test("integration reports require a current workforce grant and return only observations", async t => {
  environment(t, registrationEnvironment());
  const read = productRegistrations.read("workforce");
  assert.equal(read.status, "ready");
  const path = "/api/operations/integration";
  assert.equal((await workforceIntegration(request(path))).status, 503);

  let granted = false;
  let accessReads = 0;
  let directoryReads = 0;
  let configurationAllowed = false;
  let duringDirectory = () => {};
  t.after(productPlanes.mount(read.registration, {
    owns: incoming => [path, launcherConfigurationPath].includes(new URL(incoming.url).pathname),
    async handleMounted() { throw Error("Unexpected route dispatch"); },
    async configurationAccess(incoming, permission, resource) {
      assert.equal(new URL(incoming.url).pathname, launcherConfigurationPath);
      assert.equal(permission, "configuration.read");
      assert.equal(resource, "launcher");
      return configurationAllowed ? { sessionId: "private-session", subject: "private-subject", stamp: "2" } : null;
    },
    async integrationAccess(incoming, permission) {
      accessReads++;
      assert.equal(permission, "integration.read");
      assert.equal(incoming.method, "GET");
      assert.equal(new URL(incoming.url).origin, origin);
      return granted && incoming.headers.get("cookie")?.includes("operator_session=")
        ? { sessionId: "private-session", revision: "2" } : null;
    },
    async readWorkforceDirectory() {
      directoryReads++;
      duringDirectory();
      return { state: "ready", members: [] };
    },
    dispose() {},
  }));
  assert.equal((await workforceIntegration(request(path))).status, 403);
  const overviewPath = path + "?view=overview";
  assert.equal((await workforceIntegration(request(overviewPath))).status, 403);
  granted = true;
  assert.equal((await workforceIntegration(new Request(origin + path))).status, 403);
  assert.equal((await workforceIntegration(new Request(origin + path, {
    headers: { cookie: "customer_session=opaque" },
  }))).status, 403);
  assert.equal((await workforceIntegration(request(path + "?check=atlas.chat"))).status, 400);
  assert.equal((await workforceIntegration(request(path + "?check=workforce.members&check=workforce.access"))).status, 400);
  assert.equal((await workforceIntegration(request(overviewPath + "&check=workforce.members"))).status, 400);
  assert.equal((await workforceIntegration(request(overviewPath + "&view=overview"))).status, 400);

  const priorAccessReads = accessReads;
  const overview = await workforceIntegration(request(overviewPath));
  assert.equal(overview.status, 200);
  assert.equal(overview.headers.get("cache-control"), "private, no-store");
  const { parseOperationsOverview } = await import("@vxturestudio/app-framework/contracts");
  const snapshot = parseOperationsOverview(await overview.json());
  assert.deepEqual(snapshot.capabilities, { state: "not_configured", observedAt: null, data: null });
  assert.doesNotMatch(snapshot.scopeKey, /private-session/);
  assert.equal(accessReads - priorAccessReads, 1);
  assert.equal(directoryReads, 0);
  assert.equal(snapshot.configuration.state, hasLauncherRecommendation ? "denied" : "not_configured");

  if (hasLauncherRecommendation) {
    configurationAllowed = true;
    environment(t, { DATABASE_URL: "postgresql://local-fixture@127.0.0.1:1/configuration" });
    const query = t.mock.method(Pool.prototype, "query", async () => ({ rows: [{ revision: "4", values: {} }] }));
    const withConfiguration = await workforceIntegration(request(overviewPath));
    const loaded = parseOperationsOverview(await withConfiguration.json());
    assert.equal(loaded.configuration.state, "ready");
    assert.deepEqual(loaded.configuration.data, { revision: 4 });
    assert.equal(query.mock.callCount(), 1);

    query.mock.mockImplementation(async () => {
      configurationAllowed = false;
      return { rows: [{ revision: "4", values: {} }] };
    });
    const revoked = parseOperationsOverview(await (await workforceIntegration(request(overviewPath))).json());
    assert.equal(revoked.configuration.state, "denied");
  }

  const response = await workforceIntegration(request(path));
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("cache-control"), "private, no-store");
  const payload = await response.text();
  assert.doesNotMatch(payload, /private-session|operator-registration|accounts.example/);
  const { observations } = JSON.parse(payload);
  assert.equal(observations.find((item: { id: string }) => item.id === "workforce.access").state, "passed");
  assert.equal(observations.find((item: { id: string }) => item.id === "c3.reserve").detail, "verification_planned");
  assert.equal(observations.find((item: { id: string }) => item.id === "c3.ack").detail, "verification_planned");
  assert.equal(observations.find((item: { id: string }) => item.id === "atlas.chat").state, "not_checked");
  assert.equal(observations.find((item: { id: string }) => item.id === "atlas.catalog").detail, "customer_identity_binding_required");
  assert.equal(directoryReads, 1);

  const singleCheck = await workforceIntegration(request(path + "?check=workforce.members"));
  assert.equal(singleCheck.status, 200);
  assert.deepEqual((await singleCheck.json()).observations.map((item: { id: string }) => item.id), ["workforce.members"]);
  duringDirectory = () => { granted = false; };
  assert.equal((await workforceIntegration(request(path + "?check=workforce.members"))).status, 403);
  granted = true;
  duringDirectory = () => { process.env.WORKFORCE_CONFIG_GENERATION = "2"; };
  assert.equal((await workforceIntegration(request(path + "?check=workforce.members"))).status, 503);
});

test("supported diagnostics land on the matching sample in the operations plane", () => {
  for (const [check, probe] of [
    ["c3.report", "c3-replay"], ["atlas.chat", "atlas-inference"],
    ["atlas.model", "atlas-model-inference"], ["runos.execution", "runos-invoke"],
  ]) {
    const target = new URL(operationsSampleHref(check)!, origin);
    assert.equal(target.pathname, "/operations/integration/sample");
    assert.equal(target.hash, `#probe-${probe}`);
  }
  for (const id of ["c3.ack", "c3.reserve", "c3.gauge", "atlas.data"]) {
    assert.equal(operationsSampleHref(id), undefined);
  }
});

test("acceptance report and execution require separate workforce permissions", async t => {
  environment(t, registrationEnvironment());
  const read = productRegistrations.read("workforce");
  assert.equal(read.status, "ready");
  const path = "/api/operations/integration/sample";
  const permissions: string[] = [];
  let execute = false;
  t.after(productPlanes.mount(read.registration, {
    owns: incoming => new URL(incoming.url).pathname === path,
    async handleMounted() { throw Error("Unexpected route dispatch"); },
    async integrationAccess(incoming, permission) {
      permissions.push(permission);
      assert.equal(incoming.method, permission === "integration.read" ? "GET" : "POST");
      const cookie = incoming.headers.get("cookie");
      return (permission === "integration.read" || execute) && cookie?.includes("operator_session=")
        ? { sessionId: "staff", revision: "1" } : null;
    },
    dispose() {},
  }));

  const customerOnly = { cookie: "customer_session=opaque" };
  assert.equal((await sampleReport(new Request(origin + path, { headers: customerOnly }))).status, 403);
  assert.equal((await sampleExecute(new Request(origin + path, { method: "POST", headers: customerOnly }))).status, 403);
  assert.equal((await sampleExecute(request(path, "POST"))).status, 403);
  assert.deepEqual(permissions, ["integration.read", "integration.execute", "integration.execute"]);

  execute = true;
  assert.equal((await sampleExecute(request(path, "POST"))).status, 400);
  const crossOrigin = new Request(origin + path, {
    method: "POST", headers: { origin: "https://other.example", cookie: "operator_session=opaque" },
  });
  assert.equal((await sampleExecute(crossOrigin)).status, 403);
  assert.equal(permissions.length, 4);
});

test("public status retains monitoring signals without technical acceptance details", async t => {
  environment(t, {
    STATUS_PAGE: "public", DATABASE_URL: undefined, REDIS_URL: undefined, OIDC_ISSUER: "https://private-issuer.example",
    ATLAS_API_URL: "https://atlas.example", RUNOS_API_URL: "https://runos.example",
  });
  const response = await authedStatus();
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.deepEqual(Object.keys(body).sort(), ["capability", "chat", "data", "identity"]);
  assert.deepEqual(body.data, { database: { reachable: null }, redis: { reachable: null } });
  assert.equal(body.chat.atlasApiConfigured, true);
  assert.equal(body.capability.runosApiConfigured, true);
});

test("the unspecified mode retains the customer runtime default", async t => {
  environment(t, { VXTPL_IDENTITY_RUNTIME: undefined, DEPLOY_STAGE: "dev", OIDC_RP_ENABLED: "off" });
  const response = await customerAccess();
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { status: "open", reason: "dev-no-oidc" });
});

test("the operations landing checks its own access decision and fails closed on other responses", async t => {
  environment(t, { ...registrationEnvironment(), VXTPL_IDENTITY_RUNTIME: "registered" });
  assert.equal(await readWorkforceEntryGate(null), "unavailable");
  const read = productRegistrations.read("workforce");
  assert.equal(read.status, "ready");
  let result: { status?: number; decision: Record<string, unknown> } = {
    status: 401, decision: { state: "login", plane: "workforce", reason: "sign-in" },
  };
  t.after(productPlanes.mount(read.registration, {
    owns: request => new URL(request.url).pathname === "/api/operations/access",
    async handleMounted(request) {
      assert.equal(new URL(request.url).origin, origin);
      assert.equal(request.headers.get("cookie"), "operator_session=opaque");
      return Response.json({ decision: result.decision }, { status: result.status });
    },
    dispose() {},
  }));
  const check = () => readWorkforceEntryGate("operator_session=opaque");
  assert.equal(await check(), "signin");
  result = { decision: { state: "denied", plane: "workforce", reason: "unassigned" } };
  assert.equal(await check(), "permission-required");
  const allowed = { state: "allowed", plane: "workforce", scopeKey: "operations", generation: 1, authorityRevision: "2" };
  result = { decision: allowed };
  assert.equal(await check(), null);
  result = { status: 401, decision: allowed };
  assert.equal(await check(), "unavailable");
  result = { decision: { ...allowed, plane: "customer" } };
  assert.equal(await check(), "unavailable");
  result = { decision: {} };
  assert.equal(await check(), "unavailable");
});

test("registered callback failures return to the owning gate and clear handshake cookies", async t => {
  environment(t, { ...registrationEnvironment(), VXTPL_IDENTITY_RUNTIME: "registered" });
  for (const plane of ["customer", "workforce"] as const) {
    const read = productRegistrations.read(plane);
    assert.equal(read.status, "ready");
    t.after(productPlanes.mount(read.registration, {
      owns: () => true,
      async handleMounted(incoming) {
        const status = new URL(incoming.url).searchParams.has("retry") ? 503 : 400;
        const returnTo = plane === "customer" ? "/gate?from=%2Fhome%2Fwork%3Fpage%3D3" : "/operations/integration?domain=models";
        return Response.json({ error: status === 503 ? "authentication_failed" : "cancelled", returnTo }, {
          status, headers: { "set-cookie": "binding=; Max-Age=0; Path=/; HttpOnly" },
        });
      },
      dispose() {},
    }));
  }
  for (const [route, path, gate] of [
    [customerCallback, "/auth/callback", "/gate"],
    [workforceAuth, "/operations/auth/callback", "/operations/integration"],
  ] as const) {
    for (const [query, state] of [["", "cancelled"], ["?retry=1", "unavailable"]] as const) {
      const response = await route(request(path + query));
      assert.equal(response.status, 303);
      const target = new URL(response.headers.get("location")!, origin);
      assert.equal(target.pathname, gate);
      assert.equal(target.searchParams.get("result"), state);
      if (gate === "/gate") assert.equal(target.searchParams.get("from"), "/home/work?page=3");
      else assert.equal(target.searchParams.get("domain"), "models");
      assert.equal(response.headers.get("cache-control"), "no-store");
      assert.match(response.headers.getSetCookie()[0], /Max-Age=0/);
    }
  }
});
