import assert from "node:assert/strict";
import { createServer } from "node:http";

/** Synthetic issuer + disposable in-memory Redis port. No production identities or external calls. */
export async function registeredSessionCase(api, jose, plane = "workforce") {
  const { privateKey, publicKey } = await jose.generateKeyPair("RS256"), jwk = { ...await jose.exportJWK(publicKey), kid: "vt02-test", alg: "RS256", use: "sig" };
  const env = api.registrationEnvironment(), workforce = plane === "workforce", prefix = workforce ? "/operations/auth" : "/auth";
  const subject = workforce ? "opr_22222222-2222-4222-8222-222222222222" : "usr_22222222-2222-4222-8222-222222222222";
  const clientId = workforce ? env.WORKFORCE_OIDC_CLIENT_ID : env.OIDC_CLIENT_ID, credential = workforce ? env.WORKFORCE_OIDC_CLIENT_SECRET : env.OIDC_CLIENT_SECRET;
  let issuer, nonce, valid = true, assigned = true, actions = [], revision = "3", localRevision = "1", wrongIdentity = false;
  const upstreamCalls = [], server = createServer(async (req, res) => {
    try {
      const chunks = []; for await (const chunk of req) chunks.push(chunk);
      const body = Buffer.concat(chunks).toString("utf8"); upstreamCalls.push(req.url);
      let value;
      switch (req.url) {
        case "/.well-known/openid-configuration": value = { issuer, authorization_endpoint: issuer + "/authorize", token_endpoint: issuer + "/token", jwks_uri: issuer + "/jwks", userinfo_endpoint: issuer + "/userinfo", end_session_endpoint: issuer + "/logout", id_token_signing_alg_values_supported: ["RS256"] }; break;
        case "/jwks": value = { keys: [jwk] }; break;
        case "/token": {
          assert.equal(req.headers.authorization, "Basic " + Buffer.from(clientId + ":" + credential).toString("base64"));
          const form = new URLSearchParams(body); assert.equal(form.get("grant_type"), "authorization_code");
          assert.equal(form.get("redirect_uri"), workforce ? env.WORKFORCE_OIDC_REDIRECT_URI : env.OIDC_REDIRECT_URI); assert.ok(form.get("code_verifier"));
          const staffTicket = workforce !== wrongIdentity;
          const sign = claims => new jose.SignJWT(claims).setProtectedHeader({ alg: "RS256", kid: jwk.kid }).setIssuer(issuer).setAudience(clientId).setSubject(wrongIdentity ? workforce ? "customer-owner" : "opr_33333333-3333-4333-8333-333333333333" : subject).setIssuedAt().setExpirationTime("10m").sign(privateKey);
          value = { token_type: "Bearer", access_token: await sign({ userType: staffTicket ? "operator" : "tenant_user", realm: staffTicket ? "workforce" : "tenant", scope: "openid profile email", roles: staffTicket ? ["owner"] : ["workspace:owner"], sid: "session_fixture", jti: "access_fixture", ...(!staffTicket ? { active_org: "11111111-1111-4111-8111-111111111111", active_workspace: "22222222-2222-4222-8222-222222222222", account_status: "active", name: "Customer Fixture" } : {}) }), id_token: await sign({ sid: "session_fixture", nonce }) }; break;
        }
        case "/oidc/session/status": value = { valid, next_check_at: Math.floor(Date.now() / 1000) + 60 }; break;
        case "/oidc/operations/access": value = { product_id: env.WORKFORCE_PRODUCT_ID, subject, authorized: assigned, role: assigned ? "owner" : null, revision, owner_missing: false }; break;
        default: throw Error("Unexpected fixture request");
      }
      res.writeHead(200, { "content-type": "application/json" }); res.end(JSON.stringify(value));
    } catch { res.writeHead(500); res.end("{}"); }
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  issuer = "http://127.0.0.1:" + server.address().port; env[workforce ? "WORKFORCE_OIDC_ISSUER" : "OIDC_ISSUER"] = issuer;
  const source = api.createProductRegistrationSource("vxtpl", () => env), host = api.createProductPlaneHost(source), read = source.read(plane);
  assert.equal(read.status, "ready"); const reg = read.registration, data = new Map(), groups = new Map(), audits = [];
  const redis = { async eval(script, keys, args) {
    if (script === "return redis.call('GET', KEYS[1])") return data.get(keys[0]) ?? null;
    if (script.includes("600, 'NX'")) { if (data.has(keys[0])) return null; data.set(keys[0], args[0]); return "OK"; }
    if (script.includes(".binding ~= ARGV[1]")) { const raw = data.get(keys[0]); if (!raw || JSON.parse(raw).binding !== args[0]) return false; data.delete(keys[0]); return raw; }
    if (script.includes("SADD") && script.includes("KEYS[3]) == 1")) { if (data.has(keys[2]) || data.has(keys[0])) return 0; data.set(keys[0], args[0]); groups.set(keys[1], [...(groups.get(keys[1]) ?? []), keys[0]]); return 1; }
    if (script.includes("local seen")) { data.set(keys[1], "1"); for (const key of groups.get(keys[0]) ?? []) data.delete(key); groups.delete(keys[0]); return 1; }
    if (script === "return redis.call('DEL', KEYS[1])") return data.delete(keys[0]) ? 1 : 0;
    throw Error("Unexpected fixture Redis operation");
  } };
  const apps = api.mountRegisteredProductPlanes({ source, host, ...(workforce ? { workforce: { redis, presentation: { workforceResources: () => { throw Error("Unused"); }, workforceHistory: () => { throw Error("Unused"); } },
    permissions: () => ({ current: async () => ({ context: { plane: "workforce", partition: reg.namespace, scopeKey: reg.productId, generation: reg.generation, bindingRevision: String(reg.generation) }, subject, platformEligibility: assigned ? "allowed" : "denied", platformRevision: revision, roleRevision: localRevision, roles: ["owner"], actions, scopes: {} }), resourceAllowed: async () => false, audit: async event => { audits.push(event); } }), audit: async event => { audits.push(event); },
  } } : { customer: { redis, presentation: { customer: { resources: () => { throw Error("Unused"); } } }, customerAccess: { binding: async () => { throw Error("C2 not part of this identity fixture"); } } } }) });
  const request = (path, cookie, method = "GET", origin = reg.appOrigin) => new Request(reg.appOrigin + path, { method, headers: { ...(cookie ? { cookie } : {}), origin } });
  const dispatch = req => host.dispatch(plane, req);
  async function login() {
    const start = await dispatch(request(prefix + "/login?returnTo=" + (workforce ? "/home" : "/operations"))); assert.equal(start.status, 303);
    const authorization = new URL(start.headers.get("location")); assert.equal(authorization.searchParams.get("client_id"), clientId);
    assert.equal(authorization.searchParams.get("code_challenge_method"), "S256"); nonce = authorization.searchParams.get("nonce");
    const callback = prefix + "/callback?state=" + authorization.searchParams.get("state") + "&code=fixture-code";
    const binding = start.headers.getSetCookie()[0].split(";")[0];
    assert.equal((await dispatch(request(callback))).status, 400);
    return dispatch(request(callback, binding));
  }
  try {
    const signed = await login(); assert.equal(signed.status, 303); assert.equal(signed.headers.get("location"), workforce ? "/operations" : "/");
    const cookie = signed.headers.getSetCookie().find(value => value.startsWith(reg.cookieName + "=")).split(";")[0];
    if (!workforce) {
      const identity = api.createCustomerIdentity({ source, host, mode: () => "registered" }), id = cookie.slice(cookie.indexOf("=") + 1);
      const context = await identity.context(id); assert.equal(context.user.sub, subject); assert.equal(context.profile.displayName, "Customer Fixture"); assert.ok(context.scopeKey); assert.equal(context.user.isWorkspaceOwner, true);
      assert.equal((await dispatch(request("/auth/logout", cookie, "POST", "https://other.example"))).status, 403);
      const logout = await new jose.SignJWT({ sid: "session_fixture", jti: "logout_fixture", events: { "http://schemas.openid.net/event/backchannel-logout": {} } }).setProtectedHeader({ alg: "RS256", kid: jwk.kid }).setIssuer(issuer).setAudience(clientId).setIssuedAt().setExpirationTime("2m").sign(privateKey);
      const revoke = await dispatch(new Request(reg.appOrigin + "/auth/backchannel-logout", { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ logout_token: logout }) }));
      assert.equal(revoke.status, 204); assert.equal(await identity.context(id), null);
      wrongIdentity = true; assert.equal((await login()).status, 400);
      assert.ok(!upstreamCalls.includes("/oidc/operations/access"));
      return;
    }
    assert.equal((await dispatch(request("/api/operations/access", cookie))).status, 200);
    assert.equal(await apps.workforce.requirePermission(request("/api/operations/access", cookie), "integration.read"), null);
    actions = ["integration.read"]; localRevision = "2";
    assert.ok(await apps.workforce.requirePermission(request("/api/operations/access", cookie), "integration.read"));
    actions = []; localRevision = "3";
    assert.equal(await apps.workforce.requirePermission(request("/api/operations/access", cookie), "integration.read"), null);
    assigned = false; revision = "4";
    const denied = await dispatch(request("/api/operations/access", cookie)); assert.equal((await denied.json()).decision.state, "denied");
    assert.equal((await dispatch(request("/operations/auth/logout", cookie, "POST", "https://other.example"))).status, 403);
    valid = false;
    assert.equal((await dispatch(request("/api/operations/access", cookie))).status, 401);
    assigned = true; valid = true; wrongIdentity = true;
    assert.equal((await login()).status, 400);
    assert.ok(audits.some(event => event.result === "allowed")); assert.ok(audits.some(event => event.result === "denied"));
    assert.ok(upstreamCalls.includes("/token")); assert.ok(upstreamCalls.includes("/jwks"));
  } finally { apps.dispose(); server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); }
}
