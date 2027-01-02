import { test } from "node:test";
import assert from "node:assert/strict";
import { productExperience, productRoutes } from "../framework/product-experience";
import { gateDestination, gateFailureHref, gateLoginHref, gateSignInRedirect, protectedLoginDestination } from "./destination";

test("an anonymous product return tries Accounts silently once and preserves the deep link", () => {
  const destination = "/home/work?page=3&filter=active#recent";
  const login = new URL(gateSignInRedirect("signin", destination, {})!, "https://product.invalid");
  assert.equal(login.pathname, "/auth/login");
  assert.equal(login.searchParams.get("silent"), "1");
  assert.equal(login.searchParams.get("switch"), null);
  const gate = new URL(login.searchParams.get("returnTo")!, login);
  assert.equal(gate.pathname, "/gate");
  assert.equal(gate.searchParams.get("from"), destination);
  assert.equal(gateSignInRedirect("signin", destination, { sso: gate.searchParams.get("sso")! }), undefined);
  assert.equal(gateSignInRedirect("signin", destination, {}, true), undefined);
  assert.equal(gateSignInRedirect("signin", destination, { enter: "1" }, true), gateLoginHref(destination));
  for (const state of ["workspace", "seat-required", "renew", "inactive", "unavailable"] as const) {
    assert.equal(gateSignInRedirect(state, destination, { enter: "1" }), undefined);
  }
});

test("login preserves the original destination for success and failure handling", () => {
  const destination = "/home/work?page=3#recent";
  const login = new URL(gateLoginHref(destination), "https://product.invalid");
  const entry = new URL(login.searchParams.get("returnTo")!, login);
  assert.equal(entry.pathname, "/gate");
  assert.equal(entry.searchParams.get("from"), destination);
  assert.equal(protectedLoginDestination(entry.pathname + entry.search), destination);
  const switchLogin = new URL(gateLoginHref(destination, true), login);
  assert.equal(switchLogin.pathname, login.pathname);
  assert.equal(switchLogin.searchParams.get("switch"), "1");
  assert.equal(switchLogin.searchParams.get("returnTo"), login.searchParams.get("returnTo"));
  assert.equal(login.searchParams.has("switch"), false);
  const failure = new URL(gateFailureHref(entry.pathname + entry.search, "cancelled"), entry);
  assert.equal(failure.searchParams.get("from"), destination);
  assert.equal(failure.searchParams.get("result"), "cancelled");
});

test("gate destinations cannot point to another gate, authentication, APIs or another origin", () => {
  for (const path of ["https://external.invalid", "//external.invalid", "/gate?from=/gate", "/a/../auth/login", "/operations", "/a/../%6fperations/auth/login", "/%61pi", "/%2Fexternal.invalid", "/%5cexternal.invalid", "/%"]) {
    assert.equal(gateDestination(path), "/home", path);
  }
});

test("a successful return can open a page that checks product access", () => {
  for (const path of [
    "/home?assistant=open", "/home/work/record-1?page=2#recent", "/settings", "/chat",
    ...(productExperience.example?.href === productRoutes.play ? ["/play", "/settings/challenge"] : []),
    "/settings/roles?tab=product&filter=a%26b", "/settings/workspace#current", "/home/release-checklist", "/consultation",
  ]) {
    const login = new URL(gateSignInRedirect("signin", path, {})!, "https://product.invalid");
    assert.equal(protectedLoginDestination(login.searchParams.get("returnTo")!), path);
  }

  for (const path of [
    "/platform-check", "/unknown", "/home/work/record/other", "/settings/unknown",
    "/auth/login", "/api/access", "/operations", "/system/frameworks/three-pane", "//other.invalid/home",
    ...(productExperience.example?.href !== productRoutes.play ? ["/play", "/settings/challenge"] : []),
  ]) {
    assert.equal(protectedLoginDestination("/gate?from=" + encodeURIComponent(path)), undefined, path);
  }
  assert.equal(protectedLoginDestination("/gate?from=%2Fhome&from=%2Fhelp"), undefined);
  assert.equal(protectedLoginDestination("/gate?from=%2Fhome&result=unavailable"), undefined);
  assert.equal(protectedLoginDestination("https://other.invalid/gate?from=%2Fhome"), undefined);
});
