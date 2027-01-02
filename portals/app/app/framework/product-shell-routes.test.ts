import assert from "node:assert/strict";
import { test } from "node:test";
import { operationsCatalog, operationsPaths, operationsSections } from "../operations/catalog";
import { productRoutes } from "./product-experience";
import { productShellRoute } from "./product-shell-routes";
import { settingsItems, settingsModule, settingsOverviewItems, settingsSidebarSections, settingsTitle } from "./settings-catalog";

test("customer header context follows the owning section and leaves home for the tenant picker", () => {
  const home = productShellRoute("customer", productRoutes.home);
  assert.equal(home.sectionLabel, undefined);
  const work = productShellRoute("customer", productRoutes.work);
  const detail = productShellRoute("customer", productRoutes.work + "/sample");
  assert.equal(detail.activePath, work.activePath);
  assert.ok(work.sectionLabel);
  assert.equal(detail.sectionLabel, work.sectionLabel);
  const consultation = productShellRoute("customer", productRoutes.consultation);
  assert.equal(consultation.sectionLabel, consultation.destinations.find(item => item.href === productRoutes.consultation)?.label);
  assert.equal(productShellRoute("customer", productRoutes.settings).sectionLabel, settingsTitle);
});

test("configuration links and section metadata use the same routes", () => {
  const sidebar = settingsSidebarSections.flatMap(group => group.items);
  assert.deepEqual(settingsSidebarSections.map(group => group.id), ["settings-home", "scope", "product"]);
  assert.deepEqual(sidebar.map(item => item.href), settingsModule.pages.map(page => page.href));
  assert.deepEqual(settingsOverviewItems.map(item => item.href), settingsItems.map(item => item.href));
  assert.deepEqual(settingsModule.pages.map(page => page.navigation), [false, false, false, false, false]);
  assert.equal(sidebar[0].href, productRoutes.settings);
});

test("the operations catalog keeps dedicated pages out of the generic section route", () => {
  const pages = operationsCatalog.modules.flatMap(module => module.pages);
  const home = pages.find(page => page.id === operationsCatalog.homePageId);
  assert.equal(home?.href, operationsPaths.home);
  assert.deepEqual(pages.map(page => page.href).length, new Set(pages.map(page => page.href)).size);
  for (const section of operationsSections) {
    assert.ok(pages.includes(section));
  }
  for (const href of [operationsPaths.help, operationsPaths.sample, operationsPaths.verification]) {
    const entry = pages.find(page => page.href === href);
    assert.ok(entry && "navigation" in entry && entry.navigation === false);
    assert.ok(!operationsSections.some(page => page.href === href));
  }
});
