import { test } from "node:test";
import assert from "node:assert/strict";
import { createProductBootstrap } from "./bootstrap";
import { createProductPlaneHost } from "./plane-host";
import { createProductRegistrationSource } from "./registration";
import { registrationEnvironment } from "./registration.fixture";

test("trusted startup single-flights installation and requires selected plane mounts", async () => {
  const env = registrationEnvironment(), source = createProductRegistrationSource("vxtpl", () => env), host = createProductPlaneHost(source);
  let calls = 0, disposals = 0;
  const bootstrap = createProductBootstrap({ source, host, selected: () => ["workforce"], async install() {
    calls++; await Promise.resolve(); const read = source.read("workforce"); if (read.status !== "ready") throw Error();
    const release = host.mount(read.registration, { owns: () => true, handleMounted: async () => new Response(), dispose() { disposals++; } });
    return { dispose: release };
  } });
  assert.deepEqual(await Promise.all([bootstrap.start(), bootstrap.start()]), [true, true]); assert.equal(calls, 1); assert.equal(bootstrap.status(), "ready");
  bootstrap.reset(); assert.equal(host.ready("workforce"), false); assert.equal(disposals, 1);
  assert.equal(await bootstrap.start(), true); assert.equal(calls, 2);
  env.WORKFORCE_CONFIG_GENERATION = "2"; assert.equal(await bootstrap.start(), false); assert.equal(bootstrap.status(), "unavailable");
  bootstrap.dispose(); bootstrap.dispose(); assert.equal(disposals, 2); assert.equal(await bootstrap.start(), false);
});
test("startup discards mounts after rotation or dispose during asynchronous installation", async () => {
  for (const reason of ["rotation", "dispose"] as const) {
    const env = registrationEnvironment(), source = createProductRegistrationSource("vxtpl", () => env), host = createProductPlaneHost(source); let disposed = 0;
    const bootstrap = createProductBootstrap({ source, host, selected: () => ["workforce"], async install() {
      const read = source.read("workforce"); if (read.status !== "ready") throw Error();
      const release = host.mount(read.registration, { owns: () => true, handleMounted: async () => new Response(), dispose() { disposed++; } });
      await Promise.resolve(); if (reason === "rotation") env.WORKFORCE_CONFIG_GENERATION = "2"; else bootstrap.dispose();
      return { dispose: release };
    } });
    assert.equal(await bootstrap.start(), false); assert.equal(host.ready("workforce"), false); assert.equal(disposed, 1);
    assert.equal(bootstrap.status(), reason === "dispose" ? "disposed" : "unavailable");
  }
});
test("startup cannot report success with absent registration or runtime", async () => {
  const env = registrationEnvironment(), source = createProductRegistrationSource("vxtpl", () => env), host = createProductPlaneHost(source);
  let calls = 0;
  const bootstrap = createProductBootstrap({ source, host, selected: () => ["workforce"], async install() { calls++; return { dispose() {} }; } });
  env.WORKFORCE_OIDC_RP_ENABLED = "off"; assert.equal(await bootstrap.start(), false); assert.equal(calls, 0);
  env.WORKFORCE_OIDC_RP_ENABLED = "on"; assert.equal(await bootstrap.start(), false); assert.equal(calls, 1);
});
