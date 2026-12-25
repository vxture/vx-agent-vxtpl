import type { Plane } from "@vxturestudio/app-framework/contracts";
import { createProductCatalog, type ProductCatalogDefinition, type ProductPageDefinition } from "@vxturestudio/app-framework/shell";
import type { ProductLauncherGroup } from "@vxturestudio/app-framework/shell/react";
import type { IconName, ShellNavSection } from "@vxture/design-system";
import { productExperience, productRoutes, showTenantPlatformOverview } from "./product-experience";
import { managementPages, previewModule } from "./preview-catalog";
import { settingsGroups, settingsHref, settingsItems, settingsOverviewLabel, settingsTitle } from "./settings-catalog";
import { operationsHref, operationsModules } from "../operations/catalog";

type Page = ProductPageDefinition & { readonly icon: IconName };
const workRecord = {
  id: "work-record", kind: "detail", shell: "workspace",
} as const;

const settingsPage: Page = {
  id: "settings", label: settingsTitle, icon: "settings", href: productRoutes.settings,
  description: "\u67e5\u770b\u5de5\u4f5c\u7a7a\u95f4\u548c\u4ea7\u54c1\u914d\u7f6e",
  kind: "overview", shell: "workspace", navigation: false,
};
const settingsPages: Page[] = [settingsPage, ...settingsItems.map((item): Page => ({
  ...item, id: `settings-${item.id}`, href: settingsHref(item.id),
  parentId: settingsPage.id, kind: "detail", shell: "workspace", navigation: false,
}))];
const settingsSections: ShellNavSection[] = [
  { id: "settings-overview", title: settingsTitle, items: [{ href: productRoutes.settings, label: settingsOverviewLabel, icon: "settings" }] },
  ...settingsGroups.map(group => ({
    id: `settings-${group.id}`,
    title: group.label,
    items: group.items.map(item => ({ href: settingsHref(item.id), label: item.label, icon: item.icon })),
  })),
];

const baseCustomerPages: Page[] = [
  { id: "home", label: "工作总览", icon: "home", description: "工作概况与最近的挑战", href: productRoutes.home, kind: "home", shell: "home" },
  { id: "work", label: "全部工作", icon: "clock-counter-clockwise", description: "查看当前工作空间的挑战记录", href: productRoutes.work, kind: "collection", shell: "workspace" },
  { id: "activity", label: "最近活动", icon: "graph", description: "查看近期挑战活动及对应结果", href: productRoutes.activity, kind: "monitor", shell: "workspace" },
  { id: "assistant", label: "\u8d85\u7ea7\u5c0f\u5f71", icon: "workspace", description: "\u6253\u5f00\u534f\u4f5c\u753b\u5e03\u548c\u5bf9\u8bdd", href: productRoutes.assistant, kind: "workspace", shell: "focus" },
];
if (productExperience.example?.href === productRoutes.play) {
  baseCustomerPages.push({ id: "play", label: productExperience.example.label, icon: "play", description: "开始 Emberstorm 挑战", href: productRoutes.play, kind: "execution", shell: "full" });
}

function project(definition: ProductCatalogDefinition) {
  const catalog = createProductCatalog(definition).project({ permissions: [] });
  const sections: ShellNavSection[] = catalog.groups.map(group => ({
    id: group.id,
    title: group.label,
    items: group.pages.map(page => ({ label: page.label, href: page.href, icon: page.icon as IconName })),
  }));
  const shortcutIds = new Set([definition.homePageId, ...(definition.plane === "customer" ? ["assistant"] : [])]);
  const launcherShortcuts = catalog.navigation.filter(page => shortcutIds.has(page.id)).map(page => ({
    key: page.id,
    icon: (page.id === definition.homePageId ? "squares-four" : page.icon) as IconName,
  }));
  const launcherGroups: ProductLauncherGroup[] = catalog.groups.map(group => ({
    key: group.id,
    label: group.label,
    items: group.pages.filter(page => !shortcutIds.has(page.id)).map(page => ({
      key: page.id,
      icon: page.icon as IconName,
      ...(page.shell === "full" ? { newTab: true } : {}),
    })),
  })).filter(group => group.items.length > 0);
  return { catalog, sections, launcherShortcuts, launcherGroups, destinations: catalog.navigation };
}

