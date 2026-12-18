import { test } from "node:test";
import assert from "node:assert/strict";
import { createProductRegistrationSource } from "./registration";
import { createProductPlaneHost } from "./plane-host";
import { registrationEnvironment } from "./registration.fixture";

test("operations denies customer cookies and forged query/body identity when no registered runtime is mounted", async () => {
  const env = registrationEnvironment(); env.WORKFORCE_OIDC_RP_ENABLED = "off";
  const host = createProductPlaneHost(createProductRegistrationSource("vxtpl", () => env));
  const response = await host.dispatch("workforce", new Request("http://127.0.0.1:4000/api/operations/access?plane=customer", { headers: { cookie: "customer_session=owner" } }));
  assert.equal(response?.status, 503); assert.equal(response?.headers.get("cache-control"), "no-store");
  assert.deepEqual(await response!.json(), { schemaVersion: 1, plane: "workforce", status: "unavailable", reason: "registration-unavailable" });
  assert.equal(await host.dispatch("customer", new Request("http://127.0.0.1:4000/api/access")), null);
});
test("rotation during a request discards the old response; stale mounts cannot be used or recreated", async () => {
  const env = registrationEnvironment(), source = createProductRegistrationSource("vxtpl", () => env), host = createProductPlaneHost(source);
  const read = source.read("workforce"); if (read.status !== "ready") throw Error();
  let disposed = 0;
  const runtime = { owns: () => true, dispose() { disposed++; }, async handleMounted() { env.WORKFORCE_CONFIG_GENERATION = "2"; return Response.json({ secretResult: true }); } };
  host.mount(read.registration, runtime);
  const request = new Request("http://127.0.0.1:4000/api/operations/access");
  const first = await host.dispatch("workforce", request); assert.equal(first?.status, 503); assert.ok(!JSON.stringify(await first!.json()).includes("secretResult"));
  assert.equal((await host.dispatch("workforce", request))?.status, 503); assert.equal(disposed, 1);
  assert.throws(() => host.mount(read.registration, runtime));
});
test("fixed route ownership is checked before invoking the bound shared runtime", async () => {
  const env = registrationEnvironment(), source = createProductRegistrationSource("vxtpl", () => env), host = createProductPlaneHost(source);
  const read = source.read("workforce"); if (read.status !== "ready") throw Error();
  let called = 0, disposed = 0;
  const release = host.mount(read.registration, { owns: request => new URL(request.url).pathname === "/api/operations/access", async handleMounted() { called++; return Response.json({ plane: "workforce" }); }, dispose() { disposed++; } });
  assert.equal((await host.dispatch("workforce", new Request("http://127.0.0.1:4000/api/access")))?.status, 404); assert.equal(called, 0);
  assert.equal((await host.dispatch("workforce", new Request("http://127.0.0.1:4000/api/operations/access")))?.status, 200);
  release(); release(); assert.equal(disposed, 1);
});
