import assert from "node:assert/strict";
import { test } from "node:test";
import { operationsCatalog, operationsOverviewEntries, operationsPaths, operationsSections } from "../operations/catalog";
import { productExperience, productRoutes } from "./product-experience";
import { customerAssistantLabel, productShellRoute } from "./product-shell-routes";
import { threePanePreviewPath } from "./preview-catalog";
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
  assert.ok(settingsModule.pages.every(page => page.navigation === false));
  assert.equal(settingsItems.some(item => item.id === "challenge"), !!productExperience.example);
  assert.equal(sidebar[0].href, productRoutes.settings);
});

test("customer navigation reuses launcher groups and reads right panel ownership from registered pages", () => {
  const home = productShellRoute("customer", productRoutes.home, false, 1);
  const consultation = productShellRoute("customer", productRoutes.consultation, false, 1);
  assert.strictEqual(consultation.launcherGroups, home.launcherGroups);
  assert.equal(consultation.ownsRightPanel, true);
  assert.equal(home.ownsRightPanel, false);
  assert.equal(customerAssistantLabel(productRoutes.consultation), consultation.sectionLabel);
  assert.equal(productShellRoute("customer", threePanePreviewPath, true).ownsRightPanel, true);
  assert.equal(productShellRoute("customer", threePanePreviewPath).ownsRightPanel, false);
  const high = productShellRoute("customer", productRoutes.home, false, 3);
  const recommendation = high.launcherGroups.flatMap(group => group.items).find(item => item.key === "play");
  if (productExperience.example?.href === productRoutes.play) {
    assert.equal(recommendation?.tags?.length, 3);
    const abilities = home.launcherGroups.find(group => group.key === "product");
    assert.ok(abilities);
    assert.strictEqual(high.launcherGroups.find(group => group.key === "product"), abilities);
  } else {
    assert.strictEqual(high.launcherGroups, home.launcherGroups);
    assert.equal(recommendation, undefined);
  }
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

test("workforce overview and Launcher expose the same implemented sections", () => {
  const route = productShellRoute("workforce", operationsPaths.home);
  const exposed = route.destinations.map(item => item.href).filter(href => href !== operationsPaths.home);
  assert.deepEqual(new Set(exposed), new Set(operationsOverviewEntries.map(item => item.href)));
  assert.equal(exposed.includes("/operations/config-general"), productExperience.example?.href === productRoutes.play);
  for (const section of operationsSections.filter(page => !page.enabled)) {
    assert.equal(productShellRoute("workforce", section.href).page.id, section.id);
  }
});
