import type { Plane } from "@vxturestudio/app-framework/contracts";
import { createProductCatalog } from "@vxturestudio/app-framework/shell";
import type { ProductLauncherGroup, ProductLauncherItem } from "@vxturestudio/app-framework/shell/react";
import type { IconName, ShellNavSection } from "@vxture/design-system";
import { productRoutes } from "./product-experience";
import { customerCatalog, type CatalogDefinition } from "./customer-catalog";
import { managementPages, previewModule } from "./preview-catalog";
import { settingsModule, settingsSidebarSections, settingsTitle } from "./settings-catalog";
import { operationsCatalog } from "../operations/catalog";
import { defaultRecommendation, recommendationTags, type RecommendationLevel } from "../operations/launcher-settings";

const workRecord = {
  id: "work-record", kind: "detail", shell: "page", label: "\u5de5\u4f5c\u8be6\u60c5",
} as const;

function project(definition: CatalogDefinition) {
  const catalog = createProductCatalog(definition).project({ permissions: [] });
  const pageDefinitions = new Map(definition.modules.flatMap(module =>
    module.pages.map(page => [page.id, page] as const),
  ));
  const launcherShortcuts: ProductLauncherItem[] = [];
  const launcherGroups: ProductLauncherGroup[] = [];
  for (const group of catalog.groups) {
    const items: ProductLauncherItem[] = [];
    for (const page of group.pages) {
      const icon = page.icon as IconName;
      const launcher = pageDefinitions.get(page.id)?.launcher;
      const item = { key: page.id, icon: launcher?.icon ?? icon };
      if (launcher?.placement === "shortcut") launcherShortcuts.push(item);
      else items.push(launcher?.placement === "new-tab" ? { ...item, newTab: true } : item);
    }
    if (items.length) launcherGroups.push({ key: group.id, label: group.label, items });
  }
  const recommendedGroups = ([0, 1, 2, 3] as const).map(level => {
    if (level === 0 || !launcherGroups.some(group => group.items.some(item => item.key === "play"))) return launcherGroups;
    const tags = recommendationTags(level);
    return launcherGroups.map(group => group.items.some(item => item.key === "play")
      ? { ...group, items: group.items.map(item => item.key === "play" ? { ...item, tags } : item) }
      : group);
  });
  return { catalog, pageDefinitions, launcherShortcuts, recommendedGroups, destinations: catalog.navigation };
}

const layouts = {
  customer: project(customerCatalog),
  workforce: project(operationsCatalog),
};
const preview = project({ ...customerCatalog, modules: [...customerCatalog.modules, previewModule] });

const fallbackPage = { id: "product-page", kind: "overview", shell: "page" } as const;

function layoutFor(plane: Plane, developerPreview: boolean) {
  return plane === "customer" && developerPreview ? preview : layouts[plane];
}

function resolvePage(plane: Plane, pathname: string, layout: ReturnType<typeof layoutFor>) {
  return plane === "customer" && pathname.startsWith(productRoutes.work + "/")
    ? workRecord
    : layout.catalog.resolve(pathname) ?? fallbackPage;
}

export function customerAssistantLabel(pathname: string, developerPreview = false) {
  const page = resolvePage("customer", pathname, layoutFor("customer", developerPreview));
  return "label" in page ? page.label : undefined;
}

export function productShellRoute(plane: Plane, pathname: string, developerPreview = false, recommendation: RecommendationLevel = defaultRecommendation) {
  const layout = layoutFor(plane, developerPreview);
  const { catalog, destinations, launcherShortcuts, recommendedGroups } = layout;
  const navigation = { destinations, launcherShortcuts, launcherGroups: recommendedGroups[recommendation] };
  const home = catalog.home!.href;
  const page = resolvePage(plane, pathname, layout);
  const ownsRightPanel = layout.pageDefinitions.get(page.id)?.ownsRightPanel === true;
  const active = catalog.active(page === workRecord ? productRoutes.work : pathname);
  if (page === workRecord) {
    return { home, ...navigation, activePath: productRoutes.work, page, sectionLabel: active?.label, ownsRightPanel };
  }
  if ("moduleId" in page && page.moduleId === settingsModule.id) {
    return {
      home, ...navigation,
      sidebar: { sections: settingsSidebarSections, id: "settings", domainName: settingsTitle },
      activePath: pathname,
      page,
      sectionLabel: settingsTitle,
      ownsRightPanel,
    };
  }
  const management = layout === preview && managementPages.some(item => item.href === pathname);
  const sections: ShellNavSection[] = management ? [
    { id: "framework-tables", title: "Tables", items: managementPages.map(({ href, title, icon }) => ({ href, label: title, icon })) },
    { id: "framework-examples", title: "Examples", items: [
      { href: productRoutes.frameworks, label: "Framework catalogue", icon: "squares-four" },
    ] },
  ] : [];
  const activePath = management ? pathname : active?.href ?? pathname;
  const sectionLabel = pathname === home ? undefined : active?.label ?? ("label" in page ? page.label : undefined);
  return { home, ...navigation, activePath, page, sectionLabel, ownsRightPanel, ...(management ? { sidebar: { sections, id: "management" } } : {}) };
}
