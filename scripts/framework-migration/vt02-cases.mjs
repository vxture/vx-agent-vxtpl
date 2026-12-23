import assert from "node:assert/strict";

function fixture(api) {
  const env = api.registrationEnvironment(), source = api.createProductRegistrationSource("vxtpl", () => env);
  const read = source.read("workforce"); assert.equal(read.status, "ready");
  const reg = read.registration, subject = "opr_22222222-2222-4222-8222-222222222222";
  const association = { productId: reg.productId, subject, authorized: true, role: "owner", revision: "3", ownerMissing: false };
  let fact = { context: { plane: "workforce", partition: reg.namespace, scopeKey: reg.productId, generation: reg.generation, bindingRevision: String(reg.generation) }, subject, platformEligibility: "allowed", platformRevision: "3", roleRevision: "4", roles: ["owner"], scopes: {} };
  const audits = [], port = { current: async () => fact, resourceAllowed: async () => false, audit: async event => { audits.push(event); } };
  const policy = api.createProductOperationsPolicy({ source, registration: reg, permissions: () => port, audit: async () => {} });
  return { env, source, reg, association, policy, port, audits, fact: () => fact, set: changes => { fact = { ...fact, ...changes }; } };
}

export const vt02Cases = [
  ["central owner alone grants no product action; explicit local actions and audit work", async api => {
    const f = fixture(api); assert.equal(await f.policy.permits(f.association, "integration.read", null), false);
    assert.equal(f.audits[0].result, "denied");
    f.set({ actions: ["integration.read"] }); assert.equal(await f.policy.permits(f.association, "integration.read", null), true);
    assert.equal(await f.policy.permits(f.association, "integration.execute", null), false);
    assert.equal(await f.policy.permits(f.association, "unknown.action", null), false);
  }],
  ["operator qualification cannot be supplied by customer/foreign/stale product facts", async api => {
    for (const change of [{ subject: "customer-owner" }, { platformRevision: "2" }, { context: { plane: "customer" } }, { context: { plane: "workforce", partition: "other" } }]) {
      const f = fixture(api); f.set({ actions: ["integration.read"], ...change });
      await assert.rejects(f.policy.permits(f.association, "integration.read", null));
    }
    const f = fixture(api); assert.equal(await f.policy.permits({ ...f.association, productId: "other" }, "integration.read", null), false);
    assert.equal(await f.policy.permits({ ...f.association, authorized: false }, "integration.read", null), false);
  }],
  ["revocation while auditing prevents authorization and rotation invalidates policy", async api => {
    const f = fixture(api); f.set({ actions: ["integration.read"] });
    f.port.audit = async () => { f.set({ platformEligibility: "denied", roleRevision: "5" }); };
    assert.equal(await f.policy.permits(f.association, "integration.read", null), false);
    f.env.WORKFORCE_OIDC_CLIENT_SECRET = "rotated-test-credential";
    assert.equal(await f.policy.permits(f.association, "integration.read", null), false);
  }],
  ["resource actions require current relation and command grants; no global fallback", async api => {
    const f = fixture(api); f.set({ actions: ["configuration.read", "configuration.manage", "members.grant"] });
    assert.equal(await f.policy.permits(f.association, "configuration.read", null), false);
    assert.equal(await f.policy.permits(f.association, "configuration.read", "setting"), false);
    f.port.resourceAllowed = async (_fact, resource) => resource.type === "configuration" && resource.key === "setting";
    assert.equal(await f.policy.permits(f.association, "configuration.read", "setting"), true);
    assert.equal(await f.policy.permits(f.association, "configuration.manage", "setting"), true);
    assert.equal(await f.policy.permits(f.association, "members.grant", "customer"), false);
  }],
  ["the local permission store receives the exact action and target", async api => {
    const f = fixture(api), calls = [];
    const policy = api.createProductOperationsPolicy({
      source: f.source, registration: f.reg,
      permissions: (association, action, resource) => {
        calls.push([association.subject, action, resource]);
        return f.port;
      },
      audit: async () => {},
    });
    f.set({ actions: ["integration.read", "configuration.read"] });
    f.port.resourceAllowed = async () => true;
    assert.equal(await policy.permits(f.association, "integration.read", null), true);
    assert.equal(await policy.permits(f.association, "configuration.read", "setting"), true);
    assert.equal(await policy.permits(f.association, "configuration.read", null), false);
    assert.deepEqual(calls, [
      [f.association.subject, "integration.read", null],
      [f.association.subject, "configuration.read", "setting"],
    ]);
  }],
  ["local permission stamp changes during command check stop execution", async api => {
    const f = fixture(api); f.set({ actions: ["integration.execute"] });
    let count = 0; f.port.audit = async () => { if (++count === 1) f.set({ roleRevision: "5" }); };
    await assert.rejects(f.policy.permits(f.association, "integration.execute", null), error => error.code === "context_changed");
  }],
  ["registered shared workforce runtime mounts actual product routes without borrowing customer session", async api => {
    const f = fixture(api), host = api.createProductPlaneHost(f.source);
    const apps = api.mountRegisteredProductPlanes({ source: f.source, host, workforce: {
      redis: { eval: async () => { throw Error("No session access expected"); } },
      permissions: () => f.port, audit: async () => {},
      presentation: { workforceResources: () => { throw Error("Unauthenticated"); }, workforceHistory: () => { throw Error("Unauthenticated"); } },
    } });
    try {
      const request = path => new Request("http://127.0.0.1:4000" + path, { headers: { cookie: "customer_session=owner" } });
      const session = await host.dispatch("workforce", request("/operations/auth/session"));
      assert.equal(session.status, 200); assert.deepEqual(await session.json(), { schemaVersion: 1, plane: "workforce", status: "anonymous", scopeKey: null, person: null });
      assert.equal((await host.dispatch("workforce", request("/api/access"))).status, 404);
      assert.equal((await host.dispatch("workforce", request("/api/operations/resources"))).status, 403);
      f.env.WORKFORCE_CONFIG_GENERATION = "2";
      assert.equal((await host.dispatch("workforce", request("/operations/auth/session"))).status, 503);
    } finally { apps.dispose(); }
  }],
  ["mount failure rolls back prior shared runtimes", async api => {
    const f = fixture(api), host = api.createProductPlaneHost(f.source);
    assert.throws(() => api.mountRegisteredProductPlanes({ source: f.source, host,
      customer: { redis: { eval: async () => null }, presentation: { customer: { resources: () => { throw Error("Unused"); } } }, customerAccess: { binding: async () => { throw Error("Unused"); } } },
      workforce: { redis: {}, presentation: {}, permissions: () => f.port, audit: async () => {} } }));
    assert.equal(await host.dispatch("customer", new Request("http://127.0.0.1:4000/auth/session")), null);
    assert.equal((await host.dispatch("workforce", new Request("http://127.0.0.1:4000/operations/auth/session"))).status, 503);
  }],
  ["both registered planes coexist with separate anonymous DTOs and exact route ownership", async api => {
    const f = fixture(api), host = api.createProductPlaneHost(f.source), redis = { eval: async () => { throw Error("Unexpected session lookup"); } };
    const apps = api.mountRegisteredProductPlanes({ source: f.source, host,
      customer: { redis, presentation: { customer: { resources: () => { throw Error("Unused"); } } }, customerAccess: { binding: async () => { throw Error("Unused"); } } },
      workforce: { redis, presentation: { workforceResources: () => { throw Error("Unused"); }, workforceHistory: () => { throw Error("Unused"); } }, permissions: () => f.port, audit: async () => {} } });
    try {
      assert.notEqual(apps.customer.namespace, apps.workforce.namespace);
      assert.notEqual(apps.customer.cookieName, apps.workforce.cookieName);
      const customer = await host.dispatch("customer", new Request("http://127.0.0.1:4000/auth/session")); assert.equal((await customer.json()).plane, "customer");
      const workforce = await host.dispatch("workforce", new Request("http://127.0.0.1:4000/operations/auth/session")); assert.equal((await workforce.json()).plane, "workforce");
      for (const path of ["/auth/session", "/operations%2fauth/session", "/api/access"]) assert.equal((await host.dispatch("workforce", new Request("http://127.0.0.1:4000" + path))).status, 404);
      assert.equal((await host.dispatch("customer", new Request("http://127.0.0.1:4000/operations/auth/session"))).status, 404);
    } finally { apps.dispose(); }
  }],
  ["trusted startup installs the actual registered composition and releases both plane mounts", async api => {
    const f = fixture(api), host = api.createProductPlaneHost(f.source), redis = { eval: async () => null };
    let opened = 0, disposed = 0;
    const bootstrap = api.createProductIdentityBootstrap({ source: f.source, host, customerMode: "registered",
      openRedis: async () => { opened++; return { redis, dispose: () => { disposed++; } }; },
      customer: { presentation: { customer: { resources: () => { throw Error("Unused"); } } }, customerAccess: { binding: async () => { throw Error("Unused"); } } },
      workforce: { presentation: { workforceResources: () => { throw Error("Unused"); }, workforceHistory: () => { throw Error("Unused"); } }, permissions: () => f.port, audit: async () => {} } });
    assert.deepEqual(await Promise.all([bootstrap.start(), bootstrap.start()]), [true, true]);
    assert.equal(opened, 1); assert.equal(host.ready("customer"), true); assert.equal(host.ready("workforce"), true);
    const identity = api.createCustomerIdentity({ source: f.source, host, mode: () => "registered" });
    assert.equal(identity.cookieName(), "customer_session");
    assert.equal(await identity.context("a".repeat(43)), null);
    bootstrap.dispose(); assert.equal(host.ready("customer"), false); assert.equal(host.ready("workforce"), false);
    assert.equal(disposed, 1);
    assert.throws(() => identity.cookieName());
    assert.throws(() => api.createProductIdentityBootstrap({ source: f.source, host, customerMode: "registered" }));
  }],
  ["Redis startup failure can retry, and mount failure unwinds Redis and prior plane mounts", async api => {
    const f = fixture(api), host = api.createProductPlaneHost(f.source);
    let opened = 0, disposed = 0, workforceMounts = 0;
    const bootstrap = api.createProductIdentityBootstrap({ source: f.source, customerMode: "registered",
      host: { ...host, mount(reg, app) {
        if (reg.plane === "workforce") { workforceMounts++; throw Error("Fixture mount failure"); }
        return host.mount(reg, app);
      } },
      openRedis: async () => {
        if (++opened === 1) throw Error("Fixture Redis outage");
        return { redis: { eval: async () => null }, dispose: () => { disposed++; } };
      },
      customer: { presentation: { customer: { resources: () => { throw Error("Unused"); } } }, customerAccess: { binding: async () => { throw Error("Unused"); } } },
      workforce: { presentation: { workforceResources: () => { throw Error("Unused"); }, workforceHistory: () => { throw Error("Unused"); } }, permissions: () => f.port, audit: async () => {} } });
    assert.equal(await bootstrap.start(), false);
    assert.equal(bootstrap.status(), "unavailable");
    assert.equal(disposed, 0);
    assert.equal(await bootstrap.start(), false);
    assert.equal(opened, 2); assert.equal(disposed, 1); assert.equal(workforceMounts, 1);
    assert.equal(host.ready("customer"), false); assert.equal(host.ready("workforce"), false);
  }],
];
