import assert from "node:assert/strict";
import test from "node:test";
import { currentLauncherKey, getProductLauncher, type LauncherCatalog } from "./product-launcher-model";

test("launcher identifies one destination by longest complete path segment", () => {
  const catalog: LauncherCatalog = { shortcuts: [{ key: "home", href: "/home", label: "Home", icon: "home", exact: true }],
    groups: [{ key: "work", title: "Work", items: [
      { key: "parent", href: "/work", label: "Work", icon: "folder" },
      { key: "child", href: "/work/items", label: "Items", icon: "folder" },
    ] }] };
  assert.equal(currentLauncherKey(catalog, "/home"), "home");
  assert.equal(currentLauncherKey(catalog, "/home/other"), undefined);
  assert.equal(currentLauncherKey(catalog, "/work/items/123"), "child");
  assert.equal(currentLauncherKey(catalog, "/work/itemsmith"), "parent");
  assert.equal(currentLauncherKey(catalog, "/worker"), undefined);
});

test("disabled destinations are not selected and groups can be empty", () => {
  assert.equal(currentLauncherKey({ shortcuts: [], groups: [] }, "/"), undefined);
  assert.equal(currentLauncherKey({ shortcuts: [{ key: "blocked", label: "Blocked", href: "/", icon: "home", disabled: true }], groups: [] }, "/"), undefined);
});

test("both locales preserve stable destination identity without carrying record context", () => {
  const items = (locale: "zh-CN" | "en-US") => {
    const c = getProductLauncher(locale);
    return [...c.shortcuts, ...c.groups.flatMap(g => g.items)];
  };
  const en = items("en-US");
  const zh = items("zh-CN");
  assert.deepEqual(en.map(i => [i.key, i.href]), zh.map(i => [i.key, i.href]));
  assert.equal(new Set(en.map(i => i.key)).size, en.length);
  for (const item of en) {
    assert.ok(item.href.startsWith("/"));
    assert.doesNotMatch(item.href, /[?#]/);
    assert.equal(currentLauncherKey(getProductLauncher("en-US"), item.href), item.key);
  }
});

test("development examples stay out of the default product catalog", () => {
  const hrefs = (enabled: boolean) => {
    const c = getProductLauncher("en-US", enabled);
    return [...c.shortcuts, ...c.groups.flatMap(g => g.items)].map(i => i.href);
  };
  assert.equal(hrefs(false).some(href => href.startsWith("/system/")), false);
  assert.equal(hrefs(true).some(href => href.startsWith("/system/frameworks/")), true);
});
