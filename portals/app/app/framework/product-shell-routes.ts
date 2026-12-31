import type { Plane } from "@vxturestudio/app-framework/contracts";
import { createProductCatalog, type ProductCatalogDefinition, type ProductPageDefinition } from "@vxturestudio/app-framework/shell";
import type { ProductLauncherGroup, ProductLauncherItem } from "@vxturestudio/app-framework/shell/react";
import type { IconName, ShellNavSection } from "@vxture/design-system";
import { productExperience, productRoutes, showTenantPlatformOverview } from "./product-experience";
import { managementPages, previewModule } from "./preview-catalog";
import { settingsModule, settingsSidebarSections, settingsTitle } from "./settings-catalog";
import { operationsCatalog } from "../operations/catalog";
import { defaultRecommendation, recommendationTags, type RecommendationLevel } from "../operations/launcher-settings";

type Page = ProductPageDefinition & {
  readonly launcher?: {
    readonly placement?: "shortcut" | "new-tab";
    readonly icon?: IconName;
  };
};
type CatalogDefinition = Omit<ProductCatalogDefinition, "modules"> & {
  readonly modules: readonly (Omit<ProductCatalogDefinition["modules"][number], "pages"> & { readonly pages: readonly Page[] })[];
};
const workRecord = {
  id: "work-record", kind: "detail", shell: "page",
} as const;

const baseCustomerPages: Page[] = [
  { id: "home", label: "工作总览", icon: "home", description: "工作概况与最近的挑战", href: productRoutes.home, kind: "home", shell: "home", launcher: { placement: "shortcut", icon: "squares-four" } },
  { id: "work", label: "全部工作", icon: "clock-counter-clockwise", description: "查看当前工作空间的挑战记录", href: productRoutes.work, kind: "collection", shell: "page" },
  { id: "activity", label: "最近活动", icon: "graph", description: "查看近期挑战活动及对应结果", href: productRoutes.activity, kind: "monitor", shell: "page" },
  { id: "release-checklist", label: "发布检查", icon: "list-checks", description: "查看交付前的检查项及处理结果", href: productRoutes.releaseChecklist, kind: "workspace", shell: "page" },
  { id: "consultation", label: "专业咨询", icon: "chat-circle", description: "基于知识库和公开来源开展咨询问答", href: productRoutes.consultation, kind: "workspace", shell: "full" },
  { id: "assistant", label: "\u8d85\u7ea7\u5c0f\u5f71", icon: "workspace", description: "\u6253\u5f00\u534f\u4f5c\u753b\u5e03\u548c\u5bf9\u8bdd", href: productRoutes.assistant, kind: "workspace", shell: "focus", launcher: { placement: "shortcut" } },
];
if (productExperience.example?.href === productRoutes.play) {
  baseCustomerPages.push({ id: "play", label: productExperience.example.label, icon: "play", description: "开始 Emberstorm 挑战", href: productRoutes.play, kind: "execution", shell: "full", launcher: { placement: "new-tab" } });
}

function project(definition: CatalogDefinition) {
  const catalog = createProductCatalog(definition).project({ permissions: [] });
  const launcherByPage = new Map(definition.modules.flatMap(module =>
    module.pages.map(page => [page.id, page.launcher] as const),
  ));
  const launcherShortcuts: ProductLauncherItem[] = [];
  const launcherGroups: ProductLauncherGroup[] = [];
  for (const group of catalog.groups) {
    const items: ProductLauncherItem[] = [];
    for (const page of group.pages) {
      const icon = page.icon as IconName;
      const launcher = launcherByPage.get(page.id);
      const item = { key: page.id, icon: launcher?.icon ?? icon };
      if (launcher?.placement === "shortcut") launcherShortcuts.push(item);
      else items.push(launcher?.placement === "new-tab" ? { ...item, newTab: true } : item);
    }
    if (items.length) launcherGroups.push({ key: group.id, label: group.label, items });
  }
  return { catalog, launcherShortcuts, launcherGroups, destinations: catalog.navigation };
}

const customerCatalog: CatalogDefinition = {
  plane: "customer", homePageId: "home", modules: [
    { id: "workbench", label: "工作空间", pages: baseCustomerPages },
    settingsModule,
    { id: "product", label: "产品能力", pages: [
      ...(showTenantPlatformOverview ? [{ id: "platform-check", label: "接入概况", icon: "plugs-connected", description: "查看当前工作空间的产品开通与使用状态", href: productRoutes.platformCheck, kind: "overview", shell: "page" } as const] : []),
      { id: "entitlement", label: "权益规则", icon: "chart-bar", description: "查看套餐权益规则", href: productRoutes.entitlementMatrix, kind: "overview", shell: "page" },
      { id: "help", label: "使用帮助", icon: "help", description: "查看挑战、工作记录和平台接入的使用方法", href: productRoutes.help, kind: "overview", shell: "page" },
    ] },
  ],
};

const layouts = {
  customer: project(customerCatalog),
  workforce: project(operationsCatalog),
};
const preview = project({ ...customerCatalog, modules: [...customerCatalog.modules, previewModule] });

export function productShellRoute(plane: Plane, pathname: string, developerPreview = false, recommendation: RecommendationLevel = defaultRecommendation) {
  const isPreview = plane === "customer" && developerPreview;
  const { catalog, ...layout } = isPreview ? preview : layouts[plane];
  const navigation = plane === "workforce" || recommendation === 0 ? layout : {
    ...layout,
    launcherGroups: layout.launcherGroups.map(group => ({ ...group, items: group.items.map(item => item.key === "play" ? {
      ...item,
      tags: recommendationTags(recommendation),
    } : item) })),
  };
  const home = catalog.home!.href;
  const active = catalog.active(pathname);
  if (plane === "customer" && pathname.startsWith(`${productRoutes.work}/`)) {
    return { home, ...navigation, activePath: productRoutes.work, page: workRecord, sectionLabel: catalog.active(productRoutes.work)?.label };
  }
  const page = catalog.resolve(pathname) ?? { id: "product-page", kind: "overview", shell: "page" } as const;
  if ("moduleId" in page && page.moduleId === settingsModule.id) {
    return {
      home, ...navigation,
      sidebar: { sections: settingsSidebarSections, id: "settings", domainName: settingsTitle },
      activePath: pathname,
      page,
      sectionLabel: settingsTitle,
    };
  }
  const management = isPreview && managementPages.some(item => item.href === pathname);
  const sections: ShellNavSection[] = management ? [
    { id: "framework-tables", title: "Tables", items: managementPages.map(({ href, title, icon }) => ({ href, label: title, icon })) },
    { id: "framework-examples", title: "Examples", items: [
      { href: productRoutes.frameworks, label: "Framework catalogue", icon: "squares-four" },
    ] },
  ] : [];
  const activePath = management ? pathname : active?.href ?? pathname;
  const sectionLabel = pathname === home ? undefined : active?.label ?? ("label" in page ? page.label : undefined);
  return { home, ...navigation, activePath, page, sectionLabel, ...(management ? { sidebar: { sections, id: "management" } } : {}) };
}