const customerCatalog: ProductCatalogDefinition = {
  plane: "customer", homePageId: "home", modules: [
    { id: "workbench", label: "工作空间", pages: baseCustomerPages },
    { id: "settings", label: settingsTitle, pages: settingsPages },
    { id: "product", label: "产品能力", pages: [
      ...(showTenantPlatformOverview ? [{ id: "platform-check", label: "接入概况", icon: "plugs-connected", description: "查看当前工作空间的产品开通与使用状态", href: productRoutes.platformCheck, kind: "overview", shell: "page" } as const] : []),
      { id: "entitlement", label: "权益规则", icon: "chart-bar", description: "查看套餐权益规则", href: productRoutes.entitlementMatrix, kind: "overview", shell: "page" },
      { id: "help", label: "使用帮助", icon: "help", description: "查看挑战、工作记录和平台接入的使用方法", href: productRoutes.help, kind: "overview", shell: "page" },
    ] },
  ],
};

const layouts = {
  customer: project(customerCatalog),
  workforce: project({
    plane: "workforce", homePageId: "operations", modules: operationsModules.map(module => ({
      ...module,
      pages: [
        ...(module.id === "operations" ? [{ id: "operations", label: "运营概览", icon: "home", description: "查看产品运营能力", href: "/operations", kind: "overview", shell: "workspace" } as const] : []),
        ...module.pages.map(page => ({ ...page, href: operationsHref(page.id), shell: "workspace" as const })),
        ...(module.id === "assurance" ? [
          { id: "integration", label: "平台接入", icon: "plugs-connected", description: "查看平台接入验证和回执", href: "/operations/integration", kind: "workspace", shell: "workspace" },
          { id: "integration-sample", label: "登记工作区验收", icon: "clipboard", description: "执行登记样本并查看回执", href: "/operations/integration/sample", parentId: "integration", kind: "execution", shell: "workspace", navigation: false },
          { id: "integration-verification", label: "接入验证", icon: "clipboard", description: "查看授权范围和验证结果", href: "/operations/integration/verification", parentId: "integration", kind: "execution", shell: "workspace", navigation: false },
        ] as const : []),
      ],
    })),
  }),
};
const preview = project({ ...customerCatalog, modules: [...customerCatalog.modules, previewModule] });

export function productShellRoute(plane: Plane, pathname: string, developerPreview = false) {
  const isPreview = plane === "customer" && developerPreview;
  const { catalog, ...navigation } = isPreview ? preview : layouts[plane];
  const home = catalog.home!.href;
  if (plane === "customer" && pathname.startsWith(`${productRoutes.work}/`)) {
    return { home, ...navigation, activePath: productRoutes.work, activeDestinationPath: productRoutes.work, page: workRecord };
  }
  const page = catalog.resolve(pathname) ?? { id: "product-page", kind: "overview", shell: "page" } as const;
  if (plane === "customer" && settingsPages.some(item => item.id === page.id)) {
    return { home, ...navigation, sections: settingsSections, activePath: pathname, activeDestinationPath: productRoutes.settings, page };
  }
  const management = isPreview && managementPages.some(item => item.href === pathname);
  const sections: ShellNavSection[] = management ? [
    { id: "framework-tables", title: "Tables", items: managementPages.map(({ href, title, icon }) => ({ href, label: title, icon })) },
    { id: "framework-examples", title: "Examples", items: [
      { href: productRoutes.frameworks, label: "Framework catalogue", icon: "squares-four" },
    ] },
  ] : isPreview ? navigation.sections.filter(section => section.id === previewModule.id) : navigation.sections;
  const activeDestinationPath = catalog.active(pathname)?.href ?? pathname;
  const activePath = management ? pathname : activeDestinationPath;
  return { home, ...navigation, sections, activePath, activeDestinationPath, page };
}
